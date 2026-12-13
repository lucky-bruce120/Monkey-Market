import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeDollarSign, Boxes, CheckCircle2, ClipboardList, Megaphone, MessageSquare, Package, Plus, Settings, ShoppingBag, Star, Store, Trash2, Upload, Users, Wallet } from 'lucide-react';
import { ApiError, api, errorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { useMoney } from '@/hooks/useMoney';
import { useI18n } from '@/hooks/useI18n';
import { useCategories } from '@/hooks/useShop';
import type { Order, PaginationMeta, Product, Review, SellerDashboard, SellerOrder } from '@/types';
import { date, dateTime, titleCase } from '@/utils/format';
import { Badge, Button, Card, EmptyState, ErrorState, Input, PaginationControl, ResponsiveRecordCards, SectionHeading, Select, Spinner, StatCard, Textarea, cx } from '@/components/ui';

const nav = [
  { to: '/seller', label: 'Overview', icon: ClipboardList, end: true },
  { to: '/seller/products', label: 'Products', icon: Package },
  { to: '/seller/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
  { to: '/seller/payouts', label: 'Payouts', icon: Wallet },
  { to: '/seller/promotions', label: 'Promotions', icon: Megaphone },
  { to: '/seller/reviews', label: 'Reviews', icon: Star },
  { to: '/seller/messages', label: 'Messages', icon: MessageSquare },
  { to: '/seller/customers', label: 'Customers', icon: Users },
  { to: '/seller/transactions', label: 'Transactions', icon: BadgeDollarSign },
  { to: '/seller/store', label: 'Store settings', icon: Settings },
];

export function SellerLayout() {
  const { user } = useAuthStore();
  const dashboard = useQuery({ queryKey: ['seller-dashboard'], queryFn: async () => (await api.get<SellerDashboard>('/seller/dashboard')).data });
  const sellerMissing = dashboard.error instanceof ApiError && dashboard.error.status === 403;
  if (dashboard.isLoading) return <div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>;
  if (dashboard.isError || !dashboard.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Card className="p-8 text-center">
          <Store className="mx-auto h-10 w-10 text-brand-500" />
          <h1 className="mt-4 text-2xl font-bold text-ink dark:text-white">{sellerMissing ? 'Seller profile not set up' : 'Could not load your seller dashboard'}</h1>
          <p className="mt-2 text-sm text-gray-500">
            {sellerMissing
              ? 'Your account has seller access, but no store profile yet. Reload the page to finish setup, or contact support if this keeps happening.'
              : errorMessage(dashboard.error)}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => void dashboard.refetch()} loading={dashboard.isFetching}>Try again</Button>
            {sellerMissing && <Link to="/contact"><Button variant="outline">Contact support</Button></Link>}
          </div>
        </Card>
      </div>
    );
  }
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-500">Seller account</p>
          <h1 className="text-2xl font-bold text-ink dark:text-white sm:text-3xl">{dashboard.data?.seller.store?.name ?? 'My store'}</h1>
          <p className="mt-1 text-sm text-gray-500">{user?.email} · {dashboard.data?.seller.status === 'ACTIVE' ? 'Store live' : 'Verification pending'}</p>
        </div>
        <div className="flex gap-2">{dashboard.data?.seller.store && <Link to={`/store/${dashboard.data.seller.store.slug}`}><Button variant="outline"><Store className="h-4 w-4" />View storefront</Button></Link>}</div>
      </div>
      <div className="grid w-full min-w-0 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="w-full min-w-0 lg:sticky lg:top-32 lg:self-start">
          <nav className="grid w-full min-w-0 max-w-full grid-cols-2 gap-1 rounded-xl border border-gray-100 bg-white p-2 shadow-card sm:grid-cols-3 lg:flex lg:flex-col dark:border-gray-800 dark:bg-gray-900" aria-label="Seller navigation">
            {nav.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition sm:px-3 sm:text-sm', isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800')}><Icon className="h-4 w-4 shrink-0" /><span className="min-w-0 break-words">{label}</span></NavLink>)}
          </nav>
        </aside>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  );
}

