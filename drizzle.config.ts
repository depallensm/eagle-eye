import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/exposure/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL || 'postgresql://eagle_eye:eagle_eye@localhost:5432/eagle_eye' },
  strict: true,
  verbose: true,
});

