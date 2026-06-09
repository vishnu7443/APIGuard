import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set in environment variables');
}

// Disable prefetch for compatibility with serverless architectures and connection poolers like Neon's PgBouncer
const client = postgres(connectionString, { prepare: false });

export const db = drizzle(client, { schema });
export type DbClient = typeof db;