function SalesBars({ sales, formatMoney }: { sales: { date: string; revenue: number }[]; formatMoney: (n: number) => string }) {
  const max = Math.max(1, ...sales.map((s) => s.revenue));
  return (
    <div className="flex h-48 items-end gap-2">
      {sales.map((point) => (
        <div key={point.date} className="group flex flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[10px] font-medium text-gray-400 opacity-0 transition group-hover:opacity-100">{formatMoney(point.revenue)}</span>
          <div className="w-full rounded-t-md bg-gradient-to-t from-brand-500 to-brand-300 transition-all hover:from-brand-600 hover:to-brand-400" style={{ height: `${Math.max(4, (point.revenue / max) * 100)}%` }} />
          <span className="text-[10px] text-gray-400">{point.date.slice(5)}</span>
        </div>
      ))}
    </div>
  );
}

export function SellerOverview() {
  const { formatMoney } = useMoney();
  const dashboard = useQuery({ queryKey: ['seller-dashboard'], queryFn: async () => (await api.get<SellerDashboard>('/seller/dashboard')).data });
  if (dashboard.isLoading) return <Spinner />;
  if (dashboard.isError || !dashboard.data) return <ErrorState message={errorMessage(dashboard.error)} retry={() => void dashboard.refetch()} />;
  const { stats, sales, recentOrders, topProducts, seller } = dashboard.data;
  return (
    <div className="space-y-6">
      {seller.status !== 'ACTIVE' && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">Your store is awaiting admin approval. You can create products, but promotions stay locked until verification.</div>}
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Net revenue" value={formatMoney(stats.revenue ?? 0)} hint="After marketplace commission" icon={<BadgeDollarSign className="h-5 w-5" />} />
        <StatCard label="Orders" value={stats.orders ?? 0} hint={`${stats.pendingOrders ?? 0} awaiting action`} icon={<ShoppingBag className="h-5 w-5" />} tone="blue" />
        <StatCard label="Products" value={stats.products ?? 0} hint={`${stats.lowStock ?? 0} low stock`} icon={<Package className="h-5 w-5" />} tone="purple" />
        <StatCard label="Available payout" value={formatMoney(stats.availablePayout ?? 0)} hint={`Average rating ${stats.averageRating ?? 0}`} icon={<Wallet className="h-5 w-5" />} tone="green" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><SectionHeading title="Revenue · last 7 days" subtitle="Paid orders only" /><SalesBars sales={sales} formatMoney={formatMoney} /></Card>
        <Card className="p-6"><SectionHeading title="Top products" action={<Link to="/seller/products" className="text-sm font-semibold text-brand-600 hover:underline">Manage</Link>} /><div className="space-y-3">{topProducts.length ? topProducts.map((product) => <div key={product.id} className="flex items-center gap-3"><img src={product.imageUrl || '/placeholder-product.svg'} alt={product.name} className="h-10 w-10 rounded-lg object-cover" /><div className="flex-1"><p className="text-sm font-medium">{product.name}</p><p className="text-xs text-gray-400">{product.soldCount} sold</p></div><p className="text-sm font-semibold">{formatMoney(product.price)}</p></div>) : <p className="text-sm text-gray-500">No sales data yet.</p>}</div></Card>
      </div>
      <Card className="p-6"><SectionHeading title="Recent orders" action={<Link to="/seller/orders" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link>} />{recentOrders.length ? <><ResponsiveRecordCards records={recentOrders.map((so) => ({ id: so.id, title: so.order?.orderNumber ?? '—', fields: [{ label: 'Customer', value: so.order?.user?.email ?? 'Guest' }, { label: 'Status', value: <Badge tone={so.status === 'PAID' ? 'green' : 'yellow'}>{titleCase(so.status)}</Badge> }, { label: 'Net', value: formatMoney(so.netAmount) }] }))} /><div className="hidden overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-gray-400"><tr><th className="py-2">Order</th><th>Customer</th><th>Status</th><th className="text-right">Net</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{recentOrders.map((so) => <tr key={so.id}><td className="py-3 font-medium">{so.order?.orderNumber ?? '—'}</td><td>{so.order?.user?.email ?? 'Guest'}</td><td><Badge tone={so.status === 'PAID' ? 'green' : 'yellow'}>{titleCase(so.status)}</Badge></td><td className="text-right font-semibold">{formatMoney(so.netAmount)}</td></tr>)}</tbody></table></div></> : <p className="py-6 text-center text-sm text-gray-500">No orders yet.</p>}</Card>
    </div>
  );
}

type ProductFormState = {
  id?: string; name: string; description: string; categoryId: string; price: string; stock: string; imageUrl: string;
};
const emptyProduct: ProductFormState = { name: '', description: '', categoryId: '', price: '', stock: '0', imageUrl: '' };

function ProductForm({ product, onDone }: { product?: Product; onDone: () => void }) {
  const { toast } = useUIStore();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: categories, isLoading: categoriesLoading, isError: categoriesError, error: categoriesQueryError, refetch: refetchCategories } = useCategories();
  const [form, setForm] = useState<ProductFormState>(product ? {
    id: product.id, name: product.name, description: product.description, categoryId: product.category?.id ?? '',
    price: String(product.price), stock: String(product.stock), imageUrl: product.imageUrl ?? product.images?.[0]?.url ?? '',
  } : { ...emptyProduct, categoryId: categories?.[0]?.id ?? '' });
  const [uploading, setUploading] = useState(false);
  const field = (key: keyof ProductFormState) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });

  useEffect(() => {
    if (!form.categoryId && categories?.length) setForm((current) => ({ ...current, categoryId: categories[0].id }));
  }, [categories, form.categoryId]);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name,
        description: form.description,
        categoryId: form.categoryId,
        price: Number(form.price),
        stock: Number(form.stock),
        images: [{ url: form.imageUrl, alt: form.name }],
      };
      return form.id ? api.patch(`/seller/products/${form.id}`, payload) : api.post('/seller/products', payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-products'] }); queryClient.invalidateQueries({ queryKey: ['seller-dashboard'] }); toast(form.id ? 'Product updated' : 'Product created'); onDone(); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const { data } = await api.upload<{ url: string }>(file);
      setForm((current) => ({ ...current, imageUrl: data.url }));
      toast('Image uploaded');
    } catch (error) { toast(errorMessage(error), 'error'); } finally { setUploading(false); }
  };

  return (
    <form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        if (!form.imageUrl) { toast('Upload a product image first.', 'error'); return; }
        save.mutate();
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Product name" value={form.name} onChange={field('name')} required minLength={2} className="sm:col-span-2" />
        <Textarea label="Description" value={form.description} onChange={field('description')} rows={4} required minLength={20} className="sm:col-span-2" />
        <div>
          <Select label="Category" value={form.categoryId} onChange={field('categoryId')} required disabled={categoriesLoading || !categories?.length}>
            <option value="" disabled>{categoriesLoading ? 'Loading categories…' : categoriesError ? 'Could not load categories' : !categories?.length ? 'No active categories available' : 'Choose a category'}</option>
            {categories?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>
          {categoriesError && <p className="mt-1 text-xs text-red-500">{errorMessage(categoriesQueryError)} <button type="button" onClick={() => void refetchCategories()} className="font-semibold underline">Retry</button></p>}
          {!categoriesLoading && !categoriesError && !categories?.length && <p className="mt-1 text-xs text-gray-500">Ask a super admin to add and activate a category before creating products.</p>}
        </div>
        <Input label={t('price', 'Price')} type="number" min="0.01" step="0.01" value={form.price} onChange={field('price')} required />
        <Input label={t('quantity', 'Quantity available')} type="number" min="0" value={form.stock} onChange={field('stock')} required />
      </div>
      <div className="rounded-xl border border-dashed border-gray-200 p-4 dark:border-gray-700">
        <p className="mb-2 text-sm font-medium">{t('image', 'Product image')}</p>
        <div className="flex flex-wrap items-center gap-3">
          {form.imageUrl && <img src={form.imageUrl} alt="Preview" className="h-16 w-16 rounded-lg object-cover" />}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:border-brand-400 dark:border-gray-700"><Upload className="h-4 w-4" />{uploading ? 'Uploading…' : t('upload', 'Upload image')}<input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); }} /></label>
          {!form.imageUrl && <span className="text-xs text-gray-400">JPG, PNG or WebP</span>}
        </div>
      </div>
      <div className="flex gap-2"><Button type="submit" loading={save.isPending}>{form.id ? t('saveChanges', 'Save changes') : t('createProduct', 'Create product')}</Button><Button type="button" variant="ghost" onClick={onDone}>{t('cancel', 'Cancel')}</Button></div>
    </form>
  );
}

