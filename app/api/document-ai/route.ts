import { GoogleAuth } from "google-auth-library";
import { NextResponse } from "next/server";
import { normalizeOcrReceipt, type OcrReceiptResult } from "@/lib/ocr";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp"
]);

type DocumentAiEntity = {
  type?: string;
  mentionText?: string;
  confidence?: number;
  normalizedValue?: {
    text?: string;
    moneyValue?: {
      units?: string | number;
      nanos?: number;
    };
    dateValue?: {
      year?: number;
      month?: number;
      day?: number;
    };
  };
  properties?: DocumentAiEntity[];
};

type DocumentAiDocument = {
  text?: string;
  entities?: DocumentAiEntity[];
};

export async function POST(request: Request) {
  const envError = validateEnv();
  if (envError) {
    return NextResponse.json({ error: envError }, { status: 500 });
  }

  const formData = await request.formData();
  const files = formData
    .getAll("files")
    .filter((file): file is File => file instanceof File && file.size > 0);

  if (files.length === 0) {
    return NextResponse.json({ error: "No receipt image or PDF was uploaded." }, { status: 400 });
  }

  if (files.length > MAX_FILES) {
    return NextResponse.json({ error: `Upload up to ${MAX_FILES} files at a time.` }, { status: 400 });
  }

  for (const file of files) {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, JPEG, PNG, and WebP receipts are supported." },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Each file must be 10MB or smaller." }, { status: 400 });
    }
  }

  try {
    const documents = await Promise.all(files.map(processFileWithDocumentAi));
    return NextResponse.json(mergeReceipts(documents.map(parseDocumentAiDocument)));
  } catch (caught) {
    return NextResponse.json(
      {
        error: caught instanceof Error ? caught.message : "Google Document AI request failed."
      },
      { status: 502 }
    );
  }
}

function validateEnv() {
  const required = [
    "GOOGLE_PROJECT_ID",
    "GOOGLE_LOCATION",
    "GOOGLE_PROCESSOR_ID",
    "GOOGLE_CLIENT_EMAIL",
    "GOOGLE_PRIVATE_KEY"
  ] as const;

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    return `Missing Google Document AI environment variables: ${missing.join(", ")}`;
  }
  return "";
}

