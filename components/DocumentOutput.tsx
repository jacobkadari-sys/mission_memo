'use client';

import { useRef, useState } from 'react';
import { ProcessedDocument } from '@/types';
import { BRIEF_FIELDS, MEMO_FIELDS } from '@/lib/prompts';
import FieldEditor from './FieldEditor';

interface DocumentOutputProps {
  document: ProcessedDocument;
  renderedText: string;
  isRendering: boolean;
  onFieldChange: (key: string, value: string) => void;
  onRenderedTextChange: (text: string) => void;
  onRegenerate: () => void;
  onExportPDF: () => void;
}

export default function DocumentOutput({
  document,
  renderedText,
  isRendering,
  onFieldChange,
  onRenderedTextChange,
  onRegenerate,
  onExportPDF,
}: DocumentOutputProps) {
  const [view, setView] = useState<'fields' | 'output'>('output');
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const fields = document.mode === 'brief' ? BRIEF_FIELDS : MEMO_FIELDS;

  const handleCopy = async () => {
    if (!renderedText) return;
    await navigator.clipboard.writeText(renderedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const missingCount = fields.filter(
    (f) => (document.fields as any)[f.key]?.status === 'missing' && f.required
  ).length;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Output header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="stamp stamp-amber">
            {document.mode === 'brief' ? 'MISSION BRIEF' : 'MISSION MEMO'}
          </span>
          {document.isComplete ? (
            <span className="text-[10px] text-green-400 tracking-widest green-glow">// COMPLETE</span>
          ) : (
            <span className="text-[10px] text-amber-400 tracking-widest">
              // {missingCount} FIELD{missingCount !== 1 ? 'S' : ''} MISSING
            </span>
          )}
        </div>

        {/* View toggle */}
        <div className="flex gap-0 border border-[#1e2d3d] text-[10px]">
          <button
            onClick={() => setView('output')}
            className={`px-3 py-1.5 tracking-widest transition-colors ${
              view === 'output' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400 hover:text-slate-400'
            }`}
          >
            OUTPUT
          </button>
          <button
            onClick={() => setView('fields')}
            className={`px-3 py-1.5 tracking-widest transition-colors border-l border-[#1e2d3d] ${
              view === 'fields' ? 'text-amber-400 bg-amber-500/10' : 'text-slate-400 hover:text-slate-400'
            }`}
          >
            FIELDS
          </button>
        </div>
      </div>

      {view === 'output' ? (
        <>
          {/* Rendered document */}
          <div
            ref={outputRef}
            id="memo-output"
            className="border border-[#1e2d3d] bg-[#0f1318] min-h-48 relative"
          >
            {isRendering ? (
              <div className="flex items-center gap-3 text-xs text-slate-400 p-6">
                <span className="animate-blink">█</span>
                <span className="tracking-widest">GENERATING DOCUMENT...</span>
              </div>
            ) : renderedText ? (
              <>
                {isEditing ? (
                  <textarea
                    ref={textareaRef}
                    value={renderedText}
                    onChange={(e) => onRenderedTextChange(e.target.value)}
                    className="w-full h-full min-h-[400px] bg-transparent text-sm text-slate-200 font-mono p-6 leading-relaxed border-none focus:ring-1 focus:ring-amber-500/30"
                    style={{ resize: 'vertical' }}
                  />
                ) : (
                  <pre
                    className="text-sm text-slate-300 font-mono whitespace-pre-wrap leading-relaxed p-6 cursor-text"
                    onClick={() => setIsEditing(true)}
                  >
                    {renderedText}
                  </pre>
                )}
                {!isEditing && (
                  <div className="absolute top-3 right-3">
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-[9px] text-slate-500 hover:text-amber-400 tracking-widest transition-colors px-2 py-1 border border-transparent hover:border-amber-500/20"
                    >
                      [EDIT]
                    </button>
                  </div>
                )}
                {isEditing && (
                  <div className="absolute top-3 right-3">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="text-[9px] text-green-400 tracking-widest transition-colors px-2 py-1 border border-green-500/20 bg-green-500/5"
                    >
                      [DONE EDITING]
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500 font-mono p-6">// Document not yet rendered.</p>
            )}
          </div>

          {/* Hint */}
          {renderedText && !isEditing && (
            <p className="text-[10px] text-slate-500 font-mono">
              // Click the document or [EDIT] to make changes before exporting.
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleCopy}
              disabled={!renderedText || isRendering}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-widest border border-[#1e2d3d] text-slate-400 hover:text-green-400 hover:border-green-500/30 transition-all disabled:opacity-30"
            >
              {copied ? '✓ COPIED' : 'COPY TEXT'}
            </button>

            <button
              onClick={onRegenerate}
              disabled={isRendering}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-widest border border-[#1e2d3d] text-slate-400 hover:text-amber-400 hover:border-amber-500/30 transition-all disabled:opacity-30"
            >
              REGENERATE
            </button>

            <button
              onClick={onExportPDF}
              disabled={!renderedText || isRendering}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold tracking-widest border border-amber-500/30 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 transition-all disabled:opacity-30 ml-auto"
            >
              EXPORT PDF ↓
            </button>
          </div>
        </>
      ) : (
        /* Field editor view */
        <div className="border border-[#1e2d3d] bg-[#0f1318] p-5 space-y-5">
          <p className="text-[10px] text-slate-400 tracking-wide">
            // Edit individual fields below, then regenerate the output.
          </p>
          {fields.map((f) => {
            const fieldData = (document.fields as any)[f.key];
            const isMultiline = ['objective', 'theIdea', 'yourRole', 'deliverables', 'notes', 'projectDescription', 'callToAction'].includes(f.key);
            return (
              <FieldEditor
                key={f.key}
                fieldKey={f.key}
                label={f.label}
                value={fieldData?.value || ''}
                status={fieldData?.status || 'missing'}
                required={f.required}
                multiline={isMultiline}
                onChange={onFieldChange}
              />
            );
          })}

          <button
            onClick={onRegenerate}
            disabled={isRendering}
            className="w-full py-3 text-xs font-bold tracking-widest border border-amber-500/40 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 transition-all disabled:opacity-30"
          >
            {isRendering ? '// REGENERATING...' : 'REGENERATE FROM FIELDS →'}
          </button>
        </div>
      )}
    </div>
  );
}