export function SellerProducts() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const { toast } = useUIStore();
  const { t } = useI18n();
  const { formatMoney } = useMoney();
  const queryClient = useQueryClient();
  const products = useQuery({
    queryKey: ['seller-products', page],
    queryFn: async () => { const response = await api.get<Product[]>('/seller/products?page=' + page); return { items: response.data, meta: response.meta as PaginationMeta }; },
    refetchInterval: 15000,
  });
  useEffect(() => {
    const lastPage = products.data?.meta.totalPages;
    if (lastPage && page > lastPage) setPage(lastPage);
  }, [page, products.data?.meta.totalPages]);
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/seller/products/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-products'] }); queryClient.invalidateQueries({ queryKey: ['seller-dashboard'] }); toast('Product deleted'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title={t('products', 'Products')} subtitle="Create, edit and publish products." action={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" />{t('newProduct', 'New product')}</Button>} />
      {editing && <Card className="p-6"><h2 className="mb-4 text-lg font-bold">{editing === 'new' ? t('newProduct', 'New product') : `Edit ${editing.name}`}</h2><ProductForm product={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} /></Card>}
      <Card className="overflow-hidden">
        {products.isLoading ? <Spinner /> : products.isError ? <ErrorState message={errorMessage(products.error)} /> : !products.data?.items.length ? <EmptyState title="No products yet" description="Add your first product to start selling." icon={<Package className="h-10 w-10" />} /> : (
          <><ResponsiveRecordCards records={products.data.items.map((product) => ({ id: product.id, title: product.name, subtitle: `${product.soldCount} sold`, fields: [{ label: 'SKU', value: product.sku }, { label: 'Price', value: formatMoney(product.price) }, { label: 'Stock', value: product.stock }, { label: 'Status', value: <Badge tone={product.status === 'ACTIVE' ? 'green' : 'gray'}>{titleCase(product.status)}</Badge> }], actions: <><Button size="sm" variant="ghost" onClick={() => setEditing(product)}>Edit</Button><Button size="sm" variant="ghost" className="text-red-600" onClick={() => { if (confirm(`Delete ${product.name}?`)) remove.mutate(product.id); }}><Trash2 className="h-4 w-4" /></Button></> }))} /><div className="hidden overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Product</th><th>SKU</th><th>Price</th><th>Stock</th><th>Status</th><th className="text-right">Actions</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{products.data.items.map((product) => <tr key={product.id}><td className="p-4"><div className="flex items-center gap-3"><img src={product.imageUrl || product.images?.[0]?.url || '/placeholder-product.svg'} alt={product.name} className="h-11 w-11 rounded-lg object-cover" /><div><p className="font-medium">{product.name}</p><p className="text-xs text-gray-400">{product.soldCount} sold</p></div></div></td><td className="font-mono text-xs">{product.sku}</td><td className="font-semibold">{formatMoney(product.price)}</td><td>{product.stock}</td><td><Badge tone={product.status === 'ACTIVE' ? 'green' : 'gray'}>{titleCase(product.status)}</Badge></td><td className="text-right"><Button size="sm" variant="ghost" onClick={() => setEditing(product)}>Edit</Button><Button size="sm" variant="ghost" className="text-red-600" onClick={() => { if (confirm(`Delete ${product.name}?`)) remove.mutate(product.id); }}><Trash2 className="h-4 w-4" /></Button></td></tr>)}</tbody></table></div></>
        )}
      </Card>
      <PaginationControl meta={products.data?.meta} onPage={setPage} />
    </div>
  );
}

