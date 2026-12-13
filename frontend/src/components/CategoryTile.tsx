import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import type { Category } from '@/types';
import { cx } from './ui';

/** Friendly visual shortcuts for the categories that ship with the marketplace. */
export const categoryEmoji: Record<string, string> = {
  electronics: '💻',
  fashion: '👗',
  'home-living': '🏠',
  beauty: '🧴',
  'sports-outdoors': '⚽',
  books: '📚',
  'toys-games': '🧸',
  audio: '🎧',
  groceries: '🛒',
  'beverages-spirits': '🥤',
  'fast-food': '🍔',
  'home-cooking': '🍲',
  essentials: '🧺',
  'home-kitchen': '🍳',
  clothing: '👕',
  'gifts-occasions': '🎁',
  other: '📦',
};

const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=240&h=240&q=70`;

/** Curated imagery shown on small screens for the categories that ship with the marketplace. */
export const categoryImage: Record<string, string> = {
  electronics: photo('photo-1498049794561-7780e7231661'),
  fashion: photo('photo-1445205170230-053b83016050'),
  'home-living': photo('photo-1555041469-a586c61ea9bc'),
  beauty: photo('photo-1596462502278-27bfdc403348'),
  'sports-outdoors': photo('photo-1517836357463-d25dfeac3438'),
  books: photo('photo-1495446815901-a7297e633e8d'),
  'toys-games': photo('photo-1558060370-d644479cb6f7'),
  audio: photo('photo-1505740420928-5e560c06d30e'),
};

export function CategoryCircle({ category, className }: { category: Category; className?: string }) {
  const slug = category.slug.replace(/^cat-/, '');
  const emoji = categoryEmoji[slug];
  const image = category.imageUrl || categoryImage[slug] || null;

  return (
    <span
      className={cx(
        'relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 shadow-sm ring-2 ring-white transition ease-in-out group-hover:-translate-y-1 group-hover:shadow-card group-hover:ring-brand-100 dark:bg-gray-800 dark:ring-gray-800 dark:group-hover:ring-gray-600 md:size-10 md:ring-1 md:ring-brand-100 md:hover:-translate-y-1 md:hover:shadow-card md:hover:ring-brand-200 dark:md:ring-gray-700 dark:md:group-hover:ring-gray-600',
        className,
      )}
    >
      <ShoppingBag className="absolute h-5 w-5 text-brand-400 md:h-4 md:w-4 md:text-brand-500" aria-hidden="true" />
      {image ? (
        <img
          src={image}
          alt={category.name}
          loading="lazy"
          decoding="async"
          onError={(event) => { event.currentTarget.style.display = 'none'; }}
          className="relative h-full w-full object-cover"
        />
      ) : emoji ? (
        <span aria-hidden="true" className="select-none text-lg leading-none drop-shadow-sm md:text-base">{emoji}</span>
      ) : null}
    </span>
  );
}

export function CategoryTile({ category }: { category: Category }) {
  return (
    <Link
      to={`/category/${category.slug}`}
      className="group flex w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-xl px-1 py-1.5 text-center transition hover:bg-brand-50 dark:hover:bg-gray-900 md:w-auto md:px-2"
    >
      <CategoryCircle category={category} />
      <span className="line-clamp-1 text-[11px] font-semibold text-ink dark:text-white md:text-[10px] md:font-medium">{category.name}</span>
      {typeof category.productCount === 'number' && category.productCount > 0 && (
        <span className="text-[9px] text-gray-500 dark:text-gray-400 md:text-[8px]">{category.productCount} items</span>
      )}
    </Link>
  );
}
