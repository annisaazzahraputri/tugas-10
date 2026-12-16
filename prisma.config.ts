import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // Prisma Migrate memakai direct/unpooled connection Neon.
    url: env('DIRECT_URL'),
  },
});