export function SellerInventory() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState<Record<string, string>>({});
  const products = useQuery({ queryKey: ['seller-products', 'inventory'], queryFn: async () => (await api.get<Product[]>('/seller/products?limit=100')).data });
  const update = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => api.patch(`/seller/inventory/${id}`, { quantity: qty }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-products'] }); queryClient.invalidateQueries({ queryKey: ['seller-dashboard'] }); toast('Stock updated'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Inventory" subtitle="Set available stock. Changes take effect immediately." />
      {products.isLoading ? <Card><Spinner /></Card> : <>
        <ResponsiveRecordCards records={(products.data ?? []).map((product) => ({ id: product.id, title: product.name, fields: [{ label: 'SKU', value: product.sku }, { label: 'Current stock', value: <Badge tone={product.stock === 0 ? 'red' : product.stock < 10 ? 'yellow' : 'green'}>{product.stock}</Badge> }], actions: <div className="flex w-full items-end gap-2"><Input aria-label={`New stock for ${product.name}`} type="number" min="0" className="w-full" value={quantity[product.id] ?? String(product.stock)} onChange={(e) => setQuantity({ ...quantity, [product.id]: e.target.value })} /><Button size="sm" variant="outline" onClick={() => update.mutate({ id: product.id, qty: Number(quantity[product.id] ?? product.stock) })}>Save</Button></div> }))} />
        <Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Product</th><th>SKU</th><th>Current stock</th><th className="text-right">Update</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{products.data?.map((product) => <tr key={product.id}><td className="p-4"><div className="flex items-center gap-3"><img src={product.imageUrl || product.images?.[0]?.url || '/placeholder-product.svg'} alt={product.name} className="h-10 w-10 rounded object-cover" />{product.name}</div></td><td className="font-mono text-xs">{product.sku}</td><td><Badge tone={product.stock === 0 ? 'red' : product.stock < 10 ? 'yellow' : 'green'}>{product.stock}</Badge></td><td className="text-right"><div className="inline-flex items-center gap-2"><Input type="number" min="0" className="w-24" value={quantity[product.id] ?? String(product.stock)} onChange={(e) => setQuantity({ ...quantity, [product.id]: e.target.value })} /><Button size="sm" variant="outline" onClick={() => update.mutate({ id: product.id, qty: Number(quantity[product.id] ?? product.stock) })}>Save</Button></div></td></tr>)}</tbody></table></Card>
      </>}
    </div>
  );
}

