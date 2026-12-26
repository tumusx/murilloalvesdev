import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const posts = sqliteTable("posts", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  date: text("date").notNull(),
  tags: text("tags").notNull().default("[]"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  coverAccent: text("cover_accent").notNull().default("emerald"),
  coverImage: text("cover_image"),
  source: text("source"),
  originalUrl: text("original_url"),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const projects = sqliteTable("projects", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull().default(""),
  date: text("date").notNull(),
  status: text("status").notNull().default("Em produção"),
  stack: text("stack").notNull().default("[]"),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  repoUrl: text("repo_url"),
  demoUrl: text("demo_url"),
  accent: text("accent").notNull().default("emerald"),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const drafts = sqliteTable("drafts", {
  id: text("id").primaryKey(),
  type: text("type").notNull().default("post"),
  editingSlug: text("editing_slug"),
  title: text("title").notNull().default(""),
  subtitle: text("subtitle").notNull().default(""),
  tags: text("tags").notNull().default("[]"),
  accent: text("accent").notNull().default("emerald"),
  coverImage: text("cover_image"),
  source: text("source"),
  originalUrl: text("original_url"),
  status: text("status").notNull().default("Em produção"),
  repoUrl: text("repo_url").notNull().default(""),
  demoUrl: text("demo_url").notNull().default(""),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  content: text("content").notNull().default(""),
  updatedAt: text("updated_at").notNull(),
});

export const siteProfile = sqliteTable("site_profile", {
  id: text("id").primaryKey(),
  dataJson: text("data_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  dataBase64: text("data_base64").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: text("created_at").notNull(),
});
