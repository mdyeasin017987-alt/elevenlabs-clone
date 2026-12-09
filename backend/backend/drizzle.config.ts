import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

<<<<<<< HEAD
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
=======
export default defineConfig({
  dialect: 'postgresql',

  schema: './src/database/drizzle/schema/index.ts',

  out: './drizzle',

  dbCredentials: {
    url: process.env.DIRECT_URL!,
  },

>>>>>>> origin/main
  strict: true,
  verbose: true,
});
