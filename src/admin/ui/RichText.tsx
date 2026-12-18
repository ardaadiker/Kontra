// Biçimli metin kutusu: Word'deki gibi seçip "Kalın", "İtalik", "Üstünü çiz" ya da "Bağlantı" denir.
// Kullanıcı hiçbir işaret (**, ~~) görmez; kayıtta site.json için işarete, çalışmalar için sade HTML'e çevrilir.
import * as React from 'react';
import { Bold, Hash, Italic, Link2, Strikethrough, Unlink } from 'lucide-react';
import { cn } from '../lib/cn';
import { editorToHtml, editorToMd, htmlToEditor, mdToHtml } from '../lib/md';
import { TOKENS } from '../../lib/text';
import { Button, Field, Input, Popover, PopoverContent, PopoverTrigger, Tip, MenuItem } from './index';

type Props = {
  value: string;
  onChange: (v: string) => void;
  mode?: 'md' | 'html';
  multiline?: boolean;
  placeholder?: string;
  tokens?: boolean;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  size?: 'md' | 'lg' | 'sm';
  className?: string;
  strikeLabel?: string;
};

let cssInit = false;

export function RichText({ value, onChange, mode = 'md', multiline = true, placeholder, tokens, label, hint, size = 'md', className, strikeLabel = 'Üstünü çiz' }: Props) {
  const ref = React.useRef<HTMLDivElement>(null);
  const last = React.useRef<string | null>(null);
  const saved = React.useRef<Range | null>(null);
  const [active, setActive] = React.useState({ bold: false, italic: false, strike: false });
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [href, setHref] = React.useState('');
  const id = React.useId();

  const render = (v: string) => (mode === 'md' ? mdToHtml(v) : htmlToEditor(v));

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (last.current === value) return;
    el.innerHTML = render(value || '');
    last.current = value;
  }, [value, mode]); // eslint-disable-line

  const emit = () => {
    const el = ref.current!;
    const out = mode === 'md' ? editorToMd(el) : editorToHtml(el);
    if (!el.textContent) el.innerHTML = '';
    last.current = out;
    onChange(out);
  };

  const refresh = () => {
    if (!ref.current?.contains(document.getSelection()?.anchorNode || null)) return;
    setActive({ bold: document.queryCommandState('bold'), italic: document.queryCommandState('italic'), strike: document.queryCommandState('strikeThrough') });
  };
  React.useEffect(() => {
    document.addEventListener('selectionchange', refresh);
    return () => document.removeEventListener('selectionchange', refresh);
  }, []); // eslint-disable-line

  const cmd = (name: string, arg?: string) => {
    if (!cssInit) {
      document.execCommand('styleWithCSS', false, 'false');
      cssInit = true;
    }
    ref.current?.focus();
    if (saved.current) {
      const sel = document.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(saved.current);
      saved.current = null;
    }
    document.execCommand(name, false, arg);
    emit();
    refresh();
  };

  const keepSelection = () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) saved.current = sel.getRangeAt(0).cloneRange();
  };

  const applyLink = () => {
    let url = href.trim();
    if (!url) return setLinkOpen(false);
    if (!/^(https?:|mailto:|\/|#)/i.test(url)) url = url.includes('@') ? `mailto:${url}` : `https://${url}`;
    const range = saved.current;
    if (range && range.collapsed) {
      const esc = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      cmd('insertHTML', `<a href="${esc}">${esc}</a>&nbsp;`);
    } else cmd('createLink', url);
    setLinkOpen(false);
    setHref('');
  };

  const tool = 'h-9 min-w-9 rounded-full px-2.5 text-[13.5px] font-medium text-text-secondary hover:bg-surface hover:text-text inline-flex items-center gap-1.5 [&_svg]:size-4 transition-colors';
  const on = 'bg-surface text-text shadow-sm';

  const box = (
    <div className={cn('min-w-0 overflow-hidden rounded-[22px] border border-border-strong bg-surface transition-[box-shadow,border-color] duration-200 focus-within:border-accent focus-within:ring-2 focus-within:ring-ring', className)}>
      <div className="flex flex-wrap items-center gap-0.5 border-b border-hairline bg-surface-muted/60 px-1.5 py-1" onMouseDown={(e) => e.target instanceof HTMLButtonElement && e.preventDefault()}>
        <Tip label="Kalın (Ctrl B)">
          <button type="button" aria-label="Kalın" aria-pressed={active.bold} className={cn(tool, active.bold && on)} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('bold')}>
            <Bold />
          </button>
        </Tip>
        <Tip label="İtalik (Ctrl I)">
          <button type="button" aria-label="İtalik" aria-pressed={active.italic} className={cn(tool, active.italic && on)} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('italic')}>
            <Italic />
          </button>
        </Tip>
        <Tip label="Kontra'nın kırmızı çizgisi">
          <button type="button" aria-pressed={active.strike} className={cn(tool, active.strike && on)} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('strikeThrough')}>
            <Strikethrough className="text-kontra" />
            <span className="hidden sm:inline">{strikeLabel}</span>
          </button>
        </Tip>
        <span className="mx-1 h-5 w-px bg-border-strong" />
        <Popover open={linkOpen} onOpenChange={(o) => (o ? keepSelection() : null, setLinkOpen(o))}>
          <PopoverTrigger asChild>
            <button type="button" className={tool} onMouseDown={(e) => (e.preventDefault(), keepSelection())}>
              <Link2 />
              <span className="hidden sm:inline">Bağlantı</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-4" align="start">
            <Field label="Bağlantı adresi" hint="Önce metinde bağlantı olacak sözcükleri seçin.">
              <Input autoFocus value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://…" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), applyLink())} />
            </Field>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setLinkOpen(false)}>
                Vazgeç
              </Button>
              <Button size="sm" onClick={applyLink}>
                Ekle
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        <Tip label="Bağlantıyı kaldır">
          <button type="button" aria-label="Bağlantıyı kaldır" className={tool} onMouseDown={(e) => e.preventDefault()} onClick={() => cmd('unlink')}>
            <Unlink />
          </button>
        </Tip>
        {tokens && (
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className={cn(tool, 'ml-auto')} onMouseDown={(e) => (e.preventDefault(), keepSelection())}>
                <Hash />
                <span>Güncel sayı ekle</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72">
              <div className="px-3 pt-2 pb-1 text-[12.5px] text-text-muted">Sitede her zaman güncel sayıyla görünür.</div>
              {Object.entries(TOKENS).map(([k, l]) => (
                <MenuItem key={k} hint={`{${k}}`} onClick={() => cmd('insertText', `{${k}}`)}>
                  {l}
                </MenuItem>
              ))}
            </PopoverContent>
          </Popover>
        )}
      </div>
      <div
        ref={ref}
        id={id}
        role="textbox"
        aria-multiline={multiline}
        aria-label={typeof label === 'string' ? label : undefined}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        className={cn('rt px-4 text-text', size === 'lg' ? 'min-h-32 py-3.5 text-[16px] leading-relaxed' : size === 'sm' ? 'min-h-11 py-2.5 text-[15px]' : multiline ? 'min-h-20 py-3 text-[15px] leading-relaxed' : 'min-h-11 py-2.5 text-[15px]')}
        onInput={emit}
        onBlur={emit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (multiline) document.execCommand('insertLineBreak');
            emit();
          }
        }}
        onPaste={(e) => {
          e.preventDefault();
          let t = e.clipboardData.getData('text/plain');
          if (!multiline) t = t.replace(/\s*\n\s*/g, ' ');
          document.execCommand('insertText', false, t);
        }}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  );

  if (!label && !hint) return box;
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      {box}
    </Field>
  );
}
