import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'bg-sky-700 hover:bg-sky-800 text-white border border-transparent dark:bg-sky-600 dark:hover:bg-sky-500',
    teal: 'bg-teal-600 hover:bg-teal-700 text-white border border-transparent',
    secondary:
      'bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 dark:border-slate-600',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white border border-transparent',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-700 dark:hover:bg-slate-800 dark:text-slate-200 border border-transparent',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-lg',
    lg: 'px-5 py-3 text-base rounded-xl',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/95 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({ children, variant = 'neutral', className = '' }) {
  const styles = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600',
    blue: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
    teal: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-800',
    amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
    danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
}

export function StatCard({ label, value, helper, icon: Icon, badge, accent = 'sky' }) {
  const accents = {
    sky: 'bg-sky-50 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300',
    teal: 'bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300',
    amber: 'bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300',
    rose: 'bg-rose-50 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300',
  };
  return (
    <Card className="flex flex-col gap-2.5 hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
        {Icon && (
          <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${accents[accent] || accents.sky}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight font-['Manrope','Inter',sans-serif]">{value}</span>
        {badge}
      </div>
      {helper && <p className="text-xs text-slate-500 dark:text-slate-400">{helper}</p>}
    </Card>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40">
      {Icon && <Icon className="h-9 w-9 text-slate-400 mb-3" />}
      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h4>
      {description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = 'h-5 w-full' }) {
  return <div className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-700 ${className}`} />;
}

export function Input({ label, error, className = '', id, ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20 ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

export function Select({ label, options = [], className = '', id, ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20 ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-3xl', children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', variant = 'danger', onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function BarTrendChart({ items = [], valueKey = 'value', labelKey = 'label', max = null, unit = '', colorClass = 'bg-sky-600 dark:bg-sky-400' }) {
  if (!items.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">No recorded entries yet.</p>;
  }
  const computedMax = max ?? Math.max(...items.map((i) => Number(i[valueKey]) || 0), 1);
  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const val = Number(item[valueKey]) || 0;
        const pct = Math.min(100, Math.max(2, (val / computedMax) * 100));
        return (
          <div key={`${item[labelKey]}-${idx}`} className="flex items-center gap-3 text-sm">
            <span className="w-20 shrink-0 text-xs text-slate-500 dark:text-slate-400 truncate">{item[labelKey]}</span>
            <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
              <div className={`h-full rounded-full transition-all ${colorClass}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="w-14 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-slate-200">
              {val}
              {unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ColumnBarChart({ items = [], height = 160, unit = '', barClass = 'bg-sky-700 dark:bg-sky-500' }) {
  if (!items.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">No recorded activity in this range.</p>;
  }
  const maxVal = Math.max(...items.map((i) => Number(i.value) || 0), 1);
  return (
    <div className="flex items-end justify-between gap-2 pt-4" style={{ height }}>
      {items.map((item, idx) => {
        const val = Number(item.value) || 0;
        const pct = val > 0 ? Math.max(10, Math.round((val / maxVal) * 100)) : 4;
        return (
          <div key={`${item.label}-${idx}`} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0 group">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {val}
              {unit}
            </span>
            <div className="w-full max-w-10 rounded-t-md bg-slate-100 dark:bg-slate-700/60 h-[75%] flex items-end overflow-hidden">
              <div
                className={`w-full rounded-t-md transition-all ${val > 0 ? barClass : 'bg-slate-200 dark:bg-slate-700'}`}
                style={{ height: `${pct}%` }}
                title={`${item.label}: ${val}${unit}`}
              />
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function SvgLineChart({ series = [], labels = [], max = 10, height = 170 }) {
  if (!labels.length || !series.some((s) => s.values?.some((v) => v !== null && v !== undefined))) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">No trend records available yet.</p>;
  }
  const w = 560;
  const h = height;
  const padX = 28;
  const padY = 18;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const denom = Math.max(1, labels.length - 1);

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[320px] h-auto" role="img" aria-label="Trend line chart">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={padX} x2={w - padX} y1={y} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-700" strokeDasharray="3 3" />
              <text x={2} y={y + 3} fontSize="10" className="fill-slate-400">
                {Math.round(max * t)}
              </text>
            </g>
          );
        })}

        {series.map((s) => {
          const pts = s.values
            .map((v, i) => (v === null || v === undefined ? null : { x: padX + (i / denom) * innerW, y: padY + innerH * (1 - Math.min(max, Math.max(0, v)) / max), v }))
            .filter(Boolean);
          if (!pts.length) return null;
          const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
          return (
            <g key={s.name}>
              <path d={d} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              {pts.map((p, idx) => (
                <circle key={idx} cx={p.x} cy={p.y} r="3.5" fill={s.color} />
              ))}
            </g>
          );
        })}

        {labels.map((lbl, i) => {
          const x = padX + (i / denom) * innerW;
          return (
            <text key={`${lbl}-${i}`} x={x} y={h - 2} textAnchor="middle" fontSize="10" className="fill-slate-400">
              {lbl}
            </text>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-600 dark:text-slate-300">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