function ShipmentControls({ orderId }: { orderId: string }) {
  const queryClient = useQueryClient();
  const { toast } = useUIStore();
  const order = useQuery({ queryKey: ['seller-order-detail', orderId], queryFn: async () => (await api.get<Order>(`/orders/${orderId}`)).data });
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: unknown }) => api.patch(`/seller/shipments/${id}`, body),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-order-detail', orderId] }); queryClient.invalidateQueries({ queryKey: ['seller-orders'] }); queryClient.invalidateQueries({ queryKey: ['seller-dashboard'] }); queryClient.invalidateQueries({ queryKey: ['tracking'] }); toast('Shipment updated'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const shipment = order.data?.shipments?.[0];
  if (!shipment) return <span className="text-xs text-gray-400">No shipment</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={shipment.status} onChange={(e) => patch.mutate({ id: shipment.id, body: { status: e.target.value } })} className="w-36"><option value="PREPARING">Preparing</option><option value="SHIPPED">Shipped</option><option value="IN_TRANSIT">In transit</option><option value="DELIVERED">Delivered</option><option value="CANCELLED">Cancelled</option></Select>
      <Input defaultValue={shipment.trackingNumber ?? ''} placeholder="Tracking number" className="w-40" onBlur={(e) => { if (e.target.value !== shipment.trackingNumber) patch.mutate({ id: shipment.id, body: { trackingNumber: e.target.value } }); }} />
    </div>
  );
}

