import { z, zodUndefinedModel } from "../../schema";
import { userService } from "../../services/user";
import { getAuthenticationMethodOutputSchema } from "@repo/services/user/model";
import { protectedProcedure, publicProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";

const TAGS = ["Authentication"];
const getPath = generatePath("/authentication");

export const authRouter = router({
  me: protectedProcedure
    .input(zodUndefinedModel)
    .output(
      z.object({
        id: z.uuid(),
        fullName: z.string(),
        email: z.email(),
        profileImageUrl: z.string().nullable(),
      }),
    )
    .query(({ ctx }) => ctx.user),

  getSupportedAuthenticationProviders: publicProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/supported-providers"),
        tags: TAGS,
      },
    })
    .input(zodUndefinedModel)
    .output(z.readonly(z.array(getAuthenticationMethodOutputSchema)))
    .query(async () => {
      const supportedMethods = await userService.getAuthenticationMethods();
      return supportedMethods;
    }),
});
