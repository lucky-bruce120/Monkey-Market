import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { useCategories, useProducts } from '@/hooks/useShop';
import { ProductGrid } from '@/components/ProductCard';
import { ProductFilters, type FilterState } from '@/components/ProductFilters';
import { Badge, EmptyState, ErrorState, PaginationControl, SectionHeading, Skeleton, cx } from '@/components/ui';

const sortOptions = [
  ['relevance', 'Recommended'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'],
  ['newest', 'Newest'], ['rating', 'Top rated'], ['best-selling', 'Best selling'], ['discount', 'Biggest discount'],
];

type CatalogProps = { title: string; subtitle?: string; fixed?: Record<string, string>; breadcrumb?: string };

export function CatalogPage({ title, subtitle, fixed = {}, breadcrumb }: CatalogProps) {
  const [params, setParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const { data: categories } = useCategories();
  const { slug } = useParams();
  const filters: FilterState = Object.fromEntries(params.entries()) as FilterState;
  const merged = { ...filters, ...fixed, ...(slug && fixed.__useParam ? { category: slug } : {}) };
  delete merged.__useParam;
  const query = useProducts(merged as Record<string, string | number | undefined>);

  const update = (next: FilterState) => setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)) as Record<string, string>);
  const setSort = (sort: string) => update({ ...filters, sort, page: undefined });

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <nav className="mb-5 flex items-center gap-1 text-xs text-gray-400">
        <Link to="/" className="hover:text-brand-600">Home</Link><ChevronRight className="h-3 w-3" />
        {breadcrumb && <><span>{breadcrumb}</span><ChevronRight className="h-3 w-3" /></>}
        <span className="font-medium text-ink dark:text-white">{title}</span>
      </nav>
      <SectionHeading title={title} subtitle={subtitle ?? `${query.data?.meta?.total ?? 0} products available`} />
      <div className="flex flex-col gap-6 lg:flex-row">
        <ProductFilters filters={filters} onChange={update} open={filterOpen} setOpen={setFilterOpen} />
        <div className="min-w-0 flex-1">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <SlidersHorizontal className="h-4 w-4" />
              {Object.entries(filters).filter(([, v]) => v && v !== 'relevance').map(([key, value]) => (
                <Badge key={key} tone="gray">{key}: {value}</Badge>
              ))}
              {!Object.keys(filters).length && <span>Showing all products</span>}
            </div>
            <div className="flex items-center gap-2">
              <select value={filters.sort ?? 'relevance'} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white" aria-label="Sort products">
                {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <div className="hidden items-center rounded-lg border border-gray-200 p-1 sm:flex dark:border-gray-700">
                <button onClick={() => setView('grid')} aria-label="Grid view" className={cx('rounded p-1.5', view === 'grid' && 'bg-brand-50 text-brand-600 dark:bg-brand-900/40')}><LayoutGrid className="h-4 w-4" /></button>
                <button onClick={() => setView('list')} aria-label="List view" className={cx('rounded p-1.5', view === 'list' && 'bg-brand-50 text-brand-600 dark:bg-brand-900/40')}><List className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
          {query.isError ? <ErrorState message="Products could not be loaded. Please try again." retry={() => query.refetch()} /> : null}
          {query.isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[3/4] w-full" />)}</div>
          ) : query.data?.items.length ? (
            <div className={cx(view === 'list' ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : '')}>
              <ProductGrid products={query.data.items} />
              {view === 'list' && <div />}
            </div>
          ) : <EmptyState title="No products found" description="Try removing some filters or searching for something else." action={<Link to="/shop" className="text-brand-600 underline">Browse all products</Link>} />}
          <PaginationControl meta={query.data?.meta} onPage={(page) => update({ ...filters, page: String(page) })} />
        </div>
      </div>
      {!fixed.category && categories?.length ? (
        <div className="mt-12">
          <SectionHeading title="Popular categories" />
          <div className="flex flex-wrap gap-2">{categories.map((c) => <Link key={c.id} to={`/category/${c.slug}`} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-900">{c.name}</Link>)}</div>
        </div>
      ) : null}
    </div>
  );
}

export const Shop = () => <CatalogPage title="Shop all products" subtitle="Discover great value from verified sellers worldwide." breadcrumb="Shop" />;
export const CategoryPage = () => <CatalogPage title="Category" subtitle="Browse products in this category." fixed={{ __useParam: 'true' }} breadcrumb="Categories" />;
export const SearchPage = () => {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  return <CatalogPage title={`Results for “${q}”`} subtitle="Search across products, brands and categories." breadcrumb="Search" />;
};
export const FlashDeals = () => <CatalogPage title="⚡ Flash deals" subtitle="Limited-time prices. When the clock runs out, the deal is gone." fixed={{ flash: 'true' }} breadcrumb="Deals" />;
export const BestSellers = () => <CatalogPage title="Best sellers" subtitle="The products shoppers keep coming back for." fixed={{ sort: 'best-selling' }} breadcrumb="Collections" />;
export const NewArrivals = () => <CatalogPage title="New arrivals" subtitle="The latest finds from our sellers." fixed={{ sort: 'newest' }} breadcrumb="Collections" />;
export const Featured = () => <CatalogPage title="Featured products" subtitle="Handpicked by the Monkey Market team." fixed={{ featured: 'true' }} breadcrumb="Collections" />;
