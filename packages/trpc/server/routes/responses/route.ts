import { and, db, eq } from "@repo/database";
import {
  formFieldsTable,
  formResponseAnswersTable,
  formResponsesTable,
  formsTable,
} from "@repo/database/schema";
import { TRPCError } from "@trpc/server";
import { z } from "../../schema";
import { protectedProcedure, publicProcedure, router } from "../../trpc";

const answerValueSchema = z.union([z.string(), z.number(), z.array(z.string())]).nullable();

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
      const [form] = await db
        .select()
        .from(formsTable)
        .where(and(eq(formsTable.id, input.formId), eq(formsTable.status, "published")))
        .limit(1);

      if (!form) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Form is not accepting responses" });
      }

      const fields = await db
        .select()
        .from(formFieldsTable)
        .where(eq(formFieldsTable.formId, input.formId));

      const answerMap = new Map(
        input.answers.map((answer) => {
          return [answer.fieldId, answer.value];
        }),
      );

      for (const field of fields) {
        const value = answerMap.get(field.id);
        const isEmpty =
          value === null || value === "" || (Array.isArray(value) && value.length === 0);

        if (field.required && isEmpty) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `${field.label} is required`,
          });
        }
      }

      const [response] = await db
        .insert(formResponsesTable)
        .values({ formId: input.formId })
        .returning({ id: formResponsesTable.id });

      if (!response) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to save response" });
      }

      const answerRows = input.answers
        .filter((answer) => answer.value !== null && answer.value !== "")
        .map((answer) => ({
          responseId: response.id,
          fieldId: answer.fieldId,
          value: answer.value,
        }));

      if (answerRows.length > 0) {
        await db.insert(formResponseAnswersTable).values(answerRows);
      }

      return { id: response.id };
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
