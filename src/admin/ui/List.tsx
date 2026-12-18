// Sıralı listeler (kayan sözler, sloganlar, görevler, katkıda bulunanlar…) için düzenleyici.
import * as React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button, Field, Input, Tip } from './index';
import { cn } from '../lib/cn';

type ListProps<T> = {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  items: T[];
  onChange: (v: T[]) => void;
  render: (item: T, set: (v: T) => void, i: number) => React.ReactNode;
  make: () => T;
  addLabel?: string;
  numbered?: boolean;
  compact?: boolean;
  hideAdd?: boolean;
};

export function ListField<T>({ label, hint, items, onChange, render, make, addLabel = 'Ekle', numbered, compact, hideAdd }: ListProps<T>) {
  const move = (i: number, d: number) => {
    const n = [...items];
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    onChange(n);
  };
  const body = (
    <div className="flex flex-col gap-2">
      {items.map((it, i) => (
        <div key={i} className={cn('flex items-start gap-2', !compact && 'rounded-2xl border border-hairline p-2')}>
          {numbered && <span className="mt-3 w-6 shrink-0 text-right text-[13px] tabular-nums text-text-muted">{i + 1}.</span>}
          <div className="min-w-0 flex-1">{render(it, (v) => onChange(items.map((x, j) => (j === i ? v : x))), i)}</div>
          <div className="flex shrink-0 items-center gap-0.5 pt-1">
            <Tip label="Yukarı taşı">
              <Button variant="ghost" size="icon-sm" aria-label="Yukarı taşı" disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp />
              </Button>
            </Tip>
            <Tip label="Aşağı taşı">
              <Button variant="ghost" size="icon-sm" aria-label="Aşağı taşı" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown />
              </Button>
            </Tip>
            <Tip label="Kaldır">
              <Button variant="ghost" size="icon-sm" aria-label="Kaldır" className="hover:text-danger-fg" onClick={() => onChange(items.filter((_, j) => j !== i))}>
                <Trash2 />
              </Button>
            </Tip>
          </div>
        </div>
      ))}
      <div className={hideAdd ? 'hidden' : ''}>
        <Button variant="secondary" size="sm" onClick={() => onChange([...items, make()])}>
          <Plus />
          {addLabel}
        </Button>
      </div>
    </div>
  );
  if (!label) return body;
  return (
    <Field label={label} hint={hint}>
      {body}
    </Field>
  );
}

/** Kısa metinlerden oluşan liste. */
export function StringList({ label, hint, items, onChange, placeholder, addLabel, numbered }: { label?: React.ReactNode; hint?: React.ReactNode; items: string[]; onChange: (v: string[]) => void; placeholder?: string; addLabel?: string; numbered?: boolean }) {
  return (
    <ListField
      label={label}
      hint={hint}
      items={items}
      onChange={onChange}
      compact
      numbered={numbered}
      addLabel={addLabel}
      make={() => ''}
      render={(v, set) => <Input value={v} placeholder={placeholder} onChange={(e) => set(e.target.value)} />}
    />
  );
}
