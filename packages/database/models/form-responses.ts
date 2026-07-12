import { index, jsonb, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { formFieldsTable } from "./form-fields";
import { formsTable } from "./form";

export type FormAnswerValue = string | number | string[] | null;

export const formResponsesTable = pgTable(
  "form_responses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => formsTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("form_responses_form_id_idx").on(table.formId)],
);

export const formResponseAnswersTable = pgTable(
  "form_response_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    responseId: uuid("response_id")
      .notNull()
      .references(() => formResponsesTable.id, {
        onDelete: "cascade",
      }),
    fieldId: uuid("field_id")
      .notNull()
      .references(() => formFieldsTable.id, {
        onDelete: "cascade",
      }),
    value: jsonb("value").$type<FormAnswerValue>().notNull(),
  },
  (table) => [
    index("form_response_answers_response_id_idx").on(table.responseId),
    index("form_response_answers_field_id_idx").on(table.fieldId),
    uniqueIndex("form_response_answers_response_field_unique").on(table.responseId, table.fieldId),
  ],
);