export function SellerOrders() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { formatMoney } = useMoney();
  const orders = useQuery({
    queryKey: ['seller-orders', page, status],
    queryFn: async () => { const params = new URLSearchParams({ page: String(page) }); if (status) params.set('status', status); const response = await api.get<SellerOrder[]>('/seller/orders?' + params); return { items: response.data, meta: response.meta as PaginationMeta }; },
    refetchInterval: 15000,
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Orders" subtitle="Fulfill orders and update shipments." action={<Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select>} />
      <Card className="space-y-4 p-4">
        {orders.isLoading && <Spinner />}
        {orders.isError && <ErrorState message={errorMessage(orders.error)} />}
        {!orders.data?.items.length && !orders.isLoading && <EmptyState title="No orders" description="Orders for your products will appear here." icon={<ShoppingBag className="h-10 w-10" />} />}
        {orders.data?.items.map((so) => (
          <div key={so.id} className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{so.order?.orderNumber ?? so.orderId}</p><p className="text-xs text-gray-400">{dateTime(so.order?.createdAt)} · {so.order?.user?.email ?? 'Guest'}</p></div><div className="flex gap-2"><Badge tone="blue">{titleCase(so.status)}</Badge><span className="font-bold">{formatMoney(so.netAmount)}</span></div></div>
            <div className="mt-3 flex flex-wrap gap-2">{so.order?.items?.map((item) => <img key={item.id} src={item.imageUrl || '/placeholder-product.svg'} alt={item.nameSnapshot} className="h-10 w-10 rounded object-cover" />)}</div>
            <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800"><ShipmentControls orderId={so.orderId ?? so.order?.id} /></div>
          </div>
        ))}
      </Card>
      <PaginationControl meta={orders.data?.meta} onPage={setPage} />
    </div>
  );
}

