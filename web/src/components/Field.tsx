import React, { useId } from 'react';

export const INPUT_CLASS =
  'min-h-11 w-full rounded-control border border-control bg-card px-3 py-2 text-base text-foreground placeholder:text-muted aria-[invalid=true]:border-danger disabled:opacity-60';

interface ControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  required?: boolean;
}

interface FieldProps {
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  optional?: boolean;
  required?: boolean;
  className?: string;
  children: (props: ControlProps) => React.ReactNode;
}

/** After a failed submit, moves to the first field that needs fixing. */
export function focusFirstError(form: HTMLFormElement | null) {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus());
}

/** Label, control, hint and error, wired together for assistive tech:
 *  `<Field label="Title">{(p) => <input {...p} … />}</Field>` */
export function Field({ label, hint, error, optional, required, className, children }: FieldProps) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-foreground">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({
        id,
        ...(note ? { 'aria-describedby': `${id}-note` } : {}),
        ...(error ? { 'aria-invalid': true } : {}),
        ...(required ? { required: true } : {}),
      })}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
