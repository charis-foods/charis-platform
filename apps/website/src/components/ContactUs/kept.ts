import { z } from "zod";
import { emptyGeneral, type GeneralValues } from "./GeneralFields";
import { emptyStockist, type StockistValues } from "./StockistFields";

const key = "charis-contact-typed";
const text = z.string().max(10000).catch("");
const schema = z.object({
  general: z.object({ fullName: text, email: text, subject: text, message: text }).catch(emptyGeneral),
  stockist: z.object({ businessName: text, yourName: text, phone: text, email: text, businessType: text, townState: text, message: text }).catch(emptyStockist),
});

export type Kept = Readonly<{ general: GeneralValues; stockist: StockistValues }>;

const empty: Kept = { general: emptyGeneral, stockist: emptyStockist };

const blank = (values: Readonly<Record<string, string>>): boolean => Object.values(values).every((value) => value === "");

export const readKept = (): Kept => {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (raw === null) return empty;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : empty;
  } catch {
    return empty;
  }
};

export const writeKept = (kept: Kept): void => {
  try {
    if (blank(kept.general) && blank(kept.stockist)) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify(kept));
  } catch {
    return;
  }
};

export const forgetSent = (form: "general" | "stockist"): void => {
  const kept = readKept();
  writeKept(form === "general" ? { ...kept, general: emptyGeneral } : { ...kept, stockist: emptyStockist });
};
