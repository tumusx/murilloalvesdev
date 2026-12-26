import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";

const globalForDb = globalThis as unknown as {
  __tursoClient?: Client;
  __tursoDb?: LibSQLDatabase<typeof schema>;
  __tursoInitialized?: Promise<void>;
};

function getClient(): Client {
  if (!globalForDb.__tursoClient) {
    const url = process.env.TURSO_DATABASE_URL || "file:local.db";
    const authToken = process.env.TURSO_AUTH_TOKEN || undefined;
    globalForDb.__tursoClient = createClient({ url, authToken });
  }
  return globalForDb.__tursoClient;
}

export function getDb(): LibSQLDatabase<typeof schema> {
  if (!globalForDb.__tursoDb) {
    globalForDb.__tursoDb = drizzle(getClient(), { schema });
  }
  return globalForDb.__tursoDb;
}

export async function ensureDbReady(): Promise<LibSQLDatabase<typeof schema>> {
  const client = getClient();
  if (!globalForDb.__tursoInitialized) {
    globalForDb.__tursoInitialized = (async () => {
      await client.execute(`
        CREATE TABLE IF NOT EXISTS posts (
          slug TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          subtitle TEXT NOT NULL DEFAULT '',
          date TEXT NOT NULL,
          tags TEXT NOT NULL DEFAULT '[]',
          featured INTEGER NOT NULL DEFAULT 0,
          cover_accent TEXT NOT NULL DEFAULT 'emerald',
          cover_image TEXT,
          source TEXT,
          original_url TEXT,
          content TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS projects (
          slug TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          tagline TEXT NOT NULL DEFAULT '',
          date TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Em produção',
          stack TEXT NOT NULL DEFAULT '[]',
          featured INTEGER NOT NULL DEFAULT 0,
          repo_url TEXT,
          demo_url TEXT,
          accent TEXT NOT NULL DEFAULT 'emerald',
          content TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS drafts (
          id TEXT PRIMARY KEY NOT NULL,
          type TEXT NOT NULL DEFAULT 'post',
          editing_slug TEXT,
          title TEXT NOT NULL DEFAULT '',
          subtitle TEXT NOT NULL DEFAULT '',
          tags TEXT NOT NULL DEFAULT '[]',
          accent TEXT NOT NULL DEFAULT 'emerald',
          cover_image TEXT,
          source TEXT,
          original_url TEXT,
          status TEXT NOT NULL DEFAULT 'Em produção',
          repo_url TEXT NOT NULL DEFAULT '',
          demo_url TEXT NOT NULL DEFAULT '',
          featured INTEGER NOT NULL DEFAULT 0,
          content TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL
        );
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS site_profile (
          id TEXT PRIMARY KEY NOT NULL,
          data_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      await client.execute(`
        CREATE TABLE IF NOT EXISTS media (
          id TEXT PRIMARY KEY NOT NULL,
          filename TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          data_base64 TEXT NOT NULL,
          size_bytes INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );
      `);
    })().catch((err) => {
      globalForDb.__tursoInitialized = undefined;
      throw err;
    });
  }
  await globalForDb.__tursoInitialized;
  return getDb();
}
