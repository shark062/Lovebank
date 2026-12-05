import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from "@shared/schema";

// Driver HTTP do Neon (fetch/HTTPS) em vez do Pool via WebSocket:
// o WebSocket falha atrás de proxies de saída (erro EPROTO no teste local),
// enquanto o HTTP funciona no teste local e no Render. O app só usa
// select/insert/update/delete, sem transações, então o driver HTTP basta.
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const sql = neon(process.env.DATABASE_URL);
export const db = drizzle(sql, { schema });