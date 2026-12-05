import type { ReactElement } from "react";
import { z } from "zod";
import Field, { FieldError, FieldLabel, describe } from "./Field";

export type StockistField = "businessName" | "yourName" | "phone" | "email" | "businessType" | "townState" | "message";
export type StockistValues = Readonly<Record<StockistField, string>>;
export type StockistErrors = Readonly<Partial<Record<StockistField, string>>>;

const businessTypes = ["Supermarket", "Grocery store", "Pharmacy", "Open market", "Other"] as const;
const order: readonly StockistField[] = ["businessName", "yourName", "phone", "email", "businessType", "townState", "message"];

export const emptyStockist: StockistValues = { businessName: "", yourName: "", phone: "", email: "", businessType: "", townState: "", message: "" };

const required: Readonly<Partial<Record<StockistField, string>>> = {
  businessName: "Enter your business name",
  yourName: "Enter your name",
  phone: "Enter a phone number we can call",
  businessType: "Choose your type of business",
  townState: "Enter your town and state",
};

export const checkStockist = (values: StockistValues): StockistErrors => {
  const errors: Partial<Record<StockistField, string>> = {};
  for (const field of order) {
    const message = required[field];
    if (message !== undefined && values[field].trim() === "") errors[field] = message;
  }
  const digits = values.phone.replace(/[\s()+-]/g, "");
  if (errors.phone === undefined && !/^[0-9]{7,15}$/.test(digits)) errors.phone = "Enter a phone number we can call";
  const email = values.email.trim();
  if (email !== "" && !z.email().safeParse(email).success) errors.email = "Enter a valid email address, or leave it empty";

  return errors;
};

export const firstStockistError = (errors: StockistErrors): StockistField | undefined => order.find((field) => errors[field] !== undefined);

export const stockistMessage = (values: StockistValues): Readonly<Record<string, string>> => ({
  subject: `Stockist enquiry: ${values.businessName.trim()}`,
  business_name: values.businessName.trim(),
  name: values.yourName.trim(),
  phone: values.phone.trim(),
  business_type: values.businessType,
  town_and_state: values.townState.trim(),
  ...(values.email.trim() !== "" ? { email: values.email.trim() } : {}),
  ...(values.message.trim() !== "" ? { message: values.message.trim() } : {}),
});

type Props = Readonly<{
  values: StockistValues;
  errors: StockistErrors;
  onChange: (field: StockistField, value: string) => void;
}>;

export default function StockistFields({ values, errors, onChange }: Props): ReactElement {
  const text = (field: StockistField, label: string, type: "text" | "tel" | "email" | "multiline", autoComplete: string, optional = false): ReactElement => (
    <Field
      id={`stockist-${field}`}
      name={field}
      label={label}
      type={type}
      autoComplete={autoComplete}
      optional={optional}
      value={values[field]}
      error={errors[field]}
      onChange={(value) => { onChange(field, value) }}
    />
  );

  return (
    <div className="contact__fields">
      <div className="contact__grid">
        {text("businessName", "Business name", "text", "organization")}
        {text("yourName", "Your name", "text", "name")}
        {text("phone", "Phone", "tel", "tel")}
        {text("email", "Email", "email", "email", true)}
        <div className="contact__field">
          <FieldLabel id="stockist-businessType" label="Business type" />
          <select
            id="stockist-businessType"
            name="businessType"
            value={values.businessType}
            onChange={(e) => { onChange("businessType", e.target.value) }}
            {...describe("stockist-businessType", errors.businessType)}
          >
            <option value="">Choose one</option>
            {businessTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
          <FieldError id="stockist-businessType" error={errors.businessType} />
        </div>
        {text("townState", "Town and state", "text", "address-level2")}
      </div>
      {text("message", "Message", "multiline", "off", true)}
    </div>
  );
}
