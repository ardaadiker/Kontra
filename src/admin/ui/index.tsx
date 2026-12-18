import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import * as DialogP from '@radix-ui/react-dialog';
import * as PopoverP from '@radix-ui/react-popover';
import * as SwitchP from '@radix-ui/react-switch';
import * as TabsP from '@radix-ui/react-tabs';
import * as TooltipP from '@radix-ui/react-tooltip';
import { Check, ChevronDown, Loader2, Search, X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { cn } from '../lib/cn';
import { fold } from '../lib/tr';

// ---------------------------------------------------------------- Düğme
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium select-none ' +
    'transition-[transform,background-color,box-shadow,color,opacity] duration-200 ease-wso ' +
    'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg ' +
    '[&_svg]:size-[18px] [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
        secondary: 'bg-surface text-text border border-border-strong shadow-sm hover:bg-surface-hover',
        ghost: 'text-text-secondary hover:text-text hover:bg-surface-muted',
        danger: 'bg-danger-bg text-danger-fg hover:brightness-[0.97]',
      },
      size: { sm: 'h-9 px-4 text-[14px]', md: 'h-11 px-5 text-[15px]', lg: 'h-12 px-6 text-[15px]', icon: 'size-11', 'icon-sm': 'size-9' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { loading?: boolean };
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, loading, children, type = 'button', disabled, ...p }, ref) => (
  <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...p}>
    {loading && <Loader2 className="animate-spin" />}
    {children}
  </button>
));
Button.displayName = 'Button';

export const LinkButton = ({ className, variant, size, ...p }: React.AnchorHTMLAttributes<HTMLAnchorElement> & VariantProps<typeof buttonVariants>) => (
  <a className={cn(buttonVariants({ variant, size }), className)} {...p} />
);

// ---------------------------------------------------------------- Giriş alanları
const inputCls =
  'h-11 w-full min-w-0 rounded-full border border-border-strong bg-surface px-4 text-[15px] text-text shadow-[inset_0_1px_0_rgb(0_0_0/0.02)] ' +
  'placeholder:text-text-muted transition-[box-shadow,border-color] duration-200 ease-wso ' +
  'focus:outline-none focus:border-accent focus:ring-2 focus:ring-ring ' +
  'aria-[invalid=true]:border-danger-fg aria-[invalid=true]:focus:ring-danger-fg/30 ' +
  'disabled:cursor-not-allowed disabled:opacity-60 read-only:bg-surface-muted read-only:text-text-secondary';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(inputCls, className)} {...p} />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(inputCls, 'h-auto min-h-28 rounded-card px-4 py-3 leading-relaxed', className)} {...p} />
));
Textarea.displayName = 'Textarea';

export function Field({ label, hint, error, children, className, htmlFor }: { label?: React.ReactNode; hint?: React.ReactNode; error?: string; children: React.ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="px-1 text-[14px] font-medium">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="px-1 text-help text-danger-fg">
          {error}
        </p>
      ) : hint ? (
        <p className="px-1 text-help text-text-secondary">{hint}</p>
      ) : null}
    </div>
  );
}

