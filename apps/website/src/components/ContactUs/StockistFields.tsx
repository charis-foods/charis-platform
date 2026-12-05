import type { ReactElement } from "react";
import { z } from "zod";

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
  const describe = (field: StockistField): Readonly<{ "aria-invalid": boolean; "aria-describedby": string | undefined }> => ({
    "aria-invalid": errors[field] !== undefined,
    "aria-describedby": errors[field] !== undefined ? `stockist-${field}-error` : undefined,
  });

  const error = (field: StockistField): ReactElement | null => {
    const message = errors[field];

    return message === undefined ? null : <span className="stockist__error" id={`stockist-${field}-error`}>{message}</span>;
  };

  const text = (field: StockistField, label: string, type: "text" | "tel" | "email", autoComplete: string, optional = false): ReactElement => (
    <div className="stockist__field">
      <label htmlFor={`stockist-${field}`}>{label}{optional && <span className="stockist__optional"> (optional)</span>}</label>
      <input
        id={`stockist-${field}`}
        name={field}
        type={type}
        autoComplete={autoComplete}
        value={values[field]}
        onChange={(e) => { onChange(field, e.target.value) }}
        {...describe(field)}
      />
      {error(field)}
    </div>
  );

  return (
    <div className="stockist">
      <div className="stockist__grid">
        {text("businessName", "Business name", "text", "organization")}
        {text("yourName", "Your name", "text", "name")}
        {text("phone", "Phone", "tel", "tel")}
        {text("email", "Email", "email", "email", true)}
        <div className="stockist__field">
          <label htmlFor="stockist-businessType">Business type</label>
          <select
            id="stockist-businessType"
            name="businessType"
            value={values.businessType}
            onChange={(e) => { onChange("businessType", e.target.value) }}
            {...describe("businessType")}
          >
            <option value="">Choose one</option>
            {businessTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
          {error("businessType")}
        </div>
        {text("townState", "Town and state", "text", "address-level2")}
      </div>
      <div className="stockist__field">
        <label htmlFor="stockist-message">Message<span className="stockist__optional"> (optional)</span></label>
        <textarea
          id="stockist-message"
          name="message"
          rows={5}
          value={values.message}
          onChange={(e) => { onChange("message", e.target.value) }}
        ></textarea>
      </div>
    </div>
  );
}
