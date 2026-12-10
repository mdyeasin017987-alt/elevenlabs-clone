import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error('DIRECT_URL is required to run Drizzle migrations');
}

export default defineConfig({
  dialect: 'postgresql',

  schema: './src/database/drizzle/schema/index.ts',

  out: './drizzle',

  dbCredentials: {
    url: directUrl,
  },

  strict: true,
  verbose: true,
});
