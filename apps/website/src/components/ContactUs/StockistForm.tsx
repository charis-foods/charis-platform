import { useRef, useState, type ReactElement, type SubmitEvent } from "react";
import { z } from "zod";
import { sendToWeb3Forms } from "./web3forms";

type Field = "businessName" | "yourName" | "phone" | "email" | "businessType" | "townState" | "message";
type Values = Readonly<Record<Field, string>>;
type Errors = Readonly<Partial<Record<Field, string>>>;

const businessTypes = ["Supermarket", "Grocery store", "Pharmacy", "Open market", "Other"] as const;
const order: readonly Field[] = ["businessName", "yourName", "phone", "email", "businessType", "townState", "message"];
const empty: Values = { businessName: "", yourName: "", phone: "", email: "", businessType: "", townState: "", message: "" };

const required: Readonly<Partial<Record<Field, string>>> = {
  businessName: "Enter your business name",
  yourName: "Enter your name",
  phone: "Enter a phone number we can call",
  businessType: "Choose your type of business",
  townState: "Enter your town and state",
};

const check = (values: Values): Errors => {
  const errors: Partial<Record<Field, string>> = {};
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

export default function StockistForm(): ReactElement {
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"" | "sending" | "success" | "error">("");
  const form = useRef<HTMLFormElement>(null);

  const change = (field: Field, value: string): void => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setStatus("");
    const found = check(values);
    setErrors(found);
    const first = order.find((field) => found[field] !== undefined);
    if (first !== undefined) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();

      return;
    }
    setStatus("sending");
    const sent = await sendToWeb3Forms({
      subject: `Stockist enquiry: ${values.businessName.trim()}`,
      business_name: values.businessName.trim(),
      name: values.yourName.trim(),
      phone: values.phone.trim(),
      business_type: values.businessType,
      town_and_state: values.townState.trim(),
      ...(values.email.trim() !== "" ? { email: values.email.trim() } : {}),
      ...(values.message.trim() !== "" ? { message: values.message.trim() } : {}),
    });
    if (sent) {
      setStatus("success");
      setValues(empty);
    } else {
      setStatus("error");
    }
  };

  const describe = (field: Field): Readonly<{ "aria-invalid": boolean; "aria-describedby": string | undefined }> => ({
    "aria-invalid": errors[field] !== undefined,
    "aria-describedby": errors[field] !== undefined ? `stockist-${field}-error` : undefined,
  });

  const error = (field: Field): ReactElement | null => {
    const message = errors[field];

    return message === undefined ? null : <span className="stockist__error" id={`stockist-${field}-error`}>{message}</span>;
  };

  const text = (field: Field, label: string, type: "text" | "tel" | "email", autoComplete: string, optional = false): ReactElement => (
    <div className="stockist__field">
      <label htmlFor={`stockist-${field}`}>{label}{optional && <span className="stockist__optional"> (optional)</span>}</label>
      <input
        id={`stockist-${field}`}
        name={field}
        type={type}
        autoComplete={autoComplete}
        value={values[field]}
        onChange={(e) => { change(field, e.target.value) }}
        {...describe(field)}
      />
      {error(field)}
    </div>
  );

  return (
    <section className="stockist" aria-labelledby="stockist-heading">
      <h2 className="stockist__header" id="stockist-heading">Do you run a shop or supermarket?</h2>
      <p className="stockist__subHeader">
        Stock Charis products. Tell us about your business and we will contact you.
      </p>
      <form className="stockist__form" ref={form} noValidate onSubmit={(e) => { void handleSubmit(e) }}>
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
              onChange={(e) => { change("businessType", e.target.value) }}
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
            onChange={(e) => { change("message", e.target.value) }}
          ></textarea>
        </div>
        <button type="submit" className="stockist__button" disabled={status === "sending"}>
          {status === "sending" ? "Sending..." : "Send enquiry"}
        </button>
        <div aria-live="polite">
          {status === "success" && (
            <p className="stockist__status stockist__statusSuccess">
              Thank you. We will contact you soon.
            </p>
          )}
          {status === "error" && (
            <p className="stockist__status stockist__statusError">
              Something went wrong. Please try again, or email us directly at admin@foodsfromcharis.com.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
