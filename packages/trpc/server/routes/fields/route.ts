import { and, asc, db, desc, eq } from "@repo/database";
import { formFieldsTable, formsTable } from "@repo/database/schema";
import { TRPCError } from "@trpc/server";
import { z } from "../../schema";
import { protectedProcedure, publicProcedure, router } from "../../trpc";

const TAGS = ["Fields"];

const fieldTypeSchema = z.enum([
  "short_text",
  "long_text",
  "email",
  "number",
  "single_select",
  "multi_select",
]);

const fieldSettingsSchema = z.object({
  placeholder: z.string().optional(),
  minLength: z.number().int().min(0).optional(),
  maxLength: z.number().int().min(1).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  options: z
    .array(
      z.object({
        id: z.string(),
        label: z.string().trim().min(1).max(100),
        value: z.string().min(1),
      }),
    )
    .optional(),
});

function validateSelectOptions(
  type: z.infer<typeof fieldTypeSchema>,
  settings: z.infer<typeof fieldSettingsSchema>,
) {
  const isSelect = type === "single_select" || type === "multi_select";

  if (isSelect && (settings.options?.length ?? 0) < 2) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Select fields require at least two options",
    });
  }
}

const fieldOutputSchema = z.object({
  id: z.uuid(),
  formId: z.uuid(),
  type: fieldTypeSchema,
  label: z.string(),
  helpText: z.string().nullable(),
  required: z.boolean(),
  position: z.number().int(),
  settings: fieldSettingsSchema,
});

async function assertOwnedForm(formId: string, userId: string) {
  const [form] = await db
    .select({ id: formsTable.id })
    .from(formsTable)
    .where(and(eq(formsTable.id, formId), eq(formsTable.ownerId, userId)))
    .limit(1);

  if (!form) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
  }
}

export const fieldsRouter = router({
  listByForm: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/forms/{formId}/fields",
        tags: TAGS,
      },
    })
    .input(
      z.object({
        formId: z.uuid(),
      }),
    )
    .output(z.array(fieldOutputSchema))
    .query(async ({ ctx, input }) => {
      await assertOwnedForm(input.formId, ctx.user.id);
      return db
        .select()
        .from(formFieldsTable)
        .where(eq(formFieldsTable.formId, input.formId))
        .orderBy(asc(formFieldsTable.position));
    }),

  listPublicByForm: publicProcedure
    .input(z.object({ formId: z.uuid() }))
    .output(z.array(fieldOutputSchema))
    .query(async ({ input }) => {
      const [form] = await db
        .select({ id: formsTable.id })
        .from(formsTable)
        .where(and(eq(formsTable.id, input.formId), eq(formsTable.status, "published")))
        .limit(1);

      if (!form) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      return db
        .select()
        .from(formFieldsTable)
        .where(eq(formFieldsTable.formId, input.formId))
        .orderBy(asc(formFieldsTable.position));
    }),

  create: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/forms/{formId}/fields",
        tags: TAGS,
      },
    })
    .input(
      z.object({
        formId: z.uuid(),
        type: fieldTypeSchema,
        label: z.string().trim().min(1).max(200),
        helpText: z.string().trim().max(500).optional(),
        required: z.boolean().default(false),
        settings: fieldSettingsSchema.default({}),
      }),
    )
    .output(fieldOutputSchema)
    .mutation(async ({ ctx, input }) => {
      validateSelectOptions(input.type, input.settings);
      await assertOwnedForm(input.formId, ctx.user.id);

      const [lastField] = await db
        .select({ position: formFieldsTable.position })
        .from(formFieldsTable)
        .where(eq(formFieldsTable.formId, input.formId))
        .orderBy(desc(formFieldsTable.position))
        .limit(1);

      const nextPosition = (lastField?.position ?? -1) + 1;

      const [createdField] = await db
        .insert(formFieldsTable)
        .values({
          formId: input.formId,
          type: input.type,
          label: input.label,
          helpText: input.helpText ?? null,
          required: input.required,
          position: nextPosition,
          settings: input.settings,
        })
        .returning();

      if (!createdField) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create field",
        });
      }

      return createdField;
    }),

  update: protectedProcedure
    .meta({
      openapi: {
        method: "PATCH",
        path: "/forms/{formId}/fields/{id}",
        tags: TAGS,
      },
    })
    .input(
      z.object({
        formId: z.uuid(),
        id: z.uuid(),
        type: fieldTypeSchema,
        label: z.string().trim().min(1).max(200),
        helpText: z.string().trim().max(500).nullable().optional(),
        required: z.boolean(),
        settings: fieldSettingsSchema.default({}),
      }),
    )
    .output(fieldOutputSchema)
    .mutation(async ({ ctx, input }) => {
      validateSelectOptions(input.type, input.settings);
      await assertOwnedForm(input.formId, ctx.user.id);
      const [updatedField] = await db
        .update(formFieldsTable)
        .set({
          type: input.type,
          label: input.label,
          helpText: input.helpText || null,
          required: input.required,
          settings: input.settings,
        })
        .where(and(eq(formFieldsTable.id, input.id), eq(formFieldsTable.formId, input.formId)))
        .returning();

      if (!updatedField) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Field not found",
        });
      }

      return updatedField;
    }),

  remove: protectedProcedure
    .meta({
      openapi: {
        method: "DELETE",
        path: "/forms/{formId}/fields/{id}",
        tags: TAGS,
      },
    })
    .input(
      z.object({
        formId: z.uuid(),
        id: z.uuid(),
      }),
    )
    .output(z.object({ id: z.uuid() }))
    .mutation(async ({ ctx, input }) => {
      await assertOwnedForm(input.formId, ctx.user.id);
      const [deletedField] = await db
        .delete(formFieldsTable)
        .where(and(eq(formFieldsTable.id, input.id), eq(formFieldsTable.formId, input.formId)))
        .returning({ id: formFieldsTable.id });

      if (!deletedField) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Field not found",
        });
      }

      return deletedField;
    }),
});
