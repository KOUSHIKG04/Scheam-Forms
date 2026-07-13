import { z } from "../../schema";

export const answerValueSchema = z
  .union([z.string().max(10_000), z.number().finite(), z.array(z.string().max(500)).max(100)])
  .nullable();

export const responseListInputSchema = z.object({
  formId: z.uuid(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(10).max(100).default(20),
});

export const responseIdInputSchema = z.object({
  formId: z.uuid(),
  responseId: z.uuid(),
});

export type AnswerValue = z.infer<typeof answerValueSchema>;

export function isEmptyAnswer(value: AnswerValue) {
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}
