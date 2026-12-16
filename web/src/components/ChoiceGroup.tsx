import React, { useId } from 'react';

interface ChoiceGroupProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; detail?: string }[];
}

/** One choice from two or three, as radio buttons with a full-width target. */
export function ChoiceGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceGroupProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-foreground">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-control border px-3.5 py-2.5 ${
              option.value === value ? 'border-accent bg-accent-soft' : 'border-control bg-card hover:bg-inset'
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="mt-1 h-4 w-4 accent-accent"
            />
            <span>
              <span className="block font-semibold text-foreground">{option.label}</span>
              {option.detail && (
                <span className="block text-sm leading-5 text-muted">{option.detail}</span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