/** Metin alanı + etiket + ipucu, tek satırda. */
export function TextField({ label, hint, value, onChange, placeholder, className, ...p }: { label: React.ReactNode; hint?: React.ReactNode; value: string; onChange: (v: string) => void; placeholder?: string; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const id = React.useId();
  return (
    <Field label={label} hint={hint} htmlFor={id} className={className}>
      <Input id={id} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} {...p} />
    </Field>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Ara…', className, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; autoFocus?: boolean }) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted" />
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-10" autoFocus={autoFocus} />
      {value && (
        <button aria-label="Aramayı temizle" onClick={() => onChange('')} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-text">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Rozet
const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-200 [&_svg]:size-3.5', {
  variants: {
    tone: {
      success: 'bg-success-bg text-success-fg',
      warning: 'bg-warning-bg text-warning-fg',
      danger: 'bg-danger-bg text-danger-fg',
      info: 'bg-info-bg text-info-fg',
      neutral: 'bg-neutral-bg text-neutral-fg',
    },
  },
  defaultVariants: { tone: 'neutral' },
});
export const Badge = ({ tone, className, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) => <span className={cn(badgeVariants({ tone }), className)} {...p} />;

// ---------------------------------------------------------------- Kart
export const Card = ({ className, interactive, ...p }: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) => (
  <div className={cn('min-w-0 rounded-card border border-border bg-surface shadow-card', interactive && 'transition-[transform,box-shadow] duration-200 ease-wso hover:-translate-y-px hover:shadow-card-hover', className)} {...p} />
);

export function Section({ title, description, actions, children, className, id }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <Card className={cn('p-6', className)} id={id}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-help text-text-secondary">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </Card>
  );
}

// ---------------------------------------------------------------- Sayfa başlığı
export function PageHeader({ title, description, actions, back }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; back?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-semibold sm:text-[30px]">{title}</h1>
          {description && <p className="mt-1 max-w-3xl text-[15.5px] text-text-secondary">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Anahtar
export const Switch = ({ className, ...p }: React.ComponentProps<typeof SwitchP.Root>) => (
  <SwitchP.Root
    className={cn('relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-border-strong transition-colors duration-200 ease-wso data-[state=checked]:bg-success-fg disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    {...p}
  >
    <SwitchP.Thumb className="block size-6 translate-x-0.5 rounded-full bg-surface shadow-sm transition-transform duration-200 ease-wso data-[state=checked]:translate-x-[22px]" />
  </SwitchP.Root>
);

export function SwitchRow({ label, description, checked, onChange }: { label: React.ReactNode; description?: React.ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  const id = React.useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <div className="text-[15px] font-medium">{label}</div>
        {description && <div className="text-[13.5px] text-text-secondary">{description}</div>}
      </label>
      <div className="flex shrink-0 items-center gap-2">
        <span className={cn('text-[13px] font-medium', checked ? 'text-success-fg' : 'text-text-muted')}>{checked ? 'Açık' : 'Kapalı'}</span>
        <Switch id={id} checked={checked} onCheckedChange={onChange} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Hap seçici (segment)
export function Segmented<T extends string>({ value, onChange, options, label, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode; icon?: React.ReactNode }[]; label?: string; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface-muted p-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium text-text-secondary transition duration-200 ease-wso hover:text-text [&_svg]:size-4',
            size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-9 px-4 text-[14px]',
            value === o.value && 'bg-surface text-text shadow-sm',
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Aynı içeriğin biçimi (dil gibi) için siyah seçili hap. */
export function PillPicker<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-10 rounded-full px-5 text-[14px] font-medium transition duration-200 ease-wso',
            value === o.value ? 'bg-primary text-primary-foreground' : 'border border-border bg-surface text-text-secondary hover:text-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Sekmeler
export const Tabs = TabsP.Root;
export const TabsList = ({ className, ...p }: React.ComponentProps<typeof TabsP.List>) => (
  <TabsP.List className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface-muted p-1 [scrollbar-width:none]', className)} {...p} />
);
export const TabsTrigger = ({ className, ...p }: React.ComponentProps<typeof TabsP.Trigger>) => (
  <TabsP.Trigger
    className={cn('relative h-9 shrink-0 rounded-full px-4 text-[14px] font-medium text-text-secondary transition duration-200 ease-wso hover:text-text data-[state=active]:bg-surface data-[state=active]:text-text data-[state=active]:shadow-sm', className)}
    {...p}
  />
);
export const TabsContent = ({ className, ...p }: React.ComponentProps<typeof TabsP.Content>) => <TabsP.Content className={cn('mt-6 animate-rise focus-visible:outline-none', className)} {...p} />;

// ---------------------------------------------------------------- İpucu
export const TooltipProvider = TooltipP.Provider;
export function Tip({ label, children, side = 'top' }: { label: React.ReactNode; children: React.ReactElement; side?: 'top' | 'right' | 'bottom' | 'left' }) {
  return (
    <TooltipP.Root delayDuration={250}>
      <TooltipP.Trigger asChild>{children}</TooltipP.Trigger>
      <TooltipP.Portal>
        <TooltipP.Content side={side} sideOffset={8} className="z-50 rounded-lg bg-primary px-2.5 py-1.5 text-[13px] font-medium text-primary-foreground shadow-pop data-[state=delayed-open]:animate-fade">
          {label}
        </TooltipP.Content>
      </TooltipP.Portal>
    </TooltipP.Root>
  );
}

// ---------------------------------------------------------------- Diyalog ve çekmece
export function Dialog({ open, onOpenChange, title, description, children, footer, wide }: { open: boolean; onOpenChange: (v: boolean) => void; title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  return (
    <DialogP.Root open={open} onOpenChange={onOpenChange}>
      <DialogP.Portal>
        <DialogP.Overlay className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] data-[state=open]:animate-fade" />
        <DialogP.Content
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-48px)] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-card bg-surface shadow-pop data-[state=open]:animate-pop focus:outline-none',
            wide ? 'max-w-4xl' : 'max-w-lg',
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-5">
            <div className="min-w-0">
              <DialogP.Title className="text-[18px] font-semibold">{title}</DialogP.Title>
              {description ? <DialogP.Description className="mt-1 text-help text-text-secondary">{description}</DialogP.Description> : <DialogP.Description className="sr-only">{String(title)}</DialogP.Description>}
            </div>
            <DialogP.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Kapat">
                <X />
              </Button>
            </DialogP.Close>
          </div>
          {children && <div className="min-h-0 overflow-y-auto px-6 py-5">{children}</div>}
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-hairline px-6 py-4">{footer}</div>}
        </DialogP.Content>
      </DialogP.Portal>
    </DialogP.Root>
  );
}

type ConfirmOpts = { title: string; description?: React.ReactNode; confirm: string; cancel?: string; tone?: 'danger' | 'primary'; extra?: { label: string; value: string } };
type ConfirmState = ConfirmOpts & { resolve: (v: boolean | string) => void };
const ConfirmCtx = React.createContext<(o: ConfirmOpts) => Promise<boolean | string>>(async () => false);
export const useConfirm = () => React.useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [st, setSt] = React.useState<ConfirmState | null>(null);
  const ask = React.useCallback((o: ConfirmOpts) => new Promise<boolean | string>((resolve) => setSt({ ...o, resolve })), []);
  const close = (v: boolean | string) => {
    st?.resolve(v);
    setSt(null);
  };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Dialog
        open={!!st}
        onOpenChange={(o) => !o && close(false)}
        title={st?.title}
        description={st?.description}
        footer={
          st && (
            <>
              <Button variant="secondary" onClick={() => close(false)}>
                {st.cancel || 'Vazgeç'}
              </Button>
              {st.extra && (
                <Button variant="secondary" onClick={() => close(st.extra!.value)}>
                  {st.extra.label}
                </Button>
              )}
              <Button variant={st.tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)} autoFocus>
                {st.confirm}
              </Button>
            </>
          )
        }
      />
    </ConfirmCtx.Provider>
  );
}

// ---------------------------------------------------------------- Seçici (Combobox)
export type Option = { value: string; label: string; hint?: string; disabled?: boolean };
export function Combobox({ value, onChange, options, placeholder = 'Seçin', searchPlaceholder = 'Ara…', className, id }: { value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; searchPlaceholder?: string; className?: string; id?: string }) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState('');
  const [hi, setHi] = React.useState(0);
  const list = React.useMemo(() => (q ? options.filter((o) => fold(o.label + ' ' + (o.hint || '')).includes(fold(q))) : options), [q, options]);
  const sel = options.find((o) => o.value === value);
  React.useEffect(() => {
    if (open) setHi(Math.max(0, list.findIndex((o) => o.value === value)));
  }, [open]); // eslint-disable-line
  const pick = (o: Option) => {
    if (o.disabled) return;
    onChange(o.value);
    setOpen(false);
    setQ('');
  };
  return (
    <PopoverP.Root open={open} onOpenChange={setOpen}>
      <PopoverP.Trigger asChild>
        <button id={id} type="button" className={cn('flex h-11 w-full min-w-0 items-center rounded-full border border-border-strong bg-surface pr-3 pl-4 text-left text-[15px] focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none', className)}>
          <span className={cn('min-w-0 flex-1 truncate', !sel && 'text-text-muted')}>{sel?.label || placeholder}</span>
          <ChevronDown className="size-4 shrink-0 text-text-muted" />
        </button>
      </PopoverP.Trigger>
      <PopoverP.Portal>
        <PopoverP.Content
          align="start"
          sideOffset={6}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-56 overflow-hidden rounded-2xl border border-border bg-surface shadow-pop data-[state=open]:animate-fade"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') (e.preventDefault(), setHi((h) => Math.min(list.length - 1, h + 1)));
            if (e.key === 'ArrowUp') (e.preventDefault(), setHi((h) => Math.max(0, h - 1)));
            if (e.key === 'Home') setHi(0);
            if (e.key === 'End') setHi(list.length - 1);
            if (e.key === 'Enter' && list[hi]) (e.preventDefault(), pick(list[hi]));
          }}
        >
          {options.length > 6 && (
            <div className="border-b border-hairline p-2">
              <input autoFocus value={q} onChange={(e) => (setQ(e.target.value), setHi(0))} placeholder={searchPlaceholder} className="h-10 w-full rounded-full bg-surface-muted px-4 text-[14px] outline-none placeholder:text-text-muted" />
            </div>
          )}
          <div role="listbox" className="max-h-72 overflow-y-auto p-1">
            {list.length === 0 && <div className="px-3 py-6 text-center text-[14px] text-text-muted">Sonuç yok</div>}
            {list.map((o, i) => (
              <div
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                aria-disabled={o.disabled}
                onMouseEnter={() => setHi(i)}
                onClick={() => pick(o)}
                className={cn('flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px]', i === hi && 'bg-surface-muted', o.disabled && 'cursor-default opacity-50')}
              >
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.hint && <span className="shrink-0 font-mono text-[12px] text-text-muted">{o.hint}</span>}
                {o.value === value && <Check className="size-4 shrink-0 text-accent" />}
              </div>
            ))}
          </div>
        </PopoverP.Content>
      </PopoverP.Portal>
    </PopoverP.Root>
  );
}

