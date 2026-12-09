import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const directUrl = process.env.DIRECT_URL || "postgresql://neondb_owner:npg_XTu5I1zWCtsb@ep-lively-cloud-biebv5fx.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

if (!directUrl) {
  throw new Error('DIRECT_URL is required to run Drizzle migrations');
}

export default defineConfig({
  dialect: 'postgresql',

  schema: './src/database/drizzle/schema/index.ts',

  out: './drizzle',

  dbCredentials: {
    url: process.env.DIRECT_URL! || "postgresql://neondb_owner:npg_XTu5I1zWCtsb@ep-lively-cloud-biebv5fx.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require" ,
  },

  strict: true,
  verbose: true,
});
