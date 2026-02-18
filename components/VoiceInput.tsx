'use client';

import { useEffect, useRef } from 'react';
import { RecordingState } from '@/lib/useVoiceRecorder';

interface VoiceInputProps {
  transcript: string;
  interimTranscript: string;
  recordingState: RecordingState;
  error: string | null;
  onTranscriptChange: (val: string) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onClear: () => void;
  disabled?: boolean;
}

export default function VoiceInput({
  transcript,
  interimTranscript,
  recordingState,
  error,
  onTranscriptChange,
  onStartRecording,
  onStopRecording,
  onClear,
  disabled,
}: VoiceInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll transcript to bottom
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
  }, [transcript, interimTranscript]);

  const isRecording = recordingState === 'recording';
  const hasContent = transcript.trim().length > 0;

  return (
    <div className="space-y-3">
      {/* Section label */}
      <div className="flex items-center justify-between">
        <span className="section-label">// INPUT TRANSCRIPT</span>
        {hasContent && (
          <button
            onClick={onClear}
            disabled={isRecording || disabled}
            className="text-[10px] text-slate-400 hover:text-red-400 tracking-widest transition-colors disabled:opacity-30"
          >
            [CLEAR]
          </button>
        )}
      </div>

      {/* Transcript area */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={transcript + (interimTranscript ? interimTranscript : '')}
          onChange={(e) => {
            // Only update if not recording (manual edit)
            if (!isRecording) {
              onTranscriptChange(e.target.value);
            }
          }}
          readOnly={isRecording}
          placeholder={
            isRecording
              ? '// LISTENING...'
              : '// Speak your directive, or type it here.\n// Tell me: who, what project, what they\'ll do, hours, rate, timeline...'
          }
          rows={8}
          className={`w-full bg-[#0f1318] border text-sm text-slate-300 placeholder-slate-500 p-4 font-mono leading-relaxed transition-all duration-300 rounded-none ${
            isRecording
              ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]'
              : 'border-[#1e2d3d] focus:border-amber-500/30 focus:shadow-[0_0_10px_rgba(245,158,11,0.05)]'
          }`}
        />
        {/* Live indicator */}
        {isRecording && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 recording-ring" />
            <span className="text-[9px] text-red-400 tracking-widest">REC</span>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-red-400 font-mono tracking-wide">// ERROR: {error}</p>
      )}

      {/* Controls */}
      <div className="flex items-center gap-3">
        {/* Record / Stop button */}
        <button
          onClick={isRecording ? onStopRecording : onStartRecording}
          disabled={disabled}
          className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold tracking-[0.15em] border transition-all duration-200 ${
            isRecording
              ? 'border-red-500/60 text-red-400 bg-red-500/5 hover:bg-red-500/10 recording-ring'
              : 'border-[#1e2d3d] text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 hover:border-amber-500/40'
          } disabled:opacity-30 disabled:cursor-not-allowed`}
        >
          {isRecording ? (
            <>
              <span className="w-2.5 h-2.5 bg-red-500 block" />
              STOP RECORDING
            </>
          ) : (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 block" />
              {hasContent ? 'CONTINUE RECORDING' : 'START RECORDING'}
            </>
          )}
        </button>

        {/* Char count */}
        {hasContent && (
          <span className="text-[10px] text-slate-500 font-mono ml-auto">
            {transcript.length} chars
          </span>
        )}
      </div>

      {/* Hint */}
      <p className="text-[10px] text-slate-500 leading-relaxed">
        // Speak naturally. You can also type or paste directly into the field above.
        {' '}Missing info will be flagged after processing.
      </p>
    </div>
  );
}
