import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Minus, Plus, ShoppingCart, Tag, Trash2 } from 'lucide-react';
import { api, errorMessage } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { useCart } from '@/hooks/useShop';
import { useMoney } from '@/hooks/useMoney';
import { useUIStore } from '@/store/ui';
import { Button, Card, EmptyState, Input, Skeleton } from '@/components/ui';

export default function CartPage() {
  const { data: cart, isLoading } = useCart();
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const { toast } = useUIStore();
  const { formatMoney } = useMoney();
  const [code, setCode] = useState('');

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['cart'] });

  const updateQty = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) => api.patch(`/cart/items/${id}`, { quantity }),
    onSuccess: () => invalidate(),
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/cart/items/${id}`),
    onSuccess: () => { invalidate(); toast('Item removed', 'info'); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const applyCoupon = useMutation({
    mutationFn: () => api.post('/cart/coupon', { code }),
    onSuccess: () => { invalidate(); toast('Coupon applied'); setCode(''); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });
  const clear = useMutation({
    mutationFn: () => api.delete('/cart'),
    onSuccess: () => { invalidate(); toast('Cart cleared', 'info'); },
  });

  if (isLoading) return <div className="mx-auto max-w-6xl px-4 py-10"><Skeleton className="h-96 w-full" /></div>;

  if (!cart?.lines.length) return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <EmptyState
        icon={<ShoppingCart className="h-10 w-10" />}
        title="Your cart is empty"
        description="Add products to your cart to see them here."
        action={<Link to="/shop"><Button size="lg">Start shopping <ArrowRight className="h-4 w-4" /></Button></Link>}
      />
    </div>
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold sm:text-3xl">Shopping cart</h1><p className="mt-1 text-sm text-gray-500">{cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'} from {new Set(cart.lines.map((l) => l.sellerId)).size} {new Set(cart.lines.map((l) => l.sellerId)).size === 1 ? 'seller' : 'sellers'}</p></div>
        <Link to="/shop" className="text-sm font-semibold text-brand-600 hover:underline">Continue shopping →</Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {cart.lines.map((line) => (
            <Card key={line.id} className="flex flex-wrap items-center gap-4 p-4">
              <Link to={`/product/${line.slug}`} className="shrink-0"><img src={line.image ?? '/placeholder-product.svg'} alt="" className="h-24 w-24 rounded-xl object-cover" /></Link>
              <div className="min-w-[180px] flex-1">
                <Link to={`/product/${line.slug}`} className="font-semibold hover:text-brand-600">{line.name}</Link>
                <p className="mt-1 text-xs text-gray-400">{line.storeName} · {line.sku}{line.variantName ? ` · ${line.variantName}` : ''}</p>
                <p className="mt-1 text-sm font-semibold text-brand-600">{formatMoney(line.unitPrice)}</p>
                {!line.available && <p className="mt-1 text-xs text-red-600">Only {line.stock} available</p>}
              </div>
              <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-700">
                <button onClick={() => updateQty.mutate({ id: line.id, quantity: line.quantity - 1 })} aria-label="Decrease quantity" className="p-2.5"><Minus className="h-4 w-4" /></button>
                <span className="w-9 text-center text-sm font-semibold">{line.quantity}</span>
                <button onClick={() => updateQty.mutate({ id: line.id, quantity: line.quantity + 1 })} disabled={line.quantity >= line.stock} aria-label="Increase quantity" className="p-2.5 disabled:opacity-40"><Plus className="h-4 w-4" /></button>
              </div>
              <div className="text-right">
                <p className="font-bold">{formatMoney(line.lineTotal)}</p>
                <button onClick={() => remove.mutate(line.id)} className="mt-1 inline-flex items-center gap-1 text-xs text-red-600 hover:underline"><Trash2 className="h-3 w-3" /> Remove</button>
              </div>
            </Card>
          ))}
          <button onClick={() => clear.mutate()} className="text-sm text-gray-500 hover:text-red-600">Clear cart</button>
        </div>
        <Card className="h-fit p-6">
          <h2 className="text-lg font-bold">Order summary</h2>
          <div className="mt-5 space-y-3 text-sm">
            <Row label="Subtotal" value={formatMoney(cart.subtotal)} />
            {cart.discount > 0 && <Row label="Discount" value={`-${formatMoney(cart.discount)}`} tone="green" />}
            <Row label="Shipping" value={cart.shipping === 0 ? 'FREE' : formatMoney(cart.shipping)} />
            <Row label="Estimated tax" value={formatMoney(cart.tax)} />
            <div className="border-t border-gray-100 pt-3 dark:border-gray-800"><Row label="Total" value={formatMoney(cart.total)} bold /></div>
          </div>
          <div className="mt-5">
            <p className="mb-2 text-sm font-medium"><Tag className="mr-1 inline h-4 w-4" /> Coupon code</p>
            <div className="flex gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" aria-label="Coupon code" />
              <Button variant="outline" loading={applyCoupon.isPending} onClick={() => code && applyCoupon.mutate()}>Apply</Button>
            </div>
            {cart.couponCode && <p className="mt-2 text-xs text-emerald-600">Applied: {cart.couponCode} <button className="underline" onClick={() => api.delete('/cart/coupon').then(invalidate)}>remove</button></p>}
            {cart.couponError && <p className="mt-2 text-xs text-red-600">{cart.couponError}</p>}
          </div>
          {(!user || user.role === 'CUSTOMER') ? <Link to="/checkout" className="mt-6 block"><Button size="lg" className="w-full">Proceed to checkout <ArrowRight className="h-4 w-4" /></Button></Link> : <p className="mt-6 rounded-lg bg-gray-50 p-3 text-center text-sm text-gray-500 dark:bg-gray-800">Seller accounts cannot place orders.</p>}
          <p className="mt-3 text-center text-xs text-gray-400">Secure checkout · Buyer protection included</p>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, bold, tone }: { label: string; value: string; bold?: boolean; tone?: 'green' }) {
  return <div className="flex justify-between"><span className={bold ? 'font-bold' : 'text-gray-500'}>{label}</span><span className={cxClass(bold, tone)}>{value}</span></div>;
}
function cxClass(bold?: boolean, tone?: 'green') {
  return `${bold ? 'text-xl font-bold text-brand-600' : ''} ${tone === 'green' ? 'text-emerald-600' : ''}`.trim();
}
