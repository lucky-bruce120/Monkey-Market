import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { RELATIONS } from './relations.js';

export type QueryOptions = {
  where?: Record<string, unknown>;
  include?: Record<string, unknown>;
  select?: Record<string, unknown>;
  orderBy?: Record<string, unknown> | Record<string, unknown>[];
  skip?: number;
  take?: number;
  distinct?: string;
};

export interface DataStore {
  readonly kind: 'prisma' | 'memory';
  findMany(model: string, options?: QueryOptions): Promise<any[]>;
  findFirst(model: string, options?: QueryOptions): Promise<any | null>;
  findUnique(model: string, options: QueryOptions): Promise<any | null>;
  count(model: string, where?: Record<string, unknown>): Promise<number>;
  create(model: string, data: Record<string, unknown>): Promise<any>;
  update(model: string, where: Record<string, unknown>, data: Record<string, unknown>): Promise<any>;
  updateMany(model: string, where: Record<string, unknown>, data: Record<string, unknown>): Promise<number>;
  delete(model: string, where: Record<string, unknown>): Promise<any>;
  deleteMany(model: string, where?: Record<string, unknown>): Promise<number>;
  aggregate(model: string, options: Record<string, unknown>): Promise<any>;
  groupBy(model: string, options: Record<string, unknown>): Promise<any[]>;
  seed(data: Record<string, any[]>): Promise<void>;
  reset(): Promise<void>;
  flush(): Promise<void>;
}

/** Production data access. Prisma delegates are accessed dynamically so every
 * generated model is available without maintaining a manual repository list. */
