import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { formsTable } from "./form";

export const formFieldTypeEnum = pgEnum("form_field_type", [
  "short_text",
  "long_text",
  "email",
  "number",
  "single_select",
  "multi_select",
]);

export type FormFieldSettings = {
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  options?: Array<{
    id: string;
    label: string;
    value: string;
  }>;
};

export const formFieldsTable = pgTable(
  "form_fields",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => formsTable.id, {
        onDelete: "cascade",
      }),

    type: formFieldTypeEnum("type").notNull(),
    label: varchar("label", { length: 200 }).notNull(),

    helpText: text("help_text"),
    required: boolean("required").notNull().default(false),

    position: integer("position").notNull().default(0),

    settings: jsonb("settings").$type<FormFieldSettings>().notNull().default({}),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("form_fields_form_id_idx").on(table.formId),
    index("form_fields_form_position_idx").on(table.formId, table.position),
  ],
);

export type SelectFormField = typeof formFieldsTable.$inferSelect;
export type InsertFormField = typeof formFieldsTable.$inferInsert;
