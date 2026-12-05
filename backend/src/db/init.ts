import { db } from './store.js';
import { buildSeedData } from './seed-data.js';

let initialized = false;

export async function ensureSeeded() {
  if (initialized) return;
  initialized = true;
  // Seed a fresh demo store once. If a persisted store already has an account,
  // respect its contents even when other tables are intentionally empty.
  if (db.kind === 'memory' && (await db.count('User')) === 0) await db.seed(buildSeedData());

  // Production databases are often provisioned without catalog data. Keep the
  // seller product category selector usable by adding defaults only when the
  // category table is completely empty; existing admin-managed categories are
  // left untouched.
  if (db.kind === 'prisma' && (await db.count('Category')) === 0) {
    const defaults = [
      ['Electronics', 'electronics', 'Gadgets, audio, and smart devices'],
      ['Fashion', 'fashion', 'Clothing, bags, and accessories'],
      ['Home & Living', 'home-living', 'Furniture, decor, and kitchen essentials'],
      ['Beauty', 'beauty', 'Skincare, haircare, and fragrances'],
      ['Sports & Outdoors', 'sports-outdoors', 'Fitness and outdoor equipment'],
      ['Books', 'books', 'Printed and digital books'],
      ['Toys & Games', 'toys-games', 'Toys, games, and puzzles'],
    ];
    for (const [position, [name, slug, description]] of defaults.entries()) {
      await db.create('Category', { id: `default-category-${slug}`, name, slug, description, isActive: true, position: position + 1 });
    }
  }
}

export async function resetForTests() {
  if (db.kind === 'memory') {
    await db.reset();
    await db.seed(buildSeedData());
  }
}
