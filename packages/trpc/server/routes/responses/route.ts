import { and, db, eq } from "@repo/database";
import {
  formFieldsTable,
  formResponseAnswersTable,
  formResponsesTable,
  formsTable,
} from "@repo/database/schema";
import type { SelectFormField } from "@repo/database/schema";
import { TRPCError } from "@trpc/server";
import { z } from "../../schema";
import { protectedProcedure, publicProcedure, router } from "../../trpc";

const answerValueSchema = z.union([z.string(), z.number(), z.array(z.string())]).nullable();

function isEmptyAnswer(value: z.infer<typeof answerValueSchema>) {
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

function invalidAnswer(field: SelectFormField, message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label}: ${message}` });
}

function validateAnswer(field: SelectFormField, value: z.infer<typeof answerValueSchema>) {
  if (isEmptyAnswer(value)) {
    if (field.required) invalidAnswer(field, "an answer is required");
    return;
  }

  if (field.type === "number") {
    if (typeof value !== "number") invalidAnswer(field, "must be a number");
    if (field.settings.min !== undefined && value < field.settings.min) {
      invalidAnswer(field, `must be at least ${field.settings.min}`);
    }
    if (field.settings.max !== undefined && value > field.settings.max) {
      invalidAnswer(field, `must be at most ${field.settings.max}`);
    }
    return;
  }

  if (field.type === "multi_select") {
    if (!Array.isArray(value)) invalidAnswer(field, "must be a list of options");
    const allowed = new Set(field.settings.options?.map((option) => option.value) ?? []);
    if (new Set(value).size !== value.length || value.some((item) => !allowed.has(item))) {
      invalidAnswer(field, "contains an invalid option");
    }
    return;
  }

  if (typeof value !== "string") invalidAnswer(field, "must be text");

  if (field.type === "single_select") {
    const allowed = new Set(field.settings.options?.map((option) => option.value) ?? []);
    if (!allowed.has(value)) invalidAnswer(field, "contains an invalid option");
    return;
  }

  if (field.type === "email" && !z.email().safeParse(value).success) {
    invalidAnswer(field, "must be a valid email address");
  }
  if (field.settings.minLength !== undefined && value.length < field.settings.minLength) {
    invalidAnswer(field, `must contain at least ${field.settings.minLength} characters`);
  }
  if (field.settings.maxLength !== undefined && value.length > field.settings.maxLength) {
    invalidAnswer(field, `must contain at most ${field.settings.maxLength} characters`);
  }
}

export const responsesRouter = router({
  submit: publicProcedure
    .input(
      z.object({
        formId: z.uuid(),
        answers: z.array(
          z.object({
            fieldId: z.uuid(),
            value: answerValueSchema,
          }),
        ),
      }),
    )
    .output(z.object({ id: z.uuid() }))
    .mutation(async ({ input }) => {
      return db.transaction(async (tx) => {
        const [form] = await tx
          .select({ id: formsTable.id })
          .from(formsTable)
          .where(and(eq(formsTable.id, input.formId), eq(formsTable.status, "published")))
          .limit(1);

        if (!form) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Form is not accepting responses",
          });
        }

        const fields = await tx
          .select()
          .from(formFieldsTable)
          .where(eq(formFieldsTable.formId, input.formId));
        const fieldsById = new Map(fields.map((field) => [field.id, field]));
        const answerMap = new Map<string, z.infer<typeof answerValueSchema>>();

        for (const answer of input.answers) {
          const field = fieldsById.get(answer.fieldId);
          if (!field) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown form field" });
          }
          if (answerMap.has(answer.fieldId)) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Duplicate form answer" });
          }
          answerMap.set(answer.fieldId, answer.value);
        }

        for (const field of fields) {
          validateAnswer(field, answerMap.get(field.id) ?? null);
        }

        const [response] = await tx
          .insert(formResponsesTable)
          .values({ formId: input.formId })
          .returning({ id: formResponsesTable.id });

        if (!response) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to save response",
          });
        }

        const answerRows = input.answers
          .filter((answer) => !isEmptyAnswer(answer.value))
          .map((answer) => ({
            responseId: response.id,
            fieldId: answer.fieldId,
            value: answer.value,
          }));

        if (answerRows.length > 0) {
          await tx.insert(formResponseAnswersTable).values(answerRows);
        }

        return { id: response.id };
      });
    }),

  summary: protectedProcedure
    .input(z.object({ formId: z.uuid() }))
    .query(async ({ ctx, input }) => {
      const [form] = await db
        .select({ id: formsTable.id })
        .from(formsTable)
        .where(and(eq(formsTable.id, input.formId), eq(formsTable.ownerId, ctx.user.id)))
        .limit(1);

      if (!form) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      const fields = await db
        .select()
        .from(formFieldsTable)
        .where(eq(formFieldsTable.formId, input.formId));
      const responses = await db
        .select()
        .from(formResponsesTable)
        .where(eq(formResponsesTable.formId, input.formId));

      const answers = await db
        .select({
          fieldId: formResponseAnswersTable.fieldId,
          value: formResponseAnswersTable.value,
        })
        .from(formResponseAnswersTable)
        .innerJoin(
          formResponsesTable,
          eq(formResponseAnswersTable.responseId, formResponsesTable.id),
        )
        .where(eq(formResponsesTable.formId, input.formId));

      return {
        totalResponses: responses.length,
        fields: fields.map((field) => ({
          id: field.id,
          label: field.label,
          type: field.type,
          totalAnswers: answers.filter((answer) => answer.fieldId === field.id).length,
        })),
      };
    }),
});
