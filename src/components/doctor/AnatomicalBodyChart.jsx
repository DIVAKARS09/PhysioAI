import { useState } from 'react';
import { Badge } from '../ui';
import { BODY_REGIONS as REGIONS, formatRegionLabel } from './bodyRegions';

export default function AnatomicalBodyChart({ selected = [], onChange, readOnly = false }) {
  const [view, setView] = useState('anterior');

  const toggleRegion = (id) => {
    if (readOnly || !onChange) return;
    if (selected.includes(id)) onChange(selected.filter((item) => item !== id));
    else onChange([...selected, id]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Anatomical Body Chart
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
          {['anterior', 'posterior'].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                view === v
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {v === 'anterior' ? 'Front' : 'Back'}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3 flex flex-col items-center">
        <svg viewBox="0 0 150 280" className="w-44 h-auto select-none" role="img" aria-label={`Interactive ${view} anatomical chart`}>
          {/* Clean clinical silhouette */}
          <g className="fill-slate-200 dark:fill-slate-700 stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.5">
            <circle cx="75" cy="24" r="16" />
            <rect x="67" y="40" width="16" height="14" rx="4" />
            <path d="M50 58 Q75 50 100 58 L108 148 Q75 162 42 148 Z" />
            <path d="M48 62 L32 68 L20 144 L31 148 L44 108 L48 80 Z" />
            <path d="M102 62 L118 68 L130 144 L119 148 L106 108 L102 80 Z" />
            <rect x="46" y="150" width="24" height="106" rx="10" />
            <rect x="80" y="150" width="24" height="106" rx="10" />
            <ellipse cx="58" cy="262" rx="11" ry="6" />
            <ellipse cx="92" cy="262" rx="11" ry="6" />
          </g>

          {REGIONS[view].map((region) => {
            const active = selected.includes(region.id);
            return (
              <ellipse
                key={region.id}
                cx={region.x}
                cy={region.y}
                rx={region.rx}
                ry={region.ry}
                role="button"
                tabIndex={readOnly ? -1 : 0}
                aria-label={`${region.label}${active ? ' (selected)' : ''}`}
                onClick={() => toggleRegion(region.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleRegion(region.id);
                  }
                }}
                className={`transition-colors ${readOnly ? '' : 'cursor-pointer'} ${
                  active
                    ? 'fill-teal-500/70 stroke-teal-700 dark:stroke-teal-300'
                    : 'fill-sky-500/15 stroke-sky-600/40 hover:fill-sky-500/35'
                }`}
                strokeWidth="1.5"
              >
                <title>{region.label}</title>
              </ellipse>
            );
          })}
        </svg>

        {!readOnly && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 text-center">
            Click anatomical zones to mark affected regions.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {selected.length === 0 ? (
          <span className="text-xs text-slate-400">No body regions selected.</span>
        ) : (
          selected.map((id) => (
            <Badge key={id} variant="teal">
              {formatRegionLabel(id)}
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => toggleRegion(id)}
                  className="ml-1 hover:text-rose-600 cursor-pointer"
                  aria-label={`Remove ${formatRegionLabel(id)}`}
                >
                  ×
                </button>
              )}
            </Badge>
          ))
        )}
      </div>
    </div>
  );
}
