'use client';

import { useState } from 'react';

export default function SeoToolNumber({ id, label, min = 0, max, step = 'any', value, onChange }: {
  id: string;
  label: string;
  min?: number;
  max: number;
  step?: number | 'any';
  value: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="calculator-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="calculator-number"
        type="number"
        inputMode={step === 1 ? 'numeric' : 'decimal'}
        min={min}
        max={max}
        step={step}
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          onChange(event.currentTarget.valueAsNumber);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
    </div>
  );
}