export class PrismaStore implements DataStore {
  readonly kind = 'prisma' as const;
  private client = new PrismaClient({ log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'] });

  private delegate(model: string): any {
    const d = (this.client as any)[model];
    if (!d) throw new Error(`Unknown Prisma model: ${model}`);
    return d;
  }

  findMany(model: string, options: QueryOptions = {}) {
    return this.delegate(model).findMany(options);
  }
  findFirst(model: string, options: QueryOptions = {}) {
    return this.delegate(model).findFirst(options);
  }
  findUnique(model: string, options: QueryOptions) {
    return this.delegate(model).findFirst(options);
  }
  count(model: string, where: Record<string, unknown> = {}) {
    return this.delegate(model).count({ where });
  }
  create(model: string, data: Record<string, unknown>) {
    return this.delegate(model).create({ data });
  }
  update(model: string, where: Record<string, unknown>, data: Record<string, unknown>) {
    return this.delegate(model).update({ where, data });
  }
  updateMany(model: string, where: Record<string, unknown>, data: Record<string, unknown>) {
    return this.delegate(model).updateMany({ where, data }).then((r: any) => r.count);
  }
  delete(model: string, where: Record<string, unknown>) {
    return this.delegate(model).delete({ where });
  }
  deleteMany(model: string, where: Record<string, unknown> = {}) {
    return this.delegate(model).deleteMany({ where }).then((r: any) => r.count);
  }
  aggregate(model: string, options: Record<string, unknown>) {
    return this.delegate(model).aggregate(options);
  }
  groupBy(model: string, options: Record<string, unknown>) {
    return this.delegate(model).groupBy(options);
  }
  async seed(_data: Record<string, any[]>) {
    /* prisma/seed.ts owns production seeding */
  }
  async reset() {
    /* never call in production */
  }
  async flush() {
    await this.client.$disconnect();
  }
}

const PERSIST_FILE = path.resolve(process.cwd(), '.data', 'memory-db.json');

/** A dependency-free dev/test store that implements the subset of Prisma's
 * query API used by the services. It keeps the app runnable without a database
 * while the production path always uses PostgreSQL through Prisma. */
export class MemoryStore implements DataStore {
  readonly kind = 'memory' as const;
  private rows: Record<string, any[]> = {};

  constructor(persist = false) {
    if (persist && fs.existsSync(PERSIST_FILE)) {
      try {
        this.rows = JSON.parse(fs.readFileSync(PERSIST_FILE, 'utf8'));
      } catch {
        this.rows = {};
      }
    }
  }

  private list(model: string): any[] {
    if (!this.rows[model]) this.rows[model] = [];
    return this.rows[model];
  }

  private matches(row: any, where: any, model: string): boolean {
    if (!where || typeof where !== 'object') return true;
    if (Array.isArray(where.AND)) return where.AND.every((w: any) => this.matches(row, w, model));
    if (Array.isArray(where.OR)) return where.OR.length === 0 || where.OR.some((w: any) => this.matches(row, w, model));
    if (where.NOT) return !this.matches(row, where.NOT, model);

    for (const [key, expected] of Object.entries(where)) {
      if (['AND', 'OR', 'NOT'].includes(key)) continue;
      const rel = RELATIONS[model]?.[key];
      if (rel) {
        const [target, fk, localKey, many] = rel;
        const rows = many
          ? this.list(target).filter((r) => String(r[fk]) === String(row[localKey]))
          : this.list(target).filter((r) => String(r[fk]) === String(row[localKey])).slice(0, 1);
        if (many && (expected as any)?.some) {
          if (!rows.some((r) => this.matches(r, (expected as any).some, target))) return false;
          continue;
        }
        if (many && (expected as any)?.none) {
          if (rows.some((r) => this.matches(r, (expected as any).none, target))) return false;
          continue;
        }
        if (expected === null && rows.length === 0) continue;
        if (expected === null) return false;
        if (!rows.some((r) => this.matches(r, expected, target))) return false;
        continue;
      }
      const actual = row?.[key];
      if (expected === null || expected === undefined) {
        if (actual != null) return false;
        continue;
      }
      if (expected && typeof expected === 'object' && !Array.isArray(expected) && !(expected instanceof Date)) {
        const ops = expected as Record<string, unknown>;
        for (const [op, value] of Object.entries(ops)) {
          switch (op) {
            case 'equals':
              if (String(actual) !== String(value)) return false;
              break;
            case 'in':
              if (!Array.isArray(value) || !value.some((v) => String(v) === String(actual))) return false;
              break;
            case 'notIn':
              if (Array.isArray(value) && value.some((v) => String(v) === String(actual))) return false;
              break;
            case 'contains':
              if (!String(actual ?? '').toLowerCase().includes(String(value).toLowerCase())) return false;
              break;
            case 'startsWith':
              if (!String(actual ?? '').toLowerCase().startsWith(String(value).toLowerCase())) return false;
              break;
            case 'gte':
              if (!(new Date(actual).getTime() >= new Date(value as string).getTime()) && !(Number(actual) >= Number(value))) return false;
              break;
            case 'lte':
              if (!(new Date(actual).getTime() <= new Date(value as string).getTime()) && !(Number(actual) <= Number(value))) return false;
              break;
            case 'gt':
              if (!(Number(actual) > Number(value)) && !(new Date(actual).getTime() > new Date(value as string).getTime())) return false;
              break;
            case 'lt':
              if (!(Number(actual) < Number(value)) && !(new Date(actual).getTime() < new Date(value as string).getTime())) return false;
              break;
            case 'not':
              if (String(actual) === String(value)) return false;
              break;
            case 'mode':
              break;
            default:
              if (String(actual) !== String(value)) return false;
          }
        }
        continue;
      }
      if (Array.isArray(expected)) {
        if (!expected.some((v) => String(v) === String(actual))) return false;
        continue;
      }
      if (String(actual) !== String(expected)) return false;
    }
    return true;
  }

  private sort(rows: any[], orderBy?: QueryOptions['orderBy']): any[] {
    if (!orderBy) return rows;
    const criteria = Array.isArray(orderBy) ? orderBy : [orderBy];
    return [...rows].sort((a, b) => {
      for (const criterion of criteria) {
        for (const [key, dir] of Object.entries(criterion)) {
          const av = a?.[key];
          const bv = b?.[key];
          if (av === bv) continue;
          const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av ?? '').localeCompare(String(bv ?? ''));
          return String(dir).toLowerCase() === 'desc' ? -cmp : cmp;
        }
      }
      return 0;
    });
  }

  private hydrate(row: any, model: string, include?: Record<string, unknown>, depth = 0): any {
    if (!row || depth > 4) return row;
    const result: any = { ...row };
    if (include) {
      for (const [key, opts] of Object.entries(include)) {
        const rel = RELATIONS[model]?.[key];
        if (!rel || !opts) continue;
        const [target, fk, localKey, many] = rel;
        let related = this.list(target).filter((r) => String(r[fk]) === String(row[localKey]));
        if (typeof opts === 'object' && !Array.isArray(opts)) {
          const o = opts as QueryOptions;
          if (o.where) related = related.filter((r) => this.matches(r, o.where, target));
          related = this.sort(related, o.orderBy);
          if (o.skip) related = related.slice(o.skip);
          if (o.take) related = related.slice(0, o.take);
        }
        result[key] = many
          ? related.map((r) => this.hydrate(r, target, typeof opts === 'object' ? (opts as QueryOptions).include : undefined, depth + 1))
          : related.length
            ? this.hydrate(related[0], target, typeof opts === 'object' ? (opts as QueryOptions).include : undefined, depth + 1)
            : null;
      }
    }
    if (include && Object.keys(include).length) {
      // Prisma returns only selected scalars plus includes when select is used.
    }
    return result;
  }

  private applySelect(row: any, select?: Record<string, unknown>): any {
    if (!select) return row;
    const out: any = {};
    for (const [key, enabled] of Object.entries(select)) {
      if (!enabled) continue;
      if (key in row) out[key] = row[key];
      else if (typeof enabled === 'object' && row[key] !== undefined) out[key] = row[key];
    }
    return out;
  }

  async findMany(model: string, options: QueryOptions = {}): Promise<any[]> {
    let rows = this.list(model).filter((r) => this.matches(r, options.where, model));
    rows = this.sort(rows, options.orderBy);
    if (options.distinct) {
      const seen = new Set<string>();
      rows = rows.filter((r) => (seen.has(String(r[options.distinct!])) ? false : (seen.add(String(r[options.distinct!])), true)));
    }
    if (options.skip) rows = rows.slice(options.skip);
    if (options.take !== undefined) rows = rows.slice(0, options.take);
    return rows.map((r) => this.applySelect(this.hydrate(r, model, options.include), options.select));
  }
  async findFirst(model: string, options: QueryOptions = {}) {
    const [row] = await this.findMany(model, { ...options, take: 1 });
    return row ?? null;
  }
  async findUnique(model: string, options: QueryOptions) {
    return this.findFirst(model, options);
  }
  async count(model: string, where: Record<string, unknown> = {}) {
    return this.list(model).filter((r) => this.matches(r, where, model)).length;
  }
  async create(model: string, data: Record<string, unknown>) {
    const now = new Date().toISOString();
    const row: any = {
      id: data.id ?? `${model.toLowerCase()}_${randomUUID().replace(/-/g, '').slice(0, 16)}`,
      createdAt: data.createdAt ?? now,
      updatedAt: data.updatedAt ?? now,
      ...data,
    };
    // Prisma defaults for boolean/number fields that services omit.
    if (row.isActive === undefined && model === 'Category') row.isActive = true;
    this.list(model).push(row);
    await this.flush();
    return this.hydrate(row, model);
  }
  async update(model: string, where: Record<string, unknown>, data: Record<string, unknown>) {
    const row = this.list(model).find((r) => this.matches(r, where, model));
    if (!row) throw new Error(`${model} not found`);
    Object.assign(row, data, { updatedAt: new Date().toISOString() });
    await this.flush();
    return this.hydrate(row, model);
  }
  async updateMany(model: string, where: Record<string, unknown>, data: Record<string, unknown>) {
    const rows = this.list(model).filter((r) => this.matches(r, where, model));
    rows.forEach((r) => Object.assign(r, data, { updatedAt: new Date().toISOString() }));
    await this.flush();
    return rows.length;
  }
  async delete(model: string, where: Record<string, unknown>) {
    const rows = this.list(model);
    const index = rows.findIndex((r) => this.matches(r, where, model));
    if (index === -1) throw new Error(`${model} not found`);
    const [row] = rows.splice(index, 1);
    await this.flush();
    return row;
  }
  async deleteMany(model: string, where: Record<string, unknown> = {}) {
    const before = this.list(model).length;
    this.rows[model] = this.list(model).filter((r) => !this.matches(r, where, model));
    await this.flush();
    return before - this.list(model).length;
  }
  async aggregate(model: string, options: Record<string, any>) {
    const rows = this.list(model).filter((r) => this.matches(r, options.where, model));
    const out: any = { _count: rows.length };
    for (const [field, spec] of Object.entries(options._sum ?? {})) {
      out[field] = rows.reduce((sum, r) => sum + Number(r[field as string] ?? 0) * (spec === true ? 1 : 0), 0);
    }
    for (const [field] of Object.entries(options._avg ?? {})) {
      out[field] = rows.length ? rows.reduce((sum, r) => sum + Number(r[field as string] ?? 0), 0) / rows.length : 0;
    }
    return out;
  }
  async groupBy(model: string, options: Record<string, any>) {
    const rows = this.list(model).filter((r) => this.matches(r, options.where, model));
    const groups = new Map<string, any[]>();
    for (const row of rows) {
      const key = (options.by as string[]).map((f) => String(row[f])).join('|');
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return Array.from(groups.entries()).map(([key, group]) => {
      const entry: any = {};
      (options.by as string[]).forEach((f, i) => (entry[f] = key.split('|')[i]));
      for (const field of Object.keys(options._sum ?? {})) {
        entry[field] = group.reduce((sum, r) => sum + Number(r[field] ?? 0), 0);
      }
      entry._count = group.length;
      return entry;
    });
  }
  async seed(data: Record<string, any[]>) {
    for (const [model, rows] of Object.entries(data)) {
      if (this.list(model).length === 0) this.rows[model] = rows.map((r) => ({ ...r }));
    }
    await this.flush();
  }
  async reset() {
    this.rows = {};
    await this.flush();
  }
  async flush() {
    if (env.nodeEnv === 'test') return;
    try {
      fs.mkdirSync(path.dirname(PERSIST_FILE), { recursive: true });
      fs.writeFileSync(PERSIST_FILE, JSON.stringify(this.rows));
    } catch {
      // persistence is best-effort in development
    }
  }
}

export const db: DataStore = env.useMemoryStore ? new MemoryStore(env.nodeEnv !== 'test') : new PrismaStore();
