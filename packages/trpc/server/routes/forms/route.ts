import { z } from "../../schema";
import { publicProcedure, router } from "../../trpc";

const forms = [
  {
    id: "form_1",
    title: "Startup Feedback Form",
    description: "Collect product feedback from early users.",
    status: "draft",
  },
];

export const formsRouter = router({
  list: publicProcedure
    .input(z.undefined())
    .output(
      z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          status: z.string(),
        }),
      ),
    )
    .query(async () => {
      return forms;
    }),

  create: publicProcedure
    .input(
      z.object({
        title: z.string().min(3),
        description: z.string().optional(),
      }),
    )
    .output(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        status: z.string(),
      }),
    )
    .mutation(async ({ input }) => {
      const form = {
        id: `form_${forms.length + 1}`,
        title: input.title,
        description: input.description ?? "",
        status: "draft",
      };

      forms.push(form);
      return form;
    }),
});