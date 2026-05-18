export type FoodItem = {
  id: string;
  name: string;
  price: number;
};

export type Person = {
  id: string;
  name: string;
  items: FoodItem[];
};

export type AccountProfile = {
  id: string;
  accountName: string;
  promptpayNumber: string;
};

export type SplitMode = "proportional-discount" | "equal-discount" | "equal-total";

export type DiscountType = "amount" | "percent";

export type PersonResult = {
  id: string;
  name: string;
  items: FoodItem[];
  foodCents: number;
  discountCents: number;
  serviceCents: number;
  vatCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

export type CalculationResult = {
  originalTotalCents: number;
  requestedDiscountCents: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  discountCents: number;
  afterDiscountCents: number;
  serviceCents: number;
  vatCents: number;
  deliveryFeeCents: number;
  netTotalCents: number;
  results: PersonResult[];
};

export const samplePeople: Person[] = [
  { id: "a", name: "นาย A", items: [{ id: "a-item-1", name: "ยอดอาหารเดิม", price: 70 }] },
  { id: "b", name: "นาย B", items: [{ id: "b-item-1", name: "ยอดอาหารเดิม", price: 50 }] }
];

export const splitModeLabels: Record<SplitMode, string> = {
  "proportional-discount": "แฟร์ตามสัดส่วน",
  "equal-discount": "ลดเท่ากัน",
  "equal-total": "หารเท่ากัน"
};

export const splitModeDescriptions: Record<SplitMode, string> = {
  "proportional-discount": "ผู้สั่งที่กินเยอะ จะรับส่วนลดมากกว่า เพื่อความแฟร์",
  "equal-discount": "ผู้สั่งแต่ละรายได้ส่วนลดเท่ากัน แล้วค่อยบวกค่าอื่นตามยอดหลังลด",
  "equal-total": "รวมทุกอย่างแล้วหารเท่ากันตามจำนวนผู้สั่ง เหมาะกับมื้อที่แชร์กันจริง ๆ"
};

export function formatParticipantFallback(index: number): string {
  return `ผู้สั่ง #${index + 1}`;
}

export function parseMoneyToCents(value: string): number {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return 0;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

export function parsePercent(value: string): number {
  const parsed = Number(value.trim().replace(/,/g, ""));
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function parseDecimal(value: string): number {
  const parsed = Number(value.trim().replace(/,/g, ""));
  if (!Number.isFinite(parsed)) return 0;
  return parsed;
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

export function formatMoneyInput(value: string): string {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return "";
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return value;
  return parsed.toFixed(2);
}

export function moneyNumberToCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

export function getPersonFoodCents(person: Person): number {
  return person.items.reduce((sum, item) => sum + Math.max(0, moneyNumberToCents(item.price)), 0);
}

export function formatPercentInput(value: string): string {
  const normalized = value.trim().replace(/,/g, "");
  if (normalized === "") return "";
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return value;
  return Number.isInteger(parsed) ? String(parsed) : parsed.toFixed(2);
}

export function isNegativeNumber(value: string): boolean {
  const trimmed = value.trim();
  return trimmed !== "" && Number(trimmed.replace(/,/g, "")) < 0;
}

export function centsToPromptPayAmount(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function normalizePromptPayNumber(value: string): string {
  return value.replace(/\D/g, "");
}

export function maskPromptPayNumber(value: string): string {
  const digits = normalizePromptPayNumber(value);
  if (digits.length === 0) return "";
  if (digits.length >= 7) {
    return `${digits.slice(0, 3)}-xxx-${digits.slice(-4)}`;
  }
  if (digits.length > 3) {
    return `${digits.slice(0, 3)}-${"x".repeat(Math.max(digits.length - 3, 1))}`;
  }
  return digits;
}

export function calculateSplit(
  people: Person[],
  discountType: DiscountType,
  discountInput: string,
  servicePercentInput: string,
  vatPercentInput: string,
  deliveryFeeInput: string,
  mode: SplitMode
): CalculationResult {
  const personAmounts = people.map((person) => ({
    ...person,
    amountCents: getPersonFoodCents(person)
  }));
  const originalTotalCents = personAmounts.reduce(
    (sum, person) => sum + person.amountCents,
    0
  );
  const discountValue = Math.max(0, parseDecimal(discountInput));
  const requestedDiscountCents =
    discountType === "percent"
      ? Math.round(originalTotalCents * (discountValue / 100))
      : Math.max(0, parseMoneyToCents(discountInput));
  const discountCents =
    discountType === "percent"
      ? Math.min(Math.round(originalTotalCents * (Math.min(discountValue, 100) / 100)), originalTotalCents)
      : Math.min(requestedDiscountCents, originalTotalCents);
  const discountAmount = discountCents / 100;
  const afterDiscountCents = originalTotalCents - discountCents;
  const serviceCents = Math.round(
    afterDiscountCents * (parsePercent(servicePercentInput) / 100)
  );
  const vatCents = Math.round(afterDiscountCents * (parsePercent(vatPercentInput) / 100));
  const deliveryFeeCents = Math.max(0, parseMoneyToCents(deliveryFeeInput));
  const netTotalCents = afterDiscountCents + serviceCents + vatCents + deliveryFeeCents;

  const count = personAmounts.length;
  const results: PersonResult[] = [];
  let allocatedTotalCents = 0;

  personAmounts.forEach((person, index) => {
    const isLast = index === count - 1;
    const equalShare = count > 0 ? 1 / count : 0;
    const proportionalDiscount =
      originalTotalCents > 0 ? person.amountCents * (discountCents / originalTotalCents) : 0;
    const equalDiscount = count > 0 ? discountCents / count : 0;
    const rawDiscount =
      mode === "equal-discount"
        ? equalDiscount
        : mode === "equal-total"
          ? discountCents * equalShare
          : proportionalDiscount;
    const rawFoodAfterDiscount =
      mode === "equal-total" ? afterDiscountCents * equalShare : person.amountCents - rawDiscount;
    const afterDiscountShare =
      afterDiscountCents !== 0 ? rawFoodAfterDiscount / afterDiscountCents : equalShare;
    const rawService =
      mode === "equal-total" ? serviceCents * equalShare : serviceCents * afterDiscountShare;
    const rawVat = mode === "equal-total" ? vatCents * equalShare : vatCents * afterDiscountShare;
    const deliveryPerPerson = deliveryFeeCents * equalShare;
    const rawTotal =
      mode === "equal-total"
        ? netTotalCents * equalShare
        : rawFoodAfterDiscount + rawService + rawVat + deliveryPerPerson;
    const totalCents = isLast ? netTotalCents - allocatedTotalCents : Math.round(rawTotal);

    allocatedTotalCents += totalCents;
    results.push({
      id: person.id,
      name: person.name.trim() || formatParticipantFallback(index),
      items: person.items.map((item) => ({
        ...item,
        price: Number.isFinite(item.price) ? Math.max(0, item.price) : 0
      })),
      foodCents: Math.round(
        mode === "equal-total" ? originalTotalCents * equalShare : person.amountCents
      ),
      discountCents: Math.round(rawDiscount),
      serviceCents: Math.round(rawService),
      vatCents: Math.round(rawVat),
      deliveryFeeCents: Math.round(deliveryPerPerson),
      totalCents
    });
  });

  return {
    originalTotalCents,
    requestedDiscountCents,
    discountType,
    discountValue,
    discountAmount,
    discountCents,
    afterDiscountCents,
    serviceCents,
    vatCents,
    deliveryFeeCents,
    netTotalCents,
    results
  };
}

export function buildLineSummary(calculation: CalculationResult): string {
  const enteredDiscount =
    calculation.discountType === "percent"
      ? `${calculation.discountValue}%`
      : `${formatMoney(Math.round(calculation.discountValue * 100))} บาท`;

  return [
    "FairMeal Splitter",
    `ส่วนลดที่กรอก: ${enteredDiscount}`,
    `มูลค่าส่วนลดจริง: ${formatMoney(calculation.discountCents)} บาท`,
    `ยอดก่อนลด: ${formatMoney(calculation.originalTotalCents)} บาท`,
    `Service Charge: ${formatMoney(calculation.serviceCents)} บาท`,
    `VAT: ${formatMoney(calculation.vatCents)} บาท`,
    `ค่าส่ง: ${formatMoney(calculation.deliveryFeeCents)} บาท`,
    `ยอดสุทธิ: ${formatMoney(calculation.netTotalCents)} บาท`,
    "",
    "ยอดที่ผู้สั่งแต่ละรายต้องจ่าย:",
    ...calculation.results.map((result) => `- ${result.name}: ${formatMoney(result.totalCents)} บาท`)
  ].join("\n");
}

export function buildPersonShareText(result: PersonResult): string {
  const itemLines =
    result.items.length > 0
      ? result.items.map(
          (item, index) =>
            `- ${item.name.trim() || `รายการที่ ${index + 1}`} ${formatMoney(Math.round(Math.max(0, item.price) * 100))}`
        )
      : ["- ยังไม่มีรายการอาหาร"];

  return [
    `${result.name}: ${formatMoney(result.totalCents)} บาท`,
    ...itemLines
  ].join("\n");
}

export function buildAllSummaryText({
  calculation,
  billName,
  accountName,
  promptpayNumber
}: {
  calculation: CalculationResult;
  billName?: string;
  accountName?: string;
  promptpayNumber?: string;
}): string {
  const billLine = billName?.trim() ? [`ร้าน/บิล: ${billName.trim()}`] : [];
  const accountLines =
    accountName?.trim() || promptpayNumber?.trim()
      ? [
          "",
          "โอนที่บัญชี:",
          accountName?.trim() || "ยังไม่ได้กรอกชื่อบัญชี",
          `PromptPay: ${maskPromptPayNumber(promptpayNumber ?? "") || "ยังไม่ได้กรอก"}`
        ]
      : [];

  return [
    "สรุปค่าอาหาร 🍽️",
    ...billLine,
    `ยอดรวม: ${formatMoney(calculation.originalTotalCents)} บาท`,
    `ส่วนลด: -${formatMoney(calculation.discountCents)} บาท`,
    `Service Charge: ${formatMoney(calculation.serviceCents)} บาท`,
    `VAT: ${formatMoney(calculation.vatCents)} บาท`,
    `ค่าส่ง: ${formatMoney(calculation.deliveryFeeCents)} บาท`,
    `ยอดสุทธิ: ${formatMoney(calculation.netTotalCents)} บาท`,
    "",
    ...calculation.results.flatMap((result, index) => [
      `${result.name}: ${formatMoney(result.totalCents)} บาท`,
      ...(result.items.length > 0
        ? result.items.map(
            (item, itemIndex) =>
              `- ${item.name.trim() || `รายการที่ ${itemIndex + 1}`} ${formatMoney(Math.round(Math.max(0, item.price) * 100))}`
          )
        : ["- ยังไม่มีรายการอาหาร"]),
      ""
    ]),
    ...accountLines
  ].join("\n").trim();
}
