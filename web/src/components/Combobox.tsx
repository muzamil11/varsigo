'use client';

import { Check, ChevronDown } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

import { INPUT_CLASS } from './Field';

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  /** Names the control when there is no visible <label htmlFor={id}>. */
  label?: string;
  placeholder?: string;
  containerClassName?: string;
  disabled?: boolean;
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  required?: boolean;
}

const SEARCH_THRESHOLD = 8;

/** Dropdown with type-to-filter. Short lists use a native <select>, which is
 *  the better control on phones; long ones become a searchable listbox. */
export function Combobox(props: ComboboxProps) {
  return props.options.length > SEARCH_THRESHOLD ? (
    <SearchableSelect {...props} />
  ) : (
    <NativeSelect {...props} />
  );
}

function NativeSelect({
  value,
  onChange,
  options,
  label,
  placeholder,
  containerClassName,
  required,
  ...rest
}: ComboboxProps) {
  const known = options.some((o) => o.value === value);
  return (
    <div className={`relative ${containerClassName ?? ''}`}>
      <select
        {...rest}
        aria-label={label}
        aria-required={required}
        value={known ? value : ''}
        onChange={(event) => onChange(event.target.value)}
        className={`${INPUT_CLASS} appearance-none truncate pr-10`}
      >
        {!known && (
          <option value="" disabled>
            {placeholder ?? 'Select…'}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={17}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}

function SearchableSelect({
  value,
  onChange,
  options,
  label,
  placeholder = 'Select…',
  containerClassName,
  disabled,
  id,
  required,
  ...aria
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const openList = () => {
    if (open || disabled) return;
    setQuery('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (option: ComboboxOption | undefined) => {
    if (!option) return;
    onChange(option.value);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => Math.min(filtered.length - 1, Math.max(0, i + step)));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      choose(filtered[active]);
    } else if (event.key === 'Escape' && open) {
      // Close the list only, not a dialog around it.
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${containerClassName ?? ''}`}
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <input
        {...aria}
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-label={label}
        aria-required={required}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        disabled={disabled}
        value={open ? query : (selected?.label ?? '')}
        placeholder={open ? (selected?.label ?? 'Type to filter…') : placeholder}
        onFocus={(event) => event.target.select()}
        onClick={openList}
        onChange={(event) => {
          if (!open) setOpen(true);
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className={`${INPUT_CLASS} truncate pr-10`}
      />
      <ChevronDown
        size={17}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
        aria-hidden
      />
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label ?? placeholder}
          className="absolute z-50 mt-1 max-h-64 w-full min-w-[12rem] overflow-y-auto rounded-control border border-line bg-card py-1 shadow-xl"
        >
          {filtered.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option.value === value}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(option)}
              className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-[0.9375rem] ${
                index === active ? 'bg-inset' : ''
              } ${option.value === value ? 'font-semibold text-link' : 'text-foreground'}`}
            >
              {option.label}
              {option.value === value && <Check size={15} className="shrink-0" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
      {open && filtered.length === 0 && (
        <p
          role="status"
          className="absolute z-50 mt-1 w-full rounded-control border border-line bg-card px-3 py-2.5 text-sm text-muted shadow-xl"
        >
          No matches
        </p>
      )}
    </div>
  );
}
