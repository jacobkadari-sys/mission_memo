'use client';

import { ProcessedDocument, FieldStatus } from '@/types';
import { BRIEF_FIELDS, MEMO_FIELDS } from '@/lib/prompts';

interface ScanReportProps {
  document: ProcessedDocument;
}

const STATUS_ICON: Record<FieldStatus, string> = {
  filled: '✓',
  partial: '~',
  missing: '✗',
};

const STATUS_COLOR: Record<FieldStatus, string> = {
  filled: 'text-green-400',
  partial: 'text-amber-400',
  missing: 'text-red-400',
};

const STATUS_BG: Record<FieldStatus, string> = {
  filled: 'bg-green-500/5 border-green-500/20',
  partial: 'bg-amber-500/5 border-amber-500/20',
  missing: 'bg-red-500/5 border-red-500/20',
};

export default function ScanReport({ document }: ScanReportProps) {
  const fieldDefs = document.mode === 'brief' ? BRIEF_FIELDS : MEMO_FIELDS;

  const filledCount = fieldDefs.filter(
    (f) => (document.fields as any)[f.key]?.status === 'filled'
  ).length;
  const partialCount = fieldDefs.filter(
    (f) => (document.fields as any)[f.key]?.status === 'partial'
  ).length;
  const missingRequiredCount = fieldDefs.filter(
    (f) => f.required && (document.fields as any)[f.key]?.status === 'missing'
  ).length;

  const totalRequired = fieldDefs.filter((f) => f.required).length;
  const filledRequired = fieldDefs.filter(
    (f) => f.required && (document.fields as any)[f.key]?.status === 'filled'
  ).length;
  const completionPct = Math.round((filledRequired / totalRequired) * 100);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 bg-amber-500 rounded-full" />
          <span className="section-label text-amber-400">// SCAN REPORT</span>
        </div>
        <span className="stamp stamp-amber">
          {completionPct}% CAPTURED
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-[#1e2d3d] rounded-full overflow-hidden">
        <div
          className="h-full transition-all duration-700 ease-out rounded-full"
          style={{
            width: `${completionPct}%`,
            background:
              completionPct === 100
                ? '#10b981'
                : completionPct >= 60
                ? '#f59e0b'
                : '#ef4444',
          }}
        />
      </div>

      {/* Stats */}
      <div className="flex gap-6 text-[10px] tracking-widest">
        <span className="text-green-400">{filledCount} FILLED</span>
        <span className="text-amber-400">{partialCount} PARTIAL</span>
        <span className="text-red-400">{missingRequiredCount} MISSING</span>
      </div>

      {/* Field-by-field breakdown */}
      <div className="border border-[#1e2d3d] bg-[#0f1318] divide-y divide-[#1e2d3d]/50">
        {fieldDefs.map((f) => {
          const fieldData = (document.fields as any)[f.key];
          const status: FieldStatus = fieldData?.status || 'missing';
          const value: string = fieldData?.value || '';

          return (
            <div
              key={f.key}
              className={`flex items-start gap-3 px-4 py-2.5 border-l-2 ${
                status === 'filled'
                  ? 'border-l-green-500/40'
                  : status === 'partial'
                  ? 'border-l-amber-500/40'
                  : 'border-l-red-500/40'
              }`}
            >
              <span className={`text-xs font-bold mt-0.5 ${STATUS_COLOR[status]}`}>
                [{STATUS_ICON[status]}]
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-500 tracking-widest font-bold">
                    {f.label.toUpperCase()}
                  </span>
                  {f.required && (
                    <span className="text-[8px] text-slate-500 tracking-widest">REQ</span>
                  )}
                </div>
                {value ? (
                  <p className="text-xs text-slate-400 font-mono mt-0.5 truncate">
                    {value}
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5 italic">
                    — not detected —
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