async function processFileWithDocumentAi(file: File): Promise<DocumentAiDocument> {
  const projectId = process.env.GOOGLE_PROJECT_ID!;
  const location = process.env.GOOGLE_LOCATION!;
  const processorId = process.env.GOOGLE_PROCESSOR_ID!;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY!.replace(/\\n/g, "\n");

  const auth = new GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL!,
      private_key: privateKey
    },
    scopes: ["https://www.googleapis.com/auth/cloud-platform"]
  });
  const client = await auth.getClient();
  const token = await client.getAccessToken();
  const accessToken = typeof token === "string" ? token : token.token;

  if (!accessToken) {
    throw new Error("Unable to get Google access token for Document AI.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const endpoint = `https://${location}-documentai.googleapis.com/v1/projects/${projectId}/locations/${location}/processors/${processorId}:process`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      rawDocument: {
        content: buffer.toString("base64"),
        mimeType: file.type
      }
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Document AI request failed (${response.status}): ${detail}`);
  }

  const payload = (await response.json()) as { document?: DocumentAiDocument };
  if (!payload.document) {
    throw new Error("Document AI returned no document.");
  }
  return payload.document;
}

function parseDocumentAiDocument(document: DocumentAiDocument): OcrReceiptResult {
  const entities = document.entities ?? [];
  const lineItems = entities.filter((entity) => normalizeType(entity.type) === "line_item");
  const confidenceValues = entities
    .map((entity) => entity.confidence)
    .filter((value): value is number => typeof value === "number");

  const parsed = normalizeOcrReceipt({
    restaurantName:
      getTextByTypes(entities, ["merchant_name", "supplier_name", "vendor_name", "store_name"]) || "",
    date: getDateByTypes(entities, ["receipt_date", "transaction_date", "purchase_date", "date"]) || "",
    items: lineItems.map(parseLineItem).filter((item) => item.name || item.totalPrice > 0),
    discount: {
      type: "amount",
      value: Math.abs(getMoneyByTypes(entities, ["discount", "discount_amount", "total_discount"]) || 0)
    },
    serviceCharge: inferRate(
      getMoneyByTypes(entities, ["service_charge", "service_charge_amount"]),
      getMoneyByTypes(entities, ["net_amount", "subtotal", "subtotal_amount"])
    ),
    vat: inferRate(
      getMoneyByTypes(entities, ["total_tax_amount", "tax_amount", "vat", "vat_amount"]),
      getMoneyByTypes(entities, ["net_amount", "subtotal", "subtotal_amount"])
    ),
    grandTotal: getMoneyByTypes(entities, ["total_amount", "grand_total", "amount_due"]) || 0,
    confidence:
      confidenceValues.length > 0
        ? confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length
        : 0
  });

  return parsed;
}

function parseLineItem(entity: DocumentAiEntity) {
  const properties = entity.properties ?? [];
  const quantity = getNumberByTypes(properties, ["line_item/quantity", "quantity"]) || 1;
  const totalPrice =
    getMoneyByTypes(properties, ["line_item/amount", "line_item/total_amount", "amount", "total_amount"]) || 0;
  const unitPrice =
    getMoneyByTypes(properties, ["line_item/unit_price", "unit_price"]) ||
    (quantity > 0 ? totalPrice / quantity : totalPrice);

  return {
    name:
      getTextByTypes(properties, [
        "line_item/description",
        "line_item/name",
        "line_item/product_name",
        "description",
        "name"
      ]) || entity.mentionText || "",
    quantity,
    unitPrice,
    totalPrice
  };
}

function mergeReceipts(receipts: OcrReceiptResult[]): OcrReceiptResult {
  if (receipts.length === 1) return receipts[0];
  const first = receipts[0];
  return normalizeOcrReceipt({
    restaurantName: first?.restaurantName ?? "",
    date: first?.date ?? "",
    items: receipts.flatMap((receipt) => receipt.items),
    discount: first?.discount ?? { type: "amount", value: 0 },
    serviceCharge: first?.serviceCharge ?? 0,
    vat: first?.vat ?? 0,
    grandTotal: receipts.reduce((sum, receipt) => sum + receipt.grandTotal, 0),
    confidence:
      receipts.length > 0
        ? receipts.reduce((sum, receipt) => sum + receipt.confidence, 0) / receipts.length
        : 0
  });
}

function getTextByTypes(entities: DocumentAiEntity[], types: string[]) {
  const entity = findByTypes(entities, types);
  return entity?.normalizedValue?.text || entity?.mentionText || "";
}

function getDateByTypes(entities: DocumentAiEntity[], types: string[]) {
  const entity = findByTypes(entities, types);
  const dateValue = entity?.normalizedValue?.dateValue;
  if (dateValue?.year && dateValue?.month && dateValue?.day) {
    return `${dateValue.year}-${String(dateValue.month).padStart(2, "0")}-${String(dateValue.day).padStart(2, "0")}`;
  }
  return entity?.normalizedValue?.text || entity?.mentionText || "";
}

function getMoneyByTypes(entities: DocumentAiEntity[], types: string[]) {
  const entity = findByTypes(entities, types);
  return getEntityNumber(entity);
}

function getNumberByTypes(entities: DocumentAiEntity[], types: string[]) {
  const entity = findByTypes(entities, types);
  return getEntityNumber(entity);
}

function findByTypes(entities: DocumentAiEntity[], types: string[]) {
  const normalizedTypes = new Set(types.map(normalizeType));
  return entities.find((entity) => normalizedTypes.has(normalizeType(entity.type)));
}

function getEntityNumber(entity?: DocumentAiEntity) {
  if (!entity) return 0;
  const moneyValue = entity.normalizedValue?.moneyValue;
  if (moneyValue) {
    const units = Number(moneyValue.units ?? 0);
    const nanos = Number(moneyValue.nanos ?? 0);
    return units + nanos / 1_000_000_000;
  }

  const text = entity.normalizedValue?.text || entity.mentionText || "";
  const parsed = Number(text.replace(/,/g, "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function inferRate(amount: number, base: number) {
  if (!amount || !base || base <= 0) return 0;
  return Number(((amount / base) * 100).toFixed(2));
}

function normalizeType(type = "") {
  return type.trim().toLowerCase();
}
