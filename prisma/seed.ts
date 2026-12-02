import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { buildSeedData } from '../backend/src/db/seed-data.js';

const prisma = new PrismaClient();

/** Development/demo seed. Safe to run repeatedly: it replaces all rows in order. */
async function main() {
  const data = buildSeedData();
  const models = Object.keys(data);

  for (const model of [...models].reverse()) {
    const delegate = (prisma as any)[model];
    if (!delegate) throw new Error(`Unknown Prisma model in seed: ${model}`);
    await delegate.deleteMany();
  }

  for (const model of models) {
    const rows = data[model];
    if (!rows.length) continue;
    await (prisma as any)[model].createMany({ data: rows });
    console.log(`  seeded ${rows.length} ${model} rows`);
  }

  console.log('\nDemo accounts (password: Passw0rd!):');
  console.log('  admin@monkeymarket.test · seller@monkeymarket.test · store@monkeymarket.test · customer@monkeymarket.test');
}

main()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
