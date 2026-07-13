type CsvValue = string | number | string[] | null;

type ResponseExportPage = {
  responses: Array<{ id: string; createdAt: string | Date }>;
  answers: Array<{ responseId: string; fieldId: string; value: CsvValue }>;
};

function protectSpreadsheetFormula(value: string) {
  return /^[=+\-@\t\r\n]/.test(value) ? `'${value}` : value;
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

type ExportField = { id: string; label: string };

export function createResponseCsvHeader(fields: ExportField[]) {
  return ["Response ID", "Submitted at", ...fields.map((field) => field.label)]
    .map(escapeCsvCell)
    .join(",");
}

export function createResponseCsvPage(fields: ExportField[], data: ResponseExportPage) {
  const answersByResponse = new Map<string, Map<string, CsvValue>>();

  for (const answer of data.answers) {
    const responseAnswers = answersByResponse.get(answer.responseId) ?? new Map<string, CsvValue>();
    responseAnswers.set(answer.fieldId, answer.value);
    answersByResponse.set(answer.responseId, responseAnswers);
  }

  const rows = data.responses.map((response) => {
    const responseAnswers = answersByResponse.get(response.id);
    return [
      response.id,
      new Date(response.createdAt).toISOString(),
      ...fields.map((field) => responseAnswers?.get(field.id) ?? null),
    ];
  });

  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}
