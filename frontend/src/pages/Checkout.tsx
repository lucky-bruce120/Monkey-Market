import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { ArrowLeft, CheckCircle2, CreditCard, Lock, RefreshCw, ShieldCheck, Smartphone } from 'lucide-react';
import { api, errorMessage } from '@/services/api';
import { useCart } from '@/hooks/useShop';
import { useMoney } from '@/hooks/useMoney';
import { useUIStore } from '@/store/ui';
import { usePreferences } from '@/store/preferences';
import { Button, Card, EmptyState, Input, Select, Skeleton, cx } from '@/components/ui';
import type { Order, Payment } from '@/types';

const addressSchema = z.object({
  fullName: z.string().min(2, 'Enter the recipient name'),
  phone: z.string().min(5, 'Enter a valid phone number'),
  line1: z.string().min(3, 'Enter a street address'),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().optional(),
  postalCode: z.string().min(2),
  country: z.string().length(2, 'Use a two-letter country code'),
});
const checkoutSchema = z.object({
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  sameAsShipping: z.boolean(),
  deliveryMethod: z.enum(['STANDARD', 'EXPRESS', 'OVERNIGHT']),
  paymentMethod: z.enum(['STRIPE', 'PAYPAL', 'MTN_MOMO', 'AIRTEL_MONEY']),
  currency: z.string().min(3).max(3),
  notes: z.string().optional(),
}).refine((checkout) => checkout.sameAsShipping || Boolean(checkout.billingAddress), {
  path: ['billingAddress'], message: 'Enter billing details or use the shipping address',
});
type CheckoutForm = z.infer<typeof checkoutSchema>;

type PaymentState = { order: Order; paymentId: string; clientSecret?: string | null; checkoutUrl?: string | null; reference?: string | null; mode: string };

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

