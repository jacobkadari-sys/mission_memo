'use client';

import { MemoMode } from '@/types';

interface ModeSelectorProps {
  mode: MemoMode;
  onChange: (mode: MemoMode) => void;
  disabled?: boolean;
}

export default function ModeSelector({ mode, onChange, disabled }: ModeSelectorProps) {
  return (
    <div className="flex gap-0 rounded border border-[#1e2d3d] overflow-hidden w-full sm:w-auto">
      <button
        onClick={() => onChange('brief')}
        disabled={disabled}
        className={`flex-1 sm:flex-none px-5 py-2.5 text-xs font-bold tracking-[0.15em] transition-all duration-200 ${
          mode === 'brief'
            ? 'bg-amber-500/10 text-amber-400 border-r border-amber-500/30'
            : 'bg-transparent text-slate-400 border-r border-[#1e2d3d] hover:text-slate-400'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        MISSION BRIEF
        <span className="ml-2 text-[9px] opacity-60">/ MINI MEMO</span>
      </button>
      <button
        onClick={() => onChange('memo')}
        disabled={disabled}
        className={`flex-1 sm:flex-none px-5 py-2.5 text-xs font-bold tracking-[0.15em] transition-all duration-200 ${
          mode === 'memo'
            ? 'bg-amber-500/10 text-amber-400'
            : 'bg-transparent text-slate-400 hover:text-slate-400'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        MISSION MEMO
        <span className="ml-2 text-[9px] opacity-60">/ FULL DIRECTIVE</span>
      </button>
    </div>
  );
}
