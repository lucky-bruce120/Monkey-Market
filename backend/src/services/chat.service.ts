import { db } from '../db/store.js';
import { badRequest, forbidden, notFound } from '../errors.js';
import { effectivePrice } from '../utils/money.js';

const userInclude = { profile: true, seller: { include: { store: true } } };

function nameOf(user: any) {
  if (user?.profile?.firstName) return `${user.profile.firstName} ${user.profile.lastName ?? ''}`.trim();
  return user?.email ?? 'Shopper';
}

async function productSummary(productId?: string) {
  if (!productId) return null;
  const product = await db.findFirst('Product', { where: { id: productId }, include: { images: { orderBy: { position: 'asc' } } } });
  if (!product) return null;
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    imageUrl: product.images?.[0]?.url ?? null,
    price: effectivePrice(product),
    sellerId: product.sellerId,
  };
}

/** One row per seller + product, with the newest message and unread count. */
export async function threads(userId: string) {
  const all = await db.findMany('Message', {
    where: { OR: [{ fromId: userId }, { toId: userId }] },
    orderBy: { createdAt: 'desc' },
  });
  const grouped = new Map<string, any>();

  for (const message of all.filter((item) => item.productId)) {
    const otherId = message.fromId === userId ? message.toId : message.fromId;
    const key = `${otherId}::${message.productId}`;
    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, {
        key,
        otherId,
        productId: message.productId,
        last: message,
        latest: new Date(message.createdAt).getTime(),
        unread: message.toId === userId && !message.isRead ? 1 : 0,
      });
      continue;
    }
    const timestamp = new Date(message.createdAt).getTime();
    if (timestamp > existing.latest) {
      existing.last = message;
      existing.latest = timestamp;
    }
    if (message.toId === userId && !message.isRead) existing.unread += 1;
  }

  const summaries = await Promise.all(
    [...grouped.values()].map(async (thread) => {
      const [other, product] = await Promise.all([
        db.findFirst('User', { where: { id: thread.otherId }, include: userInclude }),
        productSummary(thread.productId),
      ]);
      return {
        id: thread.key,
        otherUserId: thread.otherId,
        otherName: nameOf(other),
        otherRole: other?.role ?? 'SELLER',
        storeName: other?.seller?.store?.name ?? null,
        product,
        lastMessage: thread.last.body,
        lastMessageAt: thread.last.createdAt,
        lastFromMe: thread.last.fromId === userId,
        unreadCount: thread.unread,
      };
    }),
  );

  return summaries.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
}

/** Returns a single product-linked conversation and marks incoming messages read. */
export async function thread(userId: string, otherUserId: string, productId?: string) {
  const other = await db.findFirst('User', { where: { id: otherUserId }, include: userInclude });
  if (!other) throw notFound('Conversation not found.');

  // Conversations are always scoped to a product. Without this check, a user
  // who guessed another account's ID could read unrelated messages between
  // those accounts by omitting the product query parameter.
  if (!productId) throw notFound('Conversation not found.');
  const product = await db.findFirst('Product', { where: { id: productId } });
  if (!product) throw notFound('Conversation not found.');
  const current = await db.findFirst('User', { where: { id: userId } });
  const seller = await db.findFirst('Seller', { where: { id: product.sellerId } });
  if (!current || !seller || seller.userId !== (current.role === 'SELLER' ? userId : otherUserId)) {
    throw notFound('Conversation not found.');
  }
  if (current.role === 'CUSTOMER') {
    if (other.role !== 'SELLER') throw notFound('Conversation not found.');
  } else if (current.role === 'SELLER') {
    if (other.role !== 'CUSTOMER') throw notFound('Conversation not found.');
    const startedByCustomer = await db.findFirst('Message', {
      where: { fromId: otherUserId, toId: userId, productId },
    });
    if (!startedByCustomer) throw notFound('Conversation not found.');
  } else {
    throw forbidden('Only customers and sellers can use product chat.');
  }

  const where: any = {
    OR: [
      { fromId: userId, toId: otherUserId },
      { fromId: otherUserId, toId: userId },
    ],
  };
  if (productId) where.productId = productId;

  const markWhere: any = { toId: userId, fromId: otherUserId };
  if (productId) markWhere.productId = productId;
  await db.updateMany('Message', markWhere, { isRead: true });

  const messages = await db.findMany('Message', {
    where,
    include: { from: { include: { profile: true } }, to: { include: { profile: true } } },
    orderBy: { createdAt: 'asc' },
    take: 300,
  });

  return {
    other: {
      id: other.id,
      name: nameOf(other),
      role: other.role,
      storeName: other.seller?.store?.name ?? null,
      storeSlug: other.seller?.store?.slug ?? null,
    },
    product: await productSummary(productId),
    messages: messages.map((message) => ({
      id: message.id,
      body: message.body,
      subject: message.subject,
      createdAt: message.createdAt,
      isRead: message.isRead,
      fromMe: message.fromId === userId,
      fromName: nameOf(message.from),
    })),
  };
}

/** Customers contact sellers about a product; sellers can only reply in threads started by a customer. */
export async function send(userId: string, otherUserId: string, input: { body: string; productId?: string }) {
  if (userId === otherUserId) throw badRequest('You cannot message yourself.');

  const sender = await db.findFirst('User', { where: { id: userId }, include: { profile: true } });
  const recipient = await db.findFirst('User', { where: { id: otherUserId }, include: { profile: true, seller: true } });
  if (!sender) throw notFound('Account not found.');
  if (!recipient) throw notFound('Recipient not found.');

  const product = input.productId ? await db.findFirst('Product', { where: { id: input.productId } }) : null;
  if (input.productId && !product) throw notFound('Product not found.');

  if (sender.role === 'CUSTOMER') {
    if (recipient.role !== 'SELLER') throw forbidden('You can only message sellers. For help, use the contact form.');
    if (!product) throw badRequest('Choose a product so the seller knows what you are asking about.');
    const seller = await db.findFirst('Seller', { where: { id: product.sellerId } });
    if (!seller || seller.userId !== recipient.id) throw badRequest('This product belongs to a different seller.');
  } else if (sender.role === 'SELLER') {
    if (!product) throw badRequest('Choose a product for this conversation.');
    const seller = await db.findFirst('Seller', { where: { id: product.sellerId } });
    if (!seller || seller.userId !== sender.id) throw forbidden('This product belongs to another seller.');
    const previous = await db.findFirst('Message', { where: { fromId: recipient.id, toId: userId, productId: product.id } });
    if (!previous) throw forbidden('You can only reply to customers who contacted you about this product.');
  } else {
    throw forbidden('Use the contact form for support messages.');
  }

  const body = input.body.trim();
  const message = await db.create('Message', {
    fromId: userId,
    toId: recipient.id,
    subject: `Question about ${product!.name}`,
    body,
    productId: product!.id,
    sellerId: product!.sellerId,
    isRead: false,
  });

  await db.create('Notification', {
    userId: recipient.id,
    type: 'CHAT_MESSAGE',
    title: `New message from ${nameOf(sender)}`,
    body: body.slice(0, 140),
    data: { messageId: message.id, productId: product!.id, fromId: userId },
    isRead: false,
  });

  return message;
}
