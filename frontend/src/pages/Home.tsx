import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Globe2, Headphones, Sparkles, Truck } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useCategories, useProducts } from '@/hooks/useShop';
import { ProductCard, ProductGrid } from '@/components/ProductCard';
import { Countdown } from '@/components/Countdown';
import { Button, EmptyState, SectionHeading } from '@/components/ui';
import type { Category, Product } from '@/types';

const categoryIcons: Record<string, React.ReactNode> = {
  electronics: <Sparkles className="h-6 w-6" />, fashion: <BadgeCheck className="h-6 w-6" />,
  'home-living': <Globe2 className="h-6 w-6" />, beauty: <Sparkles className="h-6 w-6" />,
  'sports-outdoors': <Truck className="h-6 w-6" />, books: <BadgeCheck className="h-6 w-6" />,
  'toys-games': <Sparkles className="h-6 w-6" />, audio: <Headphones className="h-6 w-6" />,
};

export default function Home() {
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
      <section className="border-b border-gray-100 bg-gradient-to-b from-orange-50 to-white dark:border-gray-800 dark:from-gray-900 dark:to-gray-950">
        <div className="mx-auto max-w-[1400px] px-4 py-7 sm:px-6 sm:py-9">
          <SectionHeading title="Discover products" action={<Link to="/shop" className="text-sm font-semibold text-brand-600 hover:underline">Browse all <ArrowRight className="inline h-3.5 w-3.5" /></Link>} />
          <ProductGrid products={best.data?.items} loading={best.isLoading} skeletonCount={4} />
        </div>
      </section>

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
