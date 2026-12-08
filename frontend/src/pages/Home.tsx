import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Globe2, Headphones, RotateCcw, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useI18n } from '@/hooks/useI18n';
import { useCategories, useProducts } from '@/hooks/useShop';
import { ProductCard, ProductGrid } from '@/components/ProductCard';
import { Countdown } from '@/components/Countdown';
import { Badge, Button, EmptyState, SectionHeading } from '@/components/ui';
import { MonkeyMark } from '@/components/Logo';
import type { Category, Product } from '@/types';

const categoryIcons: Record<string, React.ReactNode> = {
  electronics: <Sparkles className="h-6 w-6" />, fashion: <BadgeCheck className="h-6 w-6" />,
  'home-living': <Globe2 className="h-6 w-6" />, beauty: <Sparkles className="h-6 w-6" />,
  'sports-outdoors': <Truck className="h-6 w-6" />, books: <BadgeCheck className="h-6 w-6" />,
  'toys-games': <Sparkles className="h-6 w-6" />, audio: <Headphones className="h-6 w-6" />,
};

export default function Home() {
  const { t } = useI18n();
  const { data: categories } = useCategories();
  const flash = useProducts({ flash: 'true', limit: '8' });
  const featured = useProducts({ featured: 'true', limit: '8' });
  const best = useProducts({ sort: 'best-selling', limit: '8' });
  const fresh = useProducts({ sort: 'newest', limit: '8' });
  const dealsEnd = flash.data?.items.find((p) => p.flashEnd)?.flashEnd;
  const recentIds = JSON.parse(localStorage.getItem('mm_recent') ?? '[]') as string[];
  const recent = useQuery({
    queryKey: ['recent-products', recentIds.join(',')],
    enabled: recentIds.length > 0,
    queryFn: async () => (await api.get<Product[]>('/catalog/products?' + new URLSearchParams({ ids: recentIds.join(',') }))).data,
  });

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-amber-500 text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-black/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-[1400px] gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-8 lg:py-16">
          <div className="animate-fade-up">
            <Badge className="bg-white/20 text-white backdrop-blur"><Sparkles className="mr-1 h-3 w-3" /> The global marketplace</Badge>
            <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:mt-5 sm:text-6xl">
              Shop Smart.<br /><span className="text-amber-200">Trade Global.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-orange-50 sm:mt-5 sm:text-lg">
              Millions of products, independent sellers and deals that move fast. Discover a better way to shop from anywhere in the world.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
              <Link to="/shop"><Button size="lg" variant="secondary" className="gap-2">{t('products', 'Explore products')} <ArrowRight className="h-4 w-4" /></Button></Link>
              <Link to="/flash-deals"><Button size="lg" variant="outline" className="border-white/60 bg-white/10 text-white hover:bg-white/20 hover:text-white">{t('shop', 'Shop flash deals')}</Button></Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-orange-50 sm:mt-8">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Buyer protection</span>
              <span className="flex items-center gap-2"><Globe2 className="h-4 w-4" /> Ships worldwide</span>
              <span className="flex items-center gap-2"><RotateCcw className="h-4 w-4" /> Easy returns</span>
            </div>
          </div>
          <div className="relative hidden items-center justify-center lg:flex">
            <div className="relative rounded-[36px] border border-white/30 bg-white/10 p-8 backdrop-blur">
              <MonkeyMark className="h-64 w-64 drop-shadow-2xl" />
              <div className="absolute -left-6 top-8 rounded-2xl bg-white px-4 py-3 text-ink shadow-hover">
                <p className="text-xs font-medium text-gray-500">Flash deals</p>
                <p className="text-lg font-extrabold text-brand-600">Up to 60% off</p>
              </div>
              <div className="absolute -bottom-4 -right-8 rounded-2xl bg-ink px-4 py-3 text-white shadow-hover">
                <p className="text-xs text-gray-400">Verified sellers</p>
                <p className="text-lg font-extrabold">12,000+</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-b border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 px-4 py-4 text-center text-xs font-medium text-gray-600 sm:grid-cols-4 sm:gap-4 sm:px-6 sm:py-5 dark:text-gray-300">
          <span className="flex items-center justify-center gap-2"><Truck className="h-5 w-5 text-brand-500" /> Fast, tracked delivery</span>
          <span className="flex items-center justify-center gap-2"><ShieldCheck className="h-5 w-5 text-brand-500" /> Secure payments</span>
          <span className="flex items-center justify-center gap-2"><BadgeCheck className="h-5 w-5 text-brand-500" /> Verified marketplace</span>
          <span className="flex items-center justify-center gap-2"><Headphones className="h-5 w-5 text-brand-500" /> 24/7 support</span>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] space-y-14 px-4 py-12 sm:px-6">
        <section>
          <SectionHeading title="Shop by category" subtitle="Find exactly what you need, faster." action={<Link to="/shop" className="text-sm font-semibold text-brand-600 hover:underline">View all <ArrowRight className="inline h-3.5 w-3.5" /></Link>} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {categories?.slice(0, 7).map((category: Category) => (
              <Link key={category.id} to={`/category/${category.slug}`} className="group rounded-2xl border border-gray-100 bg-white p-4 text-center transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-card dark:border-gray-800 dark:bg-gray-900">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white dark:bg-brand-900/30">{categoryIcons[category.slug] ?? <Globe2 className="h-6 w-6" />}</div>
                <p className="mt-3 truncate text-sm font-semibold">{category.name}</p>
                <p className="text-xs text-gray-400">{category.productCount ?? 0} items</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-ink to-gray-800 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3"><span className="text-2xl">⚡</span><h2 className="text-2xl font-bold">Flash deals</h2>{dealsEnd && <Countdown until={dealsEnd} />}</div>
              <p className="mt-1 text-sm text-gray-300">Limited quantities. Prices return to normal when the timer ends.</p>
            </div>
            <Link to="/flash-deals" className="text-sm font-semibold text-brand-400 hover:underline">See all deals →</Link>
          </div>
          <div className="mt-6"><ProductGrid products={flash.data?.items} loading={flash.isLoading} skeletonCount={4} /></div>
        </section>

        <section>
          <SectionHeading title="Featured products" subtitle="Handpicked for quality and value." action={<Link to="/featured" className="text-sm font-semibold text-brand-600 hover:underline">View all →</Link>} />
          <ProductGrid products={featured.data?.items} loading={featured.isLoading} />
        </section>

        <section className="rounded-3xl border border-brand-100 bg-brand-50 p-6 sm:p-8 dark:border-brand-900 dark:bg-brand-950/30">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Sell on Monkey Market</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Reach shoppers worldwide with your own storefront, analytics and payouts.</p>
            </div>
            <Link to="/register/seller"><Button size="lg">Start selling free <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
        </section>

        <section>
          <SectionHeading title="Best sellers" subtitle="What shoppers are loving right now." action={<Link to="/best-sellers" className="text-sm font-semibold text-brand-600 hover:underline">View all →</Link>} />
          <ProductGrid products={best.data?.items} loading={best.isLoading} />
        </section>

        {recent.data?.length ? (
          <section>
            <SectionHeading title="Recently viewed" subtitle="Pick up where you left off." />
            <div className="flex gap-4 overflow-x-auto pb-2">{recent.data.map((p) => <div key={p.id} className="w-48 shrink-0"><ProductCard product={p} compact /></div>)}</div>
          </section>
        ) : null}

        <section>
          <SectionHeading title="New arrivals" subtitle="Fresh finds from our sellers." action={<Link to="/new-arrivals" className="text-sm font-semibold text-brand-600 hover:underline">View all →</Link>} />
          <ProductGrid products={fresh.data?.items} loading={fresh.isLoading} />
        </section>

        {!flash.isLoading && !flash.data?.items.length && <EmptyState title="Deals are being prepared" description="Check back soon for fresh flash deals." />}
      </div>
    </div>
  );
}
