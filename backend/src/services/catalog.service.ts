import { db } from '../db/store.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { pagination, meta } from '../utils/http.js';
import { discountPercent, effectivePrice } from '../utils/money.js';

const productInclude = {
  images: { orderBy: { position: 'asc' } },
  category: { include: { parent: true } },
  brand: true,
  seller: { include: { store: true } },
  variants: true,
};

export function decorate(product: any) {
  if (!product) return product;
  const price = Number(product.price);
  const originalPrice = product.compareAtPrice == null ? price : Number(product.compareAtPrice);
  const displayPrice = effectivePrice(product);
  return {
    ...product,
    displayPrice,
    discountPercent: discountPercent(originalPrice, displayPrice),
    imageUrl: product.images?.[0]?.url ?? null,
  };
}

function slugify(name: string) {
  return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 90);
}

/** Sellers only supply the visible product fields; a readable unique SKU is generated for them. */
function generateSku(name: string) {
  const prefix = name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 8) || 'ITEM';
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export async function listProducts(query: any = {}) {
  const { page, limit, skip, take } = pagination(query, 12);
  const where: any = { status: query.admin ? undefined : 'ACTIVE' };
  if (where.status === undefined) delete where.status;
  if (query.admin && query.status) where.status = query.status;
  if (query.q) {
    where.OR = [
      { name: { contains: query.q } },
      { description: { contains: query.q } },
      { sku: { contains: query.q } },
      { brand: { name: { contains: query.q } } },
      { category: { name: { contains: query.q } } },
    ];
  }
  if (query.category) where.category = { OR: [{ slug: query.category }, { id: query.category }] };
  if (query.brand) where.brand = { OR: [{ slug: query.brand }, { id: query.brand }] };
  if (query.seller) where.seller = { OR: [{ id: query.seller }, { store: { slug: query.seller } }] };
  if (query.country) where.country = query.country;
  if (query.ids) where.id = { in: String(query.ids).split(',').filter(Boolean) };
  if (query.availability === 'in-stock') where.stock = { gt: 0 };
  if (query.availability === 'out-of-stock') where.stock = 0;
  if (query.discount === 'discounted') where.discountPrice = { not: null };
  if (query.minPrice || query.maxPrice) {
    where.price = {
      ...(query.minPrice ? { gte: Number(query.minPrice) } : {}),
      ...(query.maxPrice ? { lte: Number(query.maxPrice) } : {}),
    };
  }
  if (query.minRating) where.averageRating = { gte: Number(query.minRating) };
  if (query.featured === 'true') where.isFeatured = true;
  if (query.flash === 'true') where.isFlashDeal = true;

  const orderBy: any =
    query.sort === 'price-asc' ? { price: 'asc' }
      : query.sort === 'price-desc' ? { price: 'desc' }
        : query.sort === 'newest' ? { createdAt: 'desc' }
          : query.sort === 'rating' ? { averageRating: 'desc' }
            : query.sort === 'best-selling' ? { soldCount: 'desc' }
              : query.sort === 'discount' ? { createdAt: 'desc' }
                : [{ isFeatured: 'desc' }, { soldCount: 'desc' }];

  const [rows, total] = await Promise.all([
    db.findMany('Product', { where, include: productInclude, orderBy, skip, take }),
    db.count('Product', where),
  ]);
  let products = rows.map(decorate);
  if (query.sort === 'discount') products = products.sort((a, b) => b.discountPercent - a.discountPercent);
  return { products, meta: meta(page, limit, total) };
}

