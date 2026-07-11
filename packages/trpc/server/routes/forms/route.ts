import { and, db, desc, eq } from "@repo/database";
import { formsTable } from "@repo/database/schema";
import { TRPCError } from "@trpc/server";
import { z, zodUndefinedModel } from "../../schema";
import { protectedProcedure, publicProcedure, router } from "../../trpc";

const formOutputSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  status: z.enum(["draft", "published"]),
});

const TAGS = ["Forms"];

export const formsRouter = router({
  list: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/forms",
        tags: TAGS,
      },
    })
    .input(zodUndefinedModel)
    .output(z.array(formOutputSchema))
    .query(async ({ ctx }) => {
      return db
        .select({
          id: formsTable.id,
          title: formsTable.title,
          description: formsTable.description,
          status: formsTable.status,
        })
        .from(formsTable)
        .where(eq(formsTable.ownerId, ctx.user.id))
        .orderBy(desc(formsTable.createdAt));
    }),

  create: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: "/forms",
        tags: TAGS,
      },
    })
    .input(
      z.object({
        title: z.string().trim().min(3).max(120),
        description: z.string().trim().max(2000).optional(),
      }),
    )
    .output(formOutputSchema)
    .mutation(async ({ ctx, input }) => {
      const [createdForm] = await db
        .insert(formsTable)
        .values({
          ownerId: ctx.user.id,
          title: input.title,
          description: input.description ?? "",
        })
        .returning({
          id: formsTable.id,
          title: formsTable.title,
          description: formsTable.description,
          status: formsTable.status,
        });

      if (!createdForm) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create form",
        });
      }

      return createdForm;
    }),

  getById: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: "/forms/{id}",
        tags: TAGS,
      },
    })
    .input(
      z.object({
        id: z.uuid(),
      }),
    )
    .output(formOutputSchema)
    .query(async ({ ctx, input }) => {
      const [form] = await db
        .select({
          id: formsTable.id,
          title: formsTable.title,
          description: formsTable.description,
          status: formsTable.status,
        })
        .from(formsTable)
        .where(and(eq(formsTable.id, input.id), eq(formsTable.ownerId, ctx.user.id)))
        .limit(1);

      if (!form) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Form not found",
        });
      }

      return form;
    }),

  getPublicById: publicProcedure
    .input(z.object({ id: z.uuid() }))
    .output(formOutputSchema)
    .query(async ({ input }) => {
      const [form] = await db
        .select({
          id: formsTable.id,
          title: formsTable.title,
          description: formsTable.description,
          status: formsTable.status,
        })
        .from(formsTable)
        .where(and(eq(formsTable.id, input.id), eq(formsTable.status, "published")))
        .limit(1);

      if (!form) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      return form;
    }),

  publish: protectedProcedure
    .input(
      z.object({
        id: z.uuid(),
      }),
    )
    .output(formOutputSchema)
    .mutation(async ({ ctx, input }) => {
      const [publishedForm] = await db
        .update(formsTable)
        .set({
          status: "published",
        })
        .where(and(eq(formsTable.id, input.id), eq(formsTable.ownerId, ctx.user.id)))
        .returning({
          id: formsTable.id,
          title: formsTable.title,
          description: formsTable.description,
          status: formsTable.status,
        });

      if (!publishedForm) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Form not found",
        });
      }

      return publishedForm;
    }),
});
