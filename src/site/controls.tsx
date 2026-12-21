'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, TriangleAlert } from 'lucide-react';

export function Fader({
  label,
  value,
  range,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  range: readonly [number, number, number];
  unit?: string;
  onChange: (value: number) => void;
}) {
  const [low, high, step] = range;
  return (
    <label className="fader">
      <span>{label}</span>
      <output>
        {value}
        {unit}
      </output>
      <input
        type="range"
        min={low}
        max={high}
        step={step}
        value={value}
        aria-valuetext={`${value}${unit}`}
        style={{ '--at': (value - low) / (high - low) } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function Switch<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  /** An option with an icon shows only that, and its label becomes its name. */
  options: readonly { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const at = options.findIndex((option) => option.value === value);
  return (
    <div
      className="switch"
      role="group"
      aria-label={label}
      data-none={at < 0}
      style={{ '--count': options.length, '--at': Math.max(at, 0) } as CSSProperties}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          aria-label={option.icon ? option.label : undefined}
          data-tip={option.icon ? option.label : undefined}
          onClick={() => onChange(option.value)}
        >
          {option.icon ?? option.label}
        </button>
      ))}
    </div>
  );
}

export function Well({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="well">
      <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
      <span>{label}</span>
    </label>
  );
}

/** A key that does something and says how it went: its icon turns into a check, or a warning if it failed. */
export function DoKey({
  icon,
  children,
  act,
  done,
  failed,
  main,
  small,
  tip,
}: {
  icon: ReactNode;
  children?: ReactNode;
  act: () => Promise<void>;
  /** What a screen reader hears. */
  done: string;
  failed: string;
  main?: boolean;
  small?: boolean;
  /** The name of a key that shows only an icon. */
  tip?: string;
}) {
  const [state, setState] = useState<'rest' | 'busy' | 'done' | 'failed'>('rest');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = async () => {
    window.clearTimeout(timer.current);
    setState('busy');
    try {
      await act();
      setState('done');
    } catch {
      setState('failed');
    }
    timer.current = window.setTimeout(() => setState('rest'), 1600);
  };

  return (
    <>
      <button
        type="button"
        className="key"
        data-main={main}
        data-size={small ? 'small' : undefined}
        data-tip={tip}
        aria-label={tip}
        aria-busy={state === 'busy'}
        disabled={state === 'busy'}
        onClick={press}
      >
        <span className="key-icon" key={state === 'busy' ? 'rest' : state}>
          {state === 'done' ? <Check aria-hidden /> : state === 'failed' ? <TriangleAlert aria-hidden /> : icon}
        </span>
        {children}
      </button>
      <span className="sr" role="status">
        {state === 'done' ? done : state === 'failed' ? failed : ''}
      </span>
    </>
  );
}
