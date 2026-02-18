'use client';

import { useState } from 'react';
import { RecordingState } from '@/lib/useVoiceRecorder';

interface QAPanelProps {
  questions: string[];
  fieldKeys: string[]; // field key corresponding to each question
  recordingState: RecordingState;
  answerText: string;
  interimTranscript: string;
  onAnswerChange: (val: string) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onSubmitAnswers: () => void;
  onBypassField: (fieldKey: string) => void;
  onBypassAll: () => void;
  isLoading: boolean;
}

export default function QAPanel({
  questions,
  fieldKeys,
  recordingState,
  answerText,
  interimTranscript,
  onAnswerChange,
  onStartRecording,
  onStopRecording,
  onSubmitAnswers,
  onBypassField,
  onBypassAll,
  isLoading,
}: QAPanelProps) {
  const isRecording = recordingState === 'recording';
  const displayValue = isRecording ? answerText + (interimTranscript || '') : answerText;

  return (
    <div className="border border-amber-500/20 bg-amber-500/5 p-5 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse" />
        <span className="section-label text-amber-400 text-[11px]">
          // INTEL GAPS DETECTED — CLARIFICATION NEEDED
        </span>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed">
        I scanned your input and it looks like a few details are missing or unclear.
        Answer below so I can finalize the document — or mark any field as CLASSIFIED to skip it.
      </p>

      {/* Questions list with individual bypass */}
      <div className="space-y-3">
        {questions.map((q, i) => (
          <div
            key={i}
            className="p-3 bg-[#0a0c0f] border border-amber-500/10 rounded-sm space-y-2"
          >
            <div className="flex gap-3">
              <span className="text-amber-500/80 font-mono text-xs mt-0.5 shrink-0 font-bold">
                Q{i + 1}.
              </span>
              <span className="text-slate-300 font-mono text-xs leading-relaxed flex-1">
                {q}
              </span>
            </div>
            {fieldKeys[i] && (
              <button
                onClick={() => onBypassField(fieldKeys[i])}
                disabled={isLoading}
                className="w-full py-2 text-xs font-bold tracking-widest border border-red-500/40 text-red-400 bg-red-500/5 hover:bg-red-500/15 hover:border-red-500/60 transition-all disabled:opacity-30"
              >
                LEAVE CLASSIFIED
              </button>
            )}
          </div>
        ))}
      </div>

      <hr className="dashed-divider" />

      {/* Answer input — works with both typing and voice */}
      <div className="space-y-3">
        <span className="section-label">// YOUR RESPONSE</span>
        <p className="text-[10px] text-slate-400 leading-relaxed">
          Answer all questions at once — speak naturally or type. You can say something like
          &ldquo;Rate is $75/hr, timeline is two weeks starting March 1st, deliverables are homepage design, logo, and brand guidelines.&rdquo;
        </p>
        <div className="relative">
          <textarea
            value={displayValue}
            onChange={(e) => onAnswerChange(e.target.value)}
            readOnly={isRecording}
            placeholder="// Speak or type your answers to fill in the gaps..."
            rows={5}
            className={`w-full bg-[#0a0c0f] border text-sm text-slate-300 placeholder-slate-500 p-4 font-mono leading-relaxed transition-all ${
              isRecording ? 'border-red-500/50 shadow-[0_0_12px_rgba(239,68,68,0.08)]' : 'border-[#1e2d3d] focus:border-amber-500/30'
            }`}
          />
          {isRecording && (
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500 recording-ring" />
              <span className="text-[9px] text-red-400 tracking-widest">REC</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={isRecording ? onStopRecording : onStartRecording}
            disabled={isLoading}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-wider border transition-all ${
              isRecording
                ? 'border-red-500/60 text-red-400 bg-red-500/5 hover:bg-red-500/10'
                : 'border-[#1e2d3d] text-amber-400 bg-amber-500/5 hover:bg-amber-500/10'
            } disabled:opacity-30`}
          >
            <span className={`w-2 h-2 ${isRecording ? 'bg-red-500 block' : 'rounded-full bg-amber-500 block'}`} />
            {isRecording ? 'STOP RECORDING' : 'RECORD ANSWER'}
          </button>

          <button
            onClick={onSubmitAnswers}
            disabled={!answerText.trim() || isLoading}
            className="flex-1 px-4 py-2.5 text-xs font-bold tracking-widest border border-green-500/30 text-green-400 bg-green-500/5 hover:bg-green-500/10 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-blink">█</span> ANALYZING...
              </span>
            ) : (
              'SUBMIT & RESCAN →'
            )}
          </button>
        </div>

        {/* Bypass all */}
        <button
          onClick={onBypassAll}
          disabled={isLoading}
          className="w-full py-2 text-[10px] text-slate-400 hover:text-red-400 tracking-widest transition-colors border border-transparent hover:border-red-500/20 disabled:opacity-30"
        >
          // SKIP ALL — MARK REMAINING FIELDS AS CLASSIFIED →
        </button>
      </div>
    </div>
  );
}
