import { createApp } from './app.js';
import { env, isProduction, assertProductionSecrets } from './config/env.js';
import { db } from './db/store.js';
import { ensureSeeded } from './db/init.js';

async function main() {
  if (isProduction) {
    const missing = assertProductionSecrets();
    if (missing.length) {
      console.error(`Refusing to start in production. Missing or insecure configuration: ${missing.join(', ')}`);
      process.exit(1);
    }
  }
  await ensureSeeded();
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`🐒 Monkey Market API ready on http://localhost:${env.port}`);
    console.log(`   Data store: ${db.kind === 'memory' ? 'in-memory development fixtures (NOT for production)' : 'PostgreSQL/Prisma'}`);
    console.log(`   API docs:   http://localhost:${env.port}/api-docs`);
  });
  const shutdown = async () => {
    server.close(async () => {
      await db.flush();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('Failed to start API:', error);
  process.exit(1);
});
