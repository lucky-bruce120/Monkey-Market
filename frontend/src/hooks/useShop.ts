import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Cart, Category, Notification, PaginationMeta, Product, Review, Store, StoreSummary, WishlistItem } from '@/types';

export type ProductFilters = Record<string, string | number | undefined>;

export function useProducts(filters: ProductFilters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== '') params.set(key, String(value)); });
  return useQuery({
    queryKey: ['products', params.toString()],
    queryFn: async () => {
      const response = await api.get<Product[]>('/catalog/products?' + params.toString());
      return { items: response.data, meta: response.meta as PaginationMeta };
    },
    refetchInterval: 20000,
  });
}

/** Products ranked by units sold today, refreshed automatically. */
export function useSellingFast(limit = 6) {
  return useQuery({
    queryKey: ['selling-fast', limit],
    queryFn: async () => (await api.get<Product[]>(`/catalog/collections/selling-fast?limit=${limit}`)).data,
    refetchInterval: 20000,
  });
}

/** Best-selling and most-favorited storefronts. */
export function useTopStores(limit = 8) {
  return useQuery({
    queryKey: ['top-stores', limit],
    queryFn: async () => (await api.get<StoreSummary[]>(`/catalog/stores?limit=${limit}`)).data,
    refetchInterval: 60000,
  });
}

export function useProduct(idOrSlug: string | undefined) {
  return useQuery({
    queryKey: ['product', idOrSlug],
    enabled: Boolean(idOrSlug),
    queryFn: async () => (await api.get<{ product: Product; reviews: Review[]; related: Product[] }>(`/catalog/products/${idOrSlug}`)).data,
  });
}

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get<Category[]>('/catalog/categories')).data, staleTime: 0, refetchOnMount: 'always', retry: 1 });
}

export function useCart() {
  return useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get<Cart>('/cart')).data });
}

export function useWishlist(enabled = true) {
  return useQuery({ queryKey: ['wishlist'], enabled, queryFn: async () => (await api.get<WishlistItem[]>('/user/wishlist')).data });
}

export function useNotifications(enabled = true) {
  return useQuery({ queryKey: ['notifications'], enabled, queryFn: async () => (await api.get<Notification[]>('/user/notifications?limit=10')).data, refetchInterval: enabled ? 15000 : false });
}

export function useStorefront(slug: string | undefined, filters: ProductFilters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, String(value)); });
  return useQuery({
    queryKey: ['storefront', slug, params.toString()],
    enabled: Boolean(slug),
    queryFn: async () => {
      const response = await api.get<{ products: Product[]; store: Store; reviews: Review[] }>(`/catalog/stores/${slug}?${params}`);
      return { ...response.data, meta: response.meta as PaginationMeta };
    },
    refetchInterval: 20000,
  });
}

export function useCmsPage(slug: string) {
  return useQuery({ queryKey: ['cms', slug], queryFn: async () => (await api.get(`/pages/${slug}`)).data });
}