export default function Checkout() {
  const navigate = useNavigate();
  const { data: cart, isLoading } = useCart();
  const { toast } = useUIStore();
  const { formatMoney } = useMoney();
  const { country } = usePreferences();
  const [paymentState, setPaymentState] = useState<PaymentState | null>(null);
  const [paid, setPaid] = useState(false);
  const { data: methods } = useQuery({ queryKey: ['payment-methods'], queryFn: async () => (await api.get<any[]>('/payments/methods')).data });

  const form = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      sameAsShipping: true, deliveryMethod: 'STANDARD', paymentMethod: 'STRIPE', currency: 'USD',
      shippingAddress: { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', country },
    },
  });
  const paymentMethod = form.watch('paymentMethod');
  const sameAsShipping = form.watch('sameAsShipping');

  const checkout = useMutation({
    mutationFn: (values: CheckoutForm) => api.post<{ order: Order; payment: any }>('/orders/checkout', values),
    onSuccess: (result) => {
      const payment = result.data.payment;
      const state: PaymentState = {
        order: result.data.order,
        paymentId: payment.paymentId,
        clientSecret: payment.clientSecret,
        checkoutUrl: payment.checkoutUrl,
        reference: payment.reference,
        mode: payment.mode,
      };
      if (payment.checkoutUrl && payment.provider === 'PAYPAL') {
        window.location.href = payment.checkoutUrl;
        return;
      }
      setPaymentState(state);
      if (state.mode === 'development') toast('Sandbox order created — confirm the test payment below', 'info');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const confirmDev = useMutation({
    mutationFn: () => api.post(`/payments/dev/confirm`, { paymentId: paymentState!.paymentId }),
    onSuccess: () => { setPaid(true); toast('Payment verified'); setTimeout(() => navigate(`/orders/${paymentState!.order.id}?confirmed=1`), 700); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  if (isLoading || !cart) return <div className="mx-auto max-w-6xl px-4 py-10"><Skeleton className="h-96 w-full" /></div>;
  if (!cart.lines.length && !paymentState) return <div className="mx-auto max-w-5xl px-4 py-14"><EmptyState title="Your cart is empty" description="Add products before checking out." action={<Link to="/shop"><Button>Browse products</Button></Link>} /></div>;

  if (paymentState) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-900/40"><CreditCard className="h-7 w-7" /></div>
          <h1 className="mt-4 text-2xl font-bold">Complete your payment</h1>
          <p className="mt-2 text-sm text-gray-500">Order <strong>{paymentState.order.orderNumber}</strong> · {formatMoney(paymentState.order.total)} · {paymentState.order.paymentMethod}</p>
          {paid && <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-emerald-600"><CheckCircle2 className="h-4 w-4" /> Payment verified. Redirecting…</p>}
          {paymentState.mode === 'development' ? (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-left text-sm dark:border-amber-900 dark:bg-amber-950/30">
              <p className="font-semibold text-amber-900 dark:text-amber-200">Sandbox mode</p>
              <p className="mt-1 text-amber-800 dark:text-amber-300">No live payment provider credentials are configured. Confirm the test payment to continue. Production servers reject this endpoint and require verified provider webhooks.</p>
              <Button className="mt-4" loading={confirmDev.isPending} onClick={() => confirmDev.mutate()}>Confirm test payment</Button>
            </div>
          ) : null}
          {paymentState.clientSecret && (
            publishableKey && stripePromise ? (
              <StripePayment clientSecret={paymentState.clientSecret} onPaid={() => { setPaid(true); setTimeout(() => navigate(`/orders/${paymentState.order.id}?confirmed=1`), 1200); }} />
            ) : (
              <p className="mt-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">Set <code>VITE_STRIPE_PUBLISHABLE_KEY</code> to enable the secure card form.</p>
            )
          )}
          {['MTN_MOMO', 'AIRTEL_MONEY'].includes(paymentState.order.paymentMethod) && (
            <div className="mt-6 rounded-xl bg-gray-50 p-5 text-left text-sm dark:bg-gray-800">
              <p className="font-semibold">{paymentState.order.paymentMethod === 'MTN_MOMO' ? 'MTN Mobile Money' : 'Airtel Money'}</p>
              <p className="mt-1 text-gray-600 dark:text-gray-300">Approve the payment prompt on your phone. Reference: <strong>{paymentState.reference}</strong></p>
              <CheckPaymentStatus orderId={paymentState.order.id} onPaid={() => { setPaid(true); navigate(`/orders/${paymentState.order.id}?confirmed=1`); }} />
            </div>
          )}
          {paymentState.checkoutUrl && paymentState.order.paymentMethod !== 'PAYPAL' && <a href={paymentState.checkoutUrl} className="mt-5 inline-block text-brand-600 underline">Open payment page</a>}
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <button onClick={() => navigate('/cart')} className="mb-4 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Back to cart</button>
      <h1 className="mb-6 text-2xl font-bold sm:text-3xl">Checkout</h1>
      <form onSubmit={form.handleSubmit((values) => checkout.mutate(values))} className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card className="p-6">
            <h2 className="text-lg font-bold">Shipping address</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="Full name" {...form.register('shippingAddress.fullName')} error={form.formState.errors.shippingAddress?.fullName?.message} />
              <Input label="Phone" {...form.register('shippingAddress.phone')} error={form.formState.errors.shippingAddress?.phone?.message} />
              <div className="sm:col-span-2"><Input label="Street address" {...form.register('shippingAddress.line1')} error={form.formState.errors.shippingAddress?.line1?.message} /></div>
              <Input label="Apartment, suite (optional)" {...form.register('shippingAddress.line2')} />
              <Input label="City" {...form.register('shippingAddress.city')} error={form.formState.errors.shippingAddress?.city?.message} />
              <Input label="State / region" {...form.register('shippingAddress.state')} />
              <Input label="Postal code" {...form.register('shippingAddress.postalCode')} error={form.formState.errors.shippingAddress?.postalCode?.message} />
              <Input label="Country code" maxLength={2} {...form.register('shippingAddress.country')} error={form.formState.errors.shippingAddress?.country?.message} />
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" {...form.register('sameAsShipping')} className="h-4 w-4 accent-brand-500" /> Billing address is the same as shipping</label>
            {!sameAsShipping && (
              <div className="mt-4 grid gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2 dark:border-gray-800">
                <Input label="Billing full name" required {...form.register('billingAddress.fullName')} error={form.formState.errors.billingAddress?.fullName?.message} />
                <Input label="Billing phone" required {...form.register('billingAddress.phone')} error={form.formState.errors.billingAddress?.phone?.message} />
                <div className="sm:col-span-2"><Input label="Billing street" required {...form.register('billingAddress.line1')} error={form.formState.errors.billingAddress?.line1?.message} /></div>
                <Input label="Billing city" required {...form.register('billingAddress.city')} error={form.formState.errors.billingAddress?.city?.message} />
                <Input label="Billing postal code" required {...form.register('billingAddress.postalCode')} error={form.formState.errors.billingAddress?.postalCode?.message} />
                <Input label="Billing country" required maxLength={2} {...form.register('billingAddress.country')} error={form.formState.errors.billingAddress?.country?.message} />
                {form.formState.errors.billingAddress?.message && <p className="text-sm text-red-600 sm:col-span-2">{form.formState.errors.billingAddress.message}</p>}
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold">Delivery method</h2>
            <div className="mt-4 space-y-2">
              {[['STANDARD', 'Standard (5-12 days)', cart.shipping], ['EXPRESS', 'Express (3-5 days)', 12.99], ['OVERNIGHT', 'Overnight (1 day)', 19.99]].map(([value, label, fee]) => (
                <label key={String(value)} className={cx('flex cursor-pointer items-center justify-between rounded-xl border p-4 text-sm', paymentMethod && form.watch('deliveryMethod') === value ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30' : 'border-gray-200 dark:border-gray-700')}>
                  <span className="flex items-center gap-3"><input type="radio" value={String(value)} {...form.register('deliveryMethod')} className="accent-brand-500" /> {label}</span>
                  <span className="font-semibold">{Number(fee) === 0 ? 'FREE' : formatMoney(Number(fee))}</span>
                </label>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold">Payment method</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500"><Lock className="h-3 w-3" /> Payments are processed by verified providers. We never store card details.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {(methods ?? []).map((method: any) => (
                <label key={method.id} className={cx('flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm', paymentMethod === method.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30' : 'border-gray-200 dark:border-gray-700')}>
                  <input type="radio" value={method.id} {...form.register('paymentMethod')} className="accent-brand-500" />
                  {method.id === 'STRIPE' ? <CreditCard className="h-5 w-5 text-brand-500" /> : method.id.includes('MOMO') || method.id === 'AIRTEL_MONEY' ? <Smartphone className="h-5 w-5 text-brand-500" /> : <ShieldCheck className="h-5 w-5 text-brand-500" />}
                  <span className="flex-1">{method.label}</span>
                  <span className={cx('h-2 w-2 rounded-full', method.configured ? 'bg-emerald-500' : 'bg-amber-400')} title={method.configured ? 'Configured' : 'Sandbox mode'} />
                </label>
              ))}
            </div>
            <div className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-800"><span className="font-medium">Payment currency: USD.</span><span className="ml-1 text-gray-500">Prices on the site follow your selected display currency.</span></div>
          </Card>
        </div>

        <Card className="h-fit p-6">
          <h2 className="text-lg font-bold">Order summary</h2>
          <div className="mt-4 max-h-64 space-y-3 overflow-y-auto">
            {cart.lines.map((line) => (
              <div key={line.id} className="flex gap-3">
                <img src={line.image ?? '/placeholder-product.svg'} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{line.name}</p><p className="text-xs text-gray-400">Qty {line.quantity}</p></div>
                <span className="text-sm font-semibold">{formatMoney(line.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-sm dark:border-gray-800">
            <SummaryRow label="Subtotal" value={formatMoney(cart.subtotal)} />
            {cart.discount > 0 && <SummaryRow label="Discount" value={`-${formatMoney(cart.discount)}`} />}
            <SummaryRow label="Shipping" value={cart.shipping === 0 ? 'FREE' : formatMoney(cart.shipping)} />
            <SummaryRow label="Tax" value={formatMoney(cart.tax)} />
            <div className="border-t border-gray-100 pt-2 dark:border-gray-800"><SummaryRow label="Total" value={formatMoney(cart.total)} bold /></div>
          </div>
          <Button type="submit" size="lg" className="mt-6 w-full" loading={checkout.isPending}>Place order securely</Button>
          <p className="mt-3 text-center text-xs text-gray-400">By placing an order you agree to our Terms and Privacy Policy.</p>
        </Card>
      </form>
    </div>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return <div className="flex justify-between"><span className={bold ? 'font-bold' : 'text-gray-500'}>{label}</span><span className={bold ? 'text-xl font-bold text-brand-600' : ''}>{value}</span></div>;
}

function StripePayment({ clientSecret, onPaid }: { clientSecret: string; onPaid: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useUIStore();
  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    const result = await stripe.confirmCardPayment(clientSecret, { payment_method: { card: elements.getElement(CardElement)! } });
    if (result.error) {
      toast(result.error.message ?? 'Payment failed', 'error');
      setProcessing(false);
    } else if (result.paymentIntent?.status === 'succeeded') {
      setSucceeded(true);
      setProcessing(false);
      toast('Payment authorised by Stripe. Verifying with the provider…', 'info');
      onPaid();
    }
  };

  return (
    <form onSubmit={pay} className="mt-6 rounded-xl border border-gray-200 p-4 text-left dark:border-gray-700">
      <p className="mb-3 text-sm font-semibold">Card details (processed by Stripe)</p>
      <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-600"><CardElement /></div>
      <Button type="submit" className="mt-4 w-full" disabled={!stripe || processing} loading={processing}>{succeeded ? <><CheckCircle2 className="h-4 w-4" /> Verified</> : 'Pay securely'}</Button>
    </form>
  );
}

function CheckPaymentStatus({ orderId, onPaid }: { orderId: string; onPaid: () => void }) {
  const { toast } = useUIStore();
  const [attempts, setAttempts] = useState(0);
  const query = useQuery({
    queryKey: ['payment-status', orderId, attempts],
    enabled: attempts > 0 && attempts < 12,
    refetchInterval: 3000,
    queryFn: async () => (await api.get<Payment[]>(`/payments/order/${orderId}`)).data,
  });
  useEffect(() => {
    if (query.data?.some((p) => p.status === 'PAID')) onPaid();
  }, [query.data]);
  return <Button variant="outline" size="sm" className="mt-3" loading={query.isFetching} onClick={() => { setAttempts((n) => n + 1); toast('Checking payment status…', 'info'); }}><RefreshCw className="mr-1 h-4 w-4" /> I have paid — check status</Button>;
}

export function CheckoutWithElements() {
  return stripePromise ? <Elements stripe={stripePromise}><Checkout /></Elements> : <Checkout />;
}
