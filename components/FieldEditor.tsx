'use client';

import { FieldStatus } from '@/types';

interface FieldEditorProps {
  fieldKey: string;
  label: string;
  value: string;
  status: FieldStatus;
  required: boolean;
  multiline?: boolean;
  onChange: (key: string, value: string) => void;
}

const STATUS_COLORS: Record<FieldStatus, string> = {
  filled: 'border-green-500/30 bg-green-500/5',
  partial: 'border-amber-500/30 bg-amber-500/5',
  missing: 'border-red-500/30 bg-red-500/5',
};

const STATUS_LABELS: Record<FieldStatus, string> = {
  filled: '✓',
  partial: '~',
  missing: '!',
};

const STATUS_COLORS_TEXT: Record<FieldStatus, string> = {
  filled: 'text-green-400',
  partial: 'text-amber-400',
  missing: 'text-red-400',
};

export default function FieldEditor({
  fieldKey,
  label,
  value,
  status,
  required,
  multiline = false,
  onChange,
}: FieldEditorProps) {
  const inputClass = `w-full bg-[#0a0c0f] text-sm text-slate-200 font-mono p-3 border ${STATUS_COLORS[status]} focus:border-amber-500/50 transition-colors placeholder-slate-500`;

  return (
    <div className="space-y-1 animate-fade-in">
      <div className="flex items-center gap-2">
        <span className={`text-xs font-bold ${STATUS_COLORS_TEXT[status]}`}>
          [{STATUS_LABELS[status]}]
        </span>
        <span className="section-label">{label}</span>
        {required && status === 'missing' && (
          <span className="text-[9px] text-red-500/70 tracking-widest ml-auto">REQUIRED</span>
        )}
      </div>

      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          rows={value ? Math.max(3, value.split('\n').length + 1) : 3}
          placeholder={`// Enter ${label.toLowerCase()}...`}
          className={inputClass}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          placeholder={`// Enter ${label.toLowerCase()}...`}
          className={inputClass}
        />
      )}
    </div>
  );
}