export const Popover = PopoverP.Root;
export const PopoverTrigger = PopoverP.Trigger;
export const PopoverContent = ({ className, ...p }: React.ComponentProps<typeof PopoverP.Content>) => (
  <PopoverP.Portal>
    <PopoverP.Content sideOffset={6} className={cn('z-50 rounded-2xl border border-border bg-surface p-1 shadow-pop data-[state=open]:animate-pop focus:outline-none', className)} {...p} />
  </PopoverP.Portal>
);
export const PopoverClose = PopoverP.Close;

export function MenuItem({ icon, children, onClick, hint, tone }: { icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void; hint?: string; tone?: 'danger' }) {
  return (
    <PopoverP.Close asChild>
      <button onClick={onClick} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none [&_svg]:size-[18px] [&_svg]:shrink-0', tone === 'danger' ? 'text-danger-fg' : 'text-text')}>
        {icon && <span className={tone === 'danger' ? '' : 'text-text-secondary'}>{icon}</span>}
        <span className="flex-1">{children}</span>
        {hint && <span className="text-[12px] text-text-muted">{hint}</span>}
      </button>
    </PopoverP.Close>
  );
}

// ---------------------------------------------------------------- Boş durum, iskelet
export function EmptyState({ icon, title, description, action }: { icon: React.ReactNode; title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface-muted text-text-secondary [&_svg]:size-6">{icon}</div>
      <div className="text-[16px] font-semibold">{title}</div>
      {description && <p className="mt-1 max-w-sm text-[14.5px] text-text-secondary">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn('animate-shimmer rounded-full bg-[linear-gradient(90deg,var(--wso-surface-muted)_0%,var(--wso-surface-hover)_50%,var(--wso-surface-muted)_100%)] bg-[length:800px_100%]', className)} />
);

export const Kbd = ({ children }: { children: React.ReactNode }) => <kbd className="rounded-md bg-surface-muted px-1.5 py-0.5 font-sans text-[11.5px] text-text-secondary">{children}</kbd>;

// ---------------------------------------------------------------- Bildirim (toast)
type Toast = { id: number; tone: 'success' | 'danger' | 'info'; text: string; action?: { label: string; run: () => void } };
const ToastCtx = React.createContext<(t: Omit<Toast, 'id'>) => void>(() => {});
export const useToast = () => React.useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = React.useState<Toast[]>([]);
  const push = React.useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-3), { ...t, id }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.tone === 'danger' ? 9000 : t.action ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-[104px] z-[60] flex w-[min(420px,calc(100vw-32px))] flex-col gap-2">
        {list.map((t) => (
          <div key={t.id} className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-pop animate-up">
            <span className={cn('mt-0.5 [&_svg]:size-5', t.tone === 'success' ? 'text-success-fg' : t.tone === 'danger' ? 'text-danger-fg' : 'text-info-fg')}>
              {t.tone === 'success' ? <CheckCircle2 /> : t.tone === 'danger' ? <AlertTriangle /> : <Info />}
            </span>
            <p className="min-w-0 flex-1 text-[14.5px]">{t.text}</p>
            {t.action && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  t.action!.run();
                  setList((l) => l.filter((x) => x.id !== t.id));
                }}
              >
                {t.action.label}
              </Button>
            )}
            <button aria-label="Kapat" onClick={() => setList((l) => l.filter((x) => x.id !== t.id))} className="text-text-muted hover:text-text">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------------------------------------------------------------- Uyarı bandı
export function Notice({ tone = 'info', icon, title, children, action }: { tone?: 'info' | 'warning' | 'success' | 'danger' | 'neutral'; icon?: React.ReactNode; title?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  const cls = { info: 'bg-info-bg text-info-fg', warning: 'bg-warning-bg text-warning-fg', success: 'bg-success-bg text-success-fg', danger: 'bg-danger-bg text-danger-fg', neutral: 'bg-neutral-bg text-neutral-fg' }[tone];
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-5 py-4', cls)}>
      {icon && <span className="shrink-0 [&_svg]:size-5">{icon}</span>}
      <div className="min-w-0 flex-1 basis-64 text-[14.5px]">
        {title && <div className="font-semibold">{title}</div>}
        {children && <div className="opacity-90">{children}</div>}
      </div>
      {action}
    </div>
  );
}
