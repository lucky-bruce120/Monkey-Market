import { db } from './store.js';
import { buildSeedData } from './seed-data.js';

let initialized = false;

export async function ensureSeeded() {
  if (initialized) return;
  initialized = true;
  // Seed a fresh demo store once. If a persisted store already has an account,
  // respect its contents even when other tables are intentionally empty.
  if (db.kind === 'memory' && (await db.count('User')) === 0) await db.seed(buildSeedData());
}

export async function resetForTests() {
  if (db.kind === 'memory') {
    await db.reset();
    await db.seed(buildSeedData());
  }
}
