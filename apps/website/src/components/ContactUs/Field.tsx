import type { ReactElement } from "react";

type Described = Readonly<{ "aria-invalid": boolean; "aria-describedby": string | undefined }>;

export const describe = (id: string, error: string | undefined): Described => ({
  "aria-invalid": error !== undefined,
  "aria-describedby": error !== undefined ? `${id}-error` : undefined,
});

export const FieldError = ({ id, error }: Readonly<{ id: string; error: string | undefined }>): ReactElement | null =>
  error === undefined ? null : <span className="contact__error" id={`${id}-error`}>{error}</span>;

export const FieldLabel = ({ id, label, optional = false }: Readonly<{ id: string; label: string; optional?: boolean }>): ReactElement => (
  <label htmlFor={id}>{label}{optional && <span className="contact__optional"> (optional)</span>}</label>
);

type Props = Readonly<{
  id: string;
  name: string;
  label: string;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
  type?: "text" | "tel" | "email" | "multiline";
  autoComplete?: string;
  optional?: boolean;
}>;

export default function Field({ id, name, label, value, error, onChange, type = "text", autoComplete, optional = false }: Props): ReactElement {
  return (
    <div className="contact__field">
      <FieldLabel id={id} label={label} optional={optional} />
      {type === "multiline" ? (
        <textarea id={id} name={name} rows={5} value={value} onChange={(e) => { onChange(e.target.value) }} {...describe(id, error)}></textarea>
      ) : (
        <input id={id} name={name} type={type} autoComplete={autoComplete} value={value} onChange={(e) => { onChange(e.target.value) }} {...describe(id, error)} />
      )}
      <FieldError id={id} error={error} />
    </div>
  );
}
