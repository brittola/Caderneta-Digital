import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const cadernetas = sqliteTable("cadernetas", {
  owner: text("owner").primaryKey(),
  payload: text("payload").notNull(),
  revision: integer("revision").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});
export const auditoria = sqliteTable("auditoria", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull(),
  category: text("category").notNull(),
  details: text("details").notNull(),
  createdAt: text("created_at").notNull(),
});

export const schoolEntries=sqliteTable("school_entries",{
 key:text("key").primaryKey(),
 kind:text("kind").notNull(),
 body:text("body").notNull(),
 version:text("version").notNull()
});
export const schoolHistory=sqliteTable("school_history",{
 id:text("id").primaryKey(),
 actor:text("actor").notNull(),
 course:text("course").notNull(),
 detail:text("detail").notNull(),
 created:text("created").notNull()
});
