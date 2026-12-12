import type { InputHTMLAttributes, SelectHTMLAttributes } from 'react';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
}

/** Labelled text input. Set `inputMode`/`type` at the call site. */
export function Field({ label, id, ...rest }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block">
        <span className="eyebrow text-ink-soft">{label}</span>
      </label>
      <input id={id} className="field-input" {...rest} />
    </div>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  id: string;
  children: React.ReactNode;
}

export function SelectField({ label, id, children, ...rest }: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block">
        <span className="eyebrow text-ink-soft">{label}</span>
      </label>
      <select id={id} className="field-input" {...rest}>
        {children}
      </select>
    </div>
  );
}
