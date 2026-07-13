type CsvValue = string | number | string[] | null;

type ResponseExportData = {
  fields: Array<{ id: string; label: string }>;
  responses: Array<{ id: string; createdAt: string | Date }>;
  answers: Array<{ responseId: string; fieldId: string; value: CsvValue }>;
};

function protectSpreadsheetFormula(value: string) {
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function escapeCsvCell(value: CsvValue) {
  const text = protectSpreadsheetFormula(
    Array.isArray(value) ? value.join("; ") : String(value ?? ""),
  );
  return `"${text.replaceAll('"', '""')}"`;
}

export function safeCsvFileName(value: string) {
  const fileName = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  return `${fileName || "form"}-responses.csv`;
}

export function createResponseCsv(data: ResponseExportData) {
  const answersByResponse = new Map<string, Map<string, CsvValue>>();

  for (const answer of data.answers) {
    const responseAnswers = answersByResponse.get(answer.responseId) ?? new Map<string, CsvValue>();
    responseAnswers.set(answer.fieldId, answer.value);
    answersByResponse.set(answer.responseId, responseAnswers);
  }

  const header = ["Response ID", "Submitted at", ...data.fields.map((field) => field.label)];
  const rows = data.responses.map((response) => {
    const responseAnswers = answersByResponse.get(response.id);
    return [
      response.id,
      new Date(response.createdAt).toISOString(),
      ...data.fields.map((field) => responseAnswers?.get(field.id) ?? null),
    ];
  });

  const csv = [header, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");

  return `\uFEFF${csv}`;
}
