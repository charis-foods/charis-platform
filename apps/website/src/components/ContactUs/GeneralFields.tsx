import type { ReactElement } from "react";
import { z } from "zod";
import Field from "./Field";

export type GeneralField = "fullName" | "email" | "subject" | "message";
export type GeneralValues = Readonly<Record<GeneralField, string>>;
export type GeneralErrors = Readonly<Partial<Record<GeneralField, string>>>;

const order: readonly GeneralField[] = ["fullName", "email", "subject", "message"];

export const emptyGeneral: GeneralValues = { fullName: "", email: "", subject: "", message: "" };

export const checkGeneral = (values: GeneralValues): GeneralErrors => {
  const errors: Partial<Record<GeneralField, string>> = {};
  if (values.fullName.trim() === "") errors.fullName = "Enter your full name";
  const email = values.email.trim();
  if (email === "") errors.email = "Enter your email address";
  else if (!z.email().safeParse(email).success) errors.email = "Enter a valid email address";
  if (values.message.trim() === "") errors.message = "Enter your message";

  return errors;
};

export const firstGeneralError = (errors: GeneralErrors): GeneralField | undefined => order.find((field) => errors[field] !== undefined);

export const generalMessage = (values: GeneralValues): Readonly<Record<string, string>> => ({
  name: values.fullName,
  email: values.email.trim(),
  subject: values.subject || "New message from Charis Foods website",
  message: values.message,
});

type Props = Readonly<{
  values: GeneralValues;
  errors: GeneralErrors;
  onChange: (field: GeneralField, value: string) => void;
}>;

export default function GeneralFields({ values, errors, onChange }: Props): ReactElement {
  const text = (field: GeneralField, label: string, type: "text" | "email" | "multiline", autoComplete: string, optional = false): ReactElement => (
    <Field
      id={`contact-${field}`}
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
        {text("fullName", "Full name", "text", "name")}
        {text("email", "Email", "email", "email")}
      </div>
      {text("subject", "Subject", "text", "off", true)}
      {text("message", "Message", "multiline", "off")}
    </div>
  );
}