export async function getProduct(idOrSlug: string) {
  const product = await db.findFirst('Product', {
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: productInclude,
  });
  if (!product || (product.status !== 'ACTIVE' && !product.__admin)) throw notFound('Product not found.');
  const [reviews, related, sellerReviews, sellerProductCount] = await Promise.all([
    db.findMany('Review', {
      where: { productId: product.id, status: 'APPROVED' },
      include: { user: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    db.findMany('Product', {
      where: { categoryId: product.categoryId, status: 'ACTIVE', id: { not: product.id } },
      include: productInclude,
      take: 8,
    }),
    db.findMany('Review', { where: { status: 'APPROVED', product: { sellerId: product.sellerId } } }),
    db.count('Product', { sellerId: product.sellerId, status: 'ACTIVE' }),
  ]);
  const sellerRating = sellerReviews.length
    ? Math.round((sellerReviews.reduce((total, review) => total + Number(review.rating ?? 0), 0) / sellerReviews.length) * 10) / 10
    : 0;
  return {
    product: {
      ...decorate(product),
      sellerRating,
      sellerReviewCount: sellerReviews.length,
      sellerProductCount,
    },
    reviews,
    related: related.map(decorate),
  };
}

export async function searchSuggestions(q: string) {
  if (!q || q.length < 2) return [];
  const products = await db.findMany('Product', {
    where: { status: 'ACTIVE', OR: [{ name: { contains: q } }, { sku: { contains: q } }] },
    include: { images: { orderBy: { position: 'asc' } }, category: true },
    take: 8,
  });
  const categories = await db.findMany('Category', { where: { name: { contains: q }, isActive: true }, take: 4 });
  return {
    products: products.map((p) => ({ id: p.id, name: p.name, slug: p.slug, price: effectivePrice(p), image: p.images?.[0]?.url, category: p.category?.name })),
    categories: categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
  };
}

export async function listCategories() {
  const categories = await db.findMany('Category', { where: { isActive: true }, orderBy: { position: 'asc' } });
  return Promise.all(
    categories.map(async (c) => ({
      ...c,
      productCount: await db.count('Product', { categoryId: c.id, status: 'ACTIVE' }),
    })),
  );
}

export async function categoryBySlug(slug: string, query: any = {}) {
  const category = await db.findFirst('Category', { where: { slug } });
  if (!category) throw notFound('Category not found.');
  return { category, ...(await listProducts({ ...query, category: category.id })) };
}

export async function listBrands() {
  return db.findMany('Brand', { orderBy: { name: 'asc' } });
}

/** Ranks products by units sold since midnight, falling back to lifetime sales
 * when today's orders are still empty. Each product also gets a `soldToday` count. */
export async function listSellingFast(limit = 6) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const orders = await db.findMany('Order', { where: { createdAt: { gte: startOfToday.toISOString() } } });
  const todayOrders = new Set(orders.filter((order) => order.status !== 'CANCELLED').map((order) => order.id));
  const orderItems = todayOrders.size ? await db.findMany('OrderItem', {}) : [];
  const units = new Map<string, number>();
  for (const item of orderItems) {
    if (!todayOrders.has(item.orderId)) continue;
    units.set(item.productId, (units.get(item.productId) ?? 0) + Number(item.quantity ?? 0));
  }

  const products = await db.findMany('Product', { where: { status: 'ACTIVE' }, include: productInclude });
  return products
    .map((product) => ({ ...decorate(product), soldToday: units.get(product.id) ?? 0 }))
    .sort((a, b) => b.soldToday - a.soldToday || b.soldCount - a.soldCount || b.averageRating - a.averageRating)
    .slice(0, Math.max(1, Math.min(24, limit)));
}

/** Best-selling and most-wishlisted storefronts for the home page. */
export async function listStores(limit = 8) {
  const [stores, products, wishlistItems] = await Promise.all([
    db.findMany('Store', { include: { seller: { include: { user: { include: { profile: true } } } } } }),
    db.findMany('Product', { where: { status: 'ACTIVE' }, include: { images: { orderBy: { position: 'asc' } } } }),
    db.findMany('WishlistItem', {}),
  ]);

  const sellerByProduct = new Map(products.map((product) => [product.id, product.sellerId]));
  const favorites = new Map<string, number>();
  for (const item of wishlistItems) {
    const sellerId = sellerByProduct.get(item.productId);
    if (sellerId) favorites.set(sellerId, (favorites.get(sellerId) ?? 0) + 1);
  }

  const stats = new Map<string, { sold: number; count: number; rating: number; cover: string | null }>();
  for (const product of products) {
    const stat = stats.get(product.sellerId) ?? { sold: 0, count: 0, rating: 0, cover: null };
    stat.sold += Number(product.soldCount ?? 0);
    stat.count += 1;
    stat.rating += Number(product.averageRating ?? 0);
    if (!stat.cover && product.images?.[0]?.url) stat.cover = product.images[0].url;
    stats.set(product.sellerId, stat);
  }

  return stores
    .map((store) => {
      const stat = stats.get(store.sellerId) ?? { sold: 0, count: 0, rating: 0, cover: null };
      return {
        ...store,
        productCount: stat.count,
        soldCount: stat.sold,
        averageRating: stat.count ? Number((stat.rating / stat.count).toFixed(1)) : 0,
        favoriteCount: favorites.get(store.sellerId) ?? 0,
        coverUrl: stat.cover ?? store.bannerUrl ?? store.logoUrl ?? null,
      };
    })
    .sort((a, b) => b.soldCount - a.soldCount || b.favoriteCount - a.favoriteCount || b.averageRating - a.averageRating)
    .slice(0, Math.max(1, Math.min(24, limit)));
}

export async function getStorefront(slug: string, query: any = {}) {
  const store = await db.findFirst('Store', {
    where: { OR: [{ slug }, { id: slug }] },
    include: { seller: { include: { user: { include: { profile: true } } } } },
  });
  if (!store) throw notFound('Store not found.');
  const reviews = await db.findMany('Review', {
    where: { status: 'APPROVED', product: { sellerId: store.sellerId } },
    include: { user: { include: { profile: true } }, product: true },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  return { store, reviews, ...(await listProducts({ ...query, seller: store.sellerId })) };
}

export async function sellerProducts(sellerId: string, query: any = {}) {
  return listProducts({ ...query, admin: true, seller: sellerId });
}

async function ensureSellerOwns(userId: string, sellerId: string) {
  const seller = await db.findFirst('Seller', { where: { userId } });
  if (!seller) throw forbidden('You need a seller account for this action.');
  if (sellerId && seller.id !== sellerId) throw forbidden('This product belongs to another seller.');
  return seller;
}

export async function createProduct(userId: string, input: any) {
  const seller = await ensureSellerOwns(userId, input.sellerId);
  if (seller.status !== 'ACTIVE') throw forbidden('Your store must be approved before publishing products.');
  if (input.compareAtPrice != null && Number(input.compareAtPrice) <= Number(input.price)) {
    throw badRequest('Compare-at price must be higher than the selling price.');
  }
  let slug = slugify(input.name) || 'product';
  if (await db.findFirst('Product', { where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  let sku = String(input.sku ?? '').trim() || generateSku(input.name);
  while (await db.findFirst('Product', { where: { sku } })) sku = generateSku(input.name);
  const product = await db.create('Product', {
    sellerId: seller.id,
    categoryId: input.categoryId,
    brandId: input.brandId || null,
    name: input.name,
    slug,
    description: input.description,
    sku,
    price: input.compareAtPrice ?? input.price,
    discountPrice: input.compareAtPrice != null ? (input.discountPrice ?? input.price) : (input.discountPrice ?? null),
    compareAtPrice: input.compareAtPrice ?? null,
    maxQuantityPerOrder: input.maxQuantityPerOrder ?? null,
    stock: input.stock,
    lowStockThreshold: input.lowStockThreshold ?? 5,
    highlightAsBestSeller: Boolean(input.highlightAsBestSeller),
    showUrgencyBar: Boolean(input.showUrgencyBar),
    urgencyThreshold: input.urgencyThreshold ?? input.lowStockThreshold ?? 5,
    status: input.status ?? 'ACTIVE',
    isFeatured: Boolean(input.isFeatured),
    isFlashDeal: Boolean(input.isFlashDeal),
    flashStart: input.flashStart ? new Date(input.flashStart).toISOString() : null,
    flashEnd: input.flashEnd ? new Date(input.flashEnd).toISOString() : null,
    weight: input.weight ?? null,
    currency: input.currency ?? 'USD',
    country: input.country ?? 'RW',
    specifications: input.specifications ?? {},
    shippingInfo: input.shippingInfo ?? {},
    averageRating: 0,
    reviewCount: 0,
    soldCount: 0,
    shippingOrigin: input.shippingOrigin ?? null,
    deliveryEstimate: input.deliveryEstimate ?? null,
    promoText: input.promoText ?? null,
    promoCode: input.promoCode ?? null,
  });
  for (const [index, image] of (input.images ?? []).entries()) {
    await db.create('ProductImage', { productId: product.id, url: image.url, publicId: image.publicId ?? null, alt: image.alt ?? null, position: index });
  }
  for (const variant of input.variants ?? []) {
    await db.create('ProductVariant', { productId: product.id, name: variant.name, sku: variant.sku, price: variant.price ?? null, stock: variant.stock ?? 0, attributes: variant.attributes ?? {}, imageUrl: variant.imageUrl ?? null });
  }
  await db.create('Inventory', { productId: product.id, quantity: input.stock, reserved: 0, reorderLevel: input.lowStockThreshold ?? 5 });
  return decorate(product);
}

export async function updateProduct(userId: string, id: string, input: any) {
  const existing = await db.findFirst('Product', { where: { id } });
  if (!existing) throw notFound('Product not found.');
  await ensureSellerOwns(userId, existing.sellerId);
  if (input.sku && input.sku !== existing.sku && (await db.findFirst('Product', { where: { sku: input.sku } }))) throw badRequest('That SKU is already used.');
  const allowed = ['name', 'description', 'sku', 'categoryId', 'brandId', 'price', 'discountPrice', 'compareAtPrice', 'maxQuantityPerOrder', 'stock', 'lowStockThreshold', 'highlightAsBestSeller', 'showUrgencyBar', 'urgencyThreshold', 'shippingOrigin', 'deliveryEstimate', 'promoText', 'promoCode', 'status', 'isFeatured', 'isFlashDeal', 'flashStart', 'flashEnd', 'weight', 'currency', 'country', 'specifications', 'shippingInfo'];
  const data: any = {};
  for (const key of allowed) if (key in input) data[key] = input[key];
  if ('price' in input || 'compareAtPrice' in input) {
    const sellingPrice = Number(input.price ?? input.discountPrice ?? existing.discountPrice ?? existing.price);
    const compareAtPrice = input.compareAtPrice ?? null;
    if (compareAtPrice != null && Number(compareAtPrice) > sellingPrice) {
      data.price = compareAtPrice;
      data.discountPrice = sellingPrice;
      data.compareAtPrice = compareAtPrice;
    } else {
      data.price = sellingPrice;
      data.discountPrice = null;
      data.compareAtPrice = null;
    }
  }
  if (data.flashStart) data.flashStart = new Date(data.flashStart).toISOString();
  if (data.flashEnd) data.flashEnd = new Date(data.flashEnd).toISOString();
  const product = await db.update('Product', { id }, data);
  if (input.images) {
    await db.deleteMany('ProductImage', { productId: id });
    for (const [index, image] of input.images.entries()) {
      await db.create('ProductImage', { productId: id, url: image.url, publicId: image.publicId ?? null, alt: image.alt ?? null, position: index });
    }
  }
  if (input.variants) {
    await db.deleteMany('ProductVariant', { productId: id });
    for (const variant of input.variants) {
      await db.create('ProductVariant', { productId: id, name: variant.name, sku: variant.sku, price: variant.price ?? null, stock: variant.stock ?? 0, attributes: variant.attributes ?? {}, imageUrl: variant.imageUrl ?? null });
    }
  }
  if ('stock' in input) await db.updateMany('Inventory', { productId: id }, { quantity: input.stock });
  return decorate(product);
}

export async function deleteProduct(userId: string, id: string) {
  const existing = await db.findFirst('Product', { where: { id } });
  if (!existing) throw notFound('Product not found.');
  await ensureSellerOwns(userId, existing.sellerId);
  await db.deleteMany('ProductImage', { productId: id });
  await db.deleteMany('ProductVariant', { productId: id });
  await db.deleteMany('Inventory', { productId: id });
  await db.delete('Product', { id });
  return { deleted: true };
}

export async function updateInventory(userId: string, productId: string, quantity: number) {
  const product = await db.findFirst('Product', { where: { id: productId } });
  if (!product) throw notFound('Product not found.');
  await ensureSellerOwns(userId, product.sellerId);
  const inventory = await db.findFirst('Inventory', { where: { productId } });
  if (inventory) await db.update('Inventory', { id: inventory.id }, { quantity });
  else await db.create('Inventory', { productId, quantity, reserved: 0, reorderLevel: 5 });
  return db.update('Product', { id: productId }, { stock: quantity });
}