export function SellerPayouts() {
  const { formatMoney } = useMoney();
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const dashboard = useQuery({ queryKey: ['seller-dashboard'], queryFn: async () => (await api.get<SellerDashboard>('/seller/dashboard')).data });
  const payouts = useQuery({ queryKey: ['seller-payouts'], queryFn: async () => (await api.get<any[]>('/seller/payouts')).data });
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Bank transfer');
  const withdraw = useMutation({
    mutationFn: () => api.post('/seller/payouts', { amount: Number(amount), method }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-payouts'] }); queryClient.invalidateQueries({ queryKey: ['seller-dashboard'] }); setAmount(''); toast('Payout requested'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Payouts" subtitle="Withdraw your available earnings." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><p className="text-sm text-gray-500">Available to withdraw</p><p className="mt-2 text-3xl font-bold text-ink dark:text-white">{formatMoney(dashboard.data?.stats.availablePayout ?? 0)}</p><p className="mt-2 text-xs text-gray-400">Commission withheld: {formatMoney(dashboard.data?.stats.commissionPaid ?? 0)}</p><form onSubmit={(e: FormEvent) => { e.preventDefault(); withdraw.mutate(); }} className="mt-6 space-y-4"><Input label="Amount" type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /><Select label="Payout method" value={method} onChange={(e) => setMethod(e.target.value)}><option>Bank transfer</option><option>PayPal</option><option>MTN MoMo</option><option>Airtel Money</option></Select><Button type="submit" loading={withdraw.isPending}>Request payout</Button></form></Card>
        <Card className="p-6"><h2 className="font-semibold">Payout history</h2><div className="mt-4 space-y-3">{payouts.data?.length ? payouts.data.map((payout) => <div key={payout.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-3 text-sm dark:border-gray-800"><div><p className="font-semibold">{formatMoney(payout.amount)} · {payout.method}</p><p className="text-xs text-gray-400">{date(payout.requestedAt)} · {payout.reference}</p></div><Badge tone={payout.status === 'PAID' ? 'green' : 'yellow'}>{titleCase(payout.status)}</Badge></div>) : <p className="text-sm text-gray-500">No payout requests yet.</p>}</div></Card>
      </div>
    </div>
  );
}

export function SellerPromotions() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const promotions = useQuery({ queryKey: ['seller-promotions'], queryFn: async () => (await api.get<any[]>('/seller/promotions')).data });
  const [form, setForm] = useState({ name: '', description: '', startsAt: new Date().toISOString().slice(0, 16), endsAt: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 16) });
  const create = useMutation({
    mutationFn: () => api.post('/seller/promotions', { ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-promotions'] }); toast('Promotion created'); setForm({ ...form, name: '', description: '' }); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/seller/promotions/${id}`), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['seller-promotions'] }) });
  return (
    <div className="space-y-6">
      <SectionHeading title="Promotions" subtitle="Create time-limited promotions." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><form onSubmit={(e: FormEvent) => { e.preventDefault(); create.mutate(); }} className="space-y-4"><Input label="Campaign name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /><Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /><Input label="Starts at" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required /><Input label="Ends at" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} required /><Button type="submit" loading={create.isPending}>Create promotion</Button></form></Card>
        <Card className="p-6"><h2 className="font-semibold">Active & upcoming</h2><div className="mt-4 space-y-3">{promotions.data?.length ? promotions.data.map((promo) => <div key={promo.id} className="flex items-start justify-between rounded-lg border border-gray-100 p-3 dark:border-gray-800"><div><p className="font-semibold">{promo.name}</p><p className="text-xs text-gray-400">{date(promo.startsAt)} → {date(promo.endsAt)}</p></div><div className="flex gap-2"><Badge tone={promo.isActive ? 'green' : 'gray'}>{promo.isActive ? 'Active' : 'Inactive'}</Badge><Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove.mutate(promo.id)}><Trash2 className="h-4 w-4" /></Button></div></div>) : <p className="text-sm text-gray-500">No promotions yet.</p>}</div></Card>
      </div>
    </div>
  );
}

export function SellerReviews() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const reviews = useQuery({ queryKey: ['seller-reviews'], queryFn: async () => (await api.get<Review[]>('/seller/reviews')).data });
  const [response, setResponse] = useState<Record<string, string>>({});
  const respond = useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => api.post(`/seller/reviews/${id}/respond`, { response: text }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-reviews'] }); toast('Response published'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6">
      <SectionHeading title="Reviews" subtitle="Reply publicly to customer feedback." />
      {reviews.data?.length ? reviews.data.map((review) => <Card key={review.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /><span className="font-semibold">{review.rating}/5 · {review.title || review.product?.name}</span></div><p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{review.body}</p><p className="mt-1 text-xs text-gray-400">{review.user?.email ?? 'Customer'} · {date(review.createdAt)}</p></div><Badge tone={review.status === 'APPROVED' ? 'green' : 'yellow'}>{titleCase(review.status)}</Badge></div>{review.sellerResponse && <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800/60"><strong>Your reply:</strong> {review.sellerResponse}</p>}<div className="mt-4 flex gap-2"><Input value={response[review.id] ?? ''} onChange={(e) => setResponse({ ...response, [review.id]: e.target.value })} placeholder="Write a public reply" /><Button size="sm" onClick={() => respond.mutate({ id: review.id, text: response[review.id] ?? '' })} disabled={!response[review.id]}>Reply</Button></div></Card>) : <EmptyState title="No reviews yet" description="Customer feedback for your products will show here." icon={<MessageSquare className="h-10 w-10" />} />}
    </div>
  );
}

export function SellerCustomers() {
  const customers = useQuery({ queryKey: ['seller-customers'], queryFn: async () => (await api.get<any[]>('/seller/customers')).data });
  const { formatMoney } = useMoney();
  return (
    <div className="space-y-6"><SectionHeading title="Customers" subtitle="People who have ordered from your store." />
      {customers.data?.length ? <><ResponsiveRecordCards records={customers.data.map((customer) => ({ id: customer.id, title: customer.name, subtitle: customer.email, fields: [{ label: 'Country', value: customer.country ?? '—' }, { label: 'Orders', value: customer.orders }, { label: 'Total spent', value: formatMoney(customer.spent) }] }))} /><Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Customer</th><th>Country</th><th>Orders</th><th className="text-right">Total spent</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{customers.data.map((customer) => <tr key={customer.id}><td className="p-4"><p className="font-medium">{customer.name}</p><p className="text-xs text-gray-400">{customer.email}</p></td><td>{customer.country ?? '—'}</td><td>{customer.orders}</td><td className="text-right font-semibold">{formatMoney(customer.spent)}</td></tr>)}</tbody></table></Card></> : <EmptyState title="No customers yet" description="Your buyers will appear here after their first order." icon={<Users className="h-10 w-10" />} />}
    </div>
  );
}

export function SellerTransactions() {
  const { formatMoney } = useMoney();
  const transactions = useQuery({ queryKey: ['seller-transactions'], queryFn: async () => (await api.get<{ sales: any[]; payouts: any[] }>('/seller/transactions')).data });
  const rows = [...(transactions.data?.sales ?? []), ...(transactions.data?.payouts ?? [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return (
    <div className="space-y-6"><SectionHeading title="Transactions" subtitle="Sales and payouts." />
      {rows.length ? <><ResponsiveRecordCards records={rows.map((row) => ({ id: `${row.type}-${row.id}`, title: <Badge tone={row.type === 'SALE' ? 'green' : 'blue'}>{row.type}</Badge>, subtitle: row.orderNumber ?? row.reference ?? '—', fields: [{ label: 'Date', value: dateTime(row.date) }, { label: 'Status', value: row.status ? titleCase(row.status) : '—' }, { label: 'Amount', value: formatMoney(row.amount) }] }))} /><Card className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60"><tr><th className="p-4">Type</th><th>Reference</th><th>Date</th><th>Status</th><th className="text-right">Amount</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{rows.map((row) => <tr key={`${row.type}-${row.id}`}><td className="p-4"><Badge tone={row.type === 'SALE' ? 'green' : 'blue'}>{row.type}</Badge></td><td>{row.orderNumber ?? row.reference ?? '—'}</td><td>{dateTime(row.date)}</td><td>{row.status ? titleCase(row.status) : '—'}</td><td className="text-right font-semibold">{formatMoney(row.amount)}</td></tr>)}</tbody></table></Card></> : <Spinner />}
    </div>
  );
}

export function SellerStoreSettings() {
  const { toast } = useUIStore();
  const queryClient = useQueryClient();
  const dashboard = useQuery({ queryKey: ['seller-dashboard'], queryFn: async () => (await api.get<SellerDashboard>('/seller/dashboard')).data });
  const store = dashboard.data?.seller.store;
  const [form, setForm] = useState({ name: '', description: '', logoUrl: '', bannerUrl: '', location: '', country: 'RW' });
  useEffect(() => {
    if (store) setForm({ name: store.name, description: store.description, logoUrl: store.logoUrl ?? '', bannerUrl: store.bannerUrl ?? '', location: store.location ?? '', country: store.country ?? 'RW' });
  }, [store?.id, store?.name, store?.description, store?.logoUrl, store?.bannerUrl, store?.location, store?.country]);
  const save = useMutation({
    mutationFn: () => api.patch('/seller/store', form),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seller-dashboard'] }); toast('Store settings saved'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  return (
    <div className="space-y-6"><SectionHeading title="Store settings" subtitle="Customize how your storefront looks." />
      <Card className="p-6"><form onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }} className="grid gap-4 sm:grid-cols-2"><Input label="Store name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /><Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /><Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} className="sm:col-span-2" /><Input label="Logo URL" type="url" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} /><Input label="Banner URL" type="url" value={form.bannerUrl} onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })} /><Select label="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>{['RW', 'US', 'GB', 'DE', 'FR', 'GH', 'NG', 'KE', 'IN', 'BR', 'CA', 'AU'].map((c) => <option key={c}>{c}</option>)}</Select><div className="sm:col-span-2"><Button type="submit" loading={save.isPending}><CheckCircle2 className="h-4 w-4" />Save store settings</Button></div></form></Card>
    </div>
  );
}
