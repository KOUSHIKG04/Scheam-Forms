DELETE FROM "form_response_answers" AS "answer"
USING "form_response_answers" AS "duplicate"
WHERE "answer"."response_id" = "duplicate"."response_id"
	AND "answer"."field_id" = "duplicate"."field_id"
	AND "answer"."id" > "duplicate"."id";--> statement-breakpoint
CREATE UNIQUE INDEX "form_response_answers_response_field_unique" ON "form_response_answers" USING btree ("response_id","field_id");
