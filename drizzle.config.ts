import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) {
  // We don't throw an error here to prevent compile time failures if the env var is missing during build
  console.warn('Warning: DATABASE_URL is not defined in environment variables.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || '',
  },
});
