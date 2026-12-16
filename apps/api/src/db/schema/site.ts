// Uploaded project files and the project's generated website (Daytona sandbox + source files).
import {
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { projectFileKindEnum, projectSiteStatusEnum } from "./enums";
import { projects } from "./project";

// Raw file bytes (images and documents are small: 10 MB cap)
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

export const projectFiles = pgTable(
  "project_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    kind: projectFileKindEnum("kind").notNull(),
    text: text("text"),
    data: bytea("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("project_files_project_id_idx").on(table.projectId)],
);

export const projectSites = pgTable("project_sites", {
  projectId: uuid("project_id")
    .primaryKey()
    .references(() => projects.id, { onDelete: "cascade" }),
  sandboxId: text("sandbox_id"),
  status: projectSiteStatusEnum("status").notNull().default("building"),
  // path -> source of every file the model wrote
  files: jsonb("files").$type<Record<string, string>>().notNull().default({}),
  error: text("error"),
  builtAt: timestamp("built_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
