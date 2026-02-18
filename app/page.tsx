'use client';

import { useState, useRef } from 'react';
import { MemoMode, ProcessedDocument } from '@/types';
import { useVoiceRecorder } from '@/lib/useVoiceRecorder';
import Header from '@/components/Header';
import ModeSelector from '@/components/ModeSelector';
import VoiceInput from '@/components/VoiceInput';
import QAPanel from '@/components/QAPanel';
import ScanReport from '@/components/ScanReport';
import DocumentOutput from '@/components/DocumentOutput';

type AppStage = 'input' | 'processing' | 'qa' | 'output';

interface ModeState {
  stage: AppStage;
  processedDoc: ProcessedDocument | null;
  renderedText: string;
  transcript: string;
  qaAnswerText: string;
}

const EMPTY_MODE_STATE: ModeState = {
  stage: 'input',
  processedDoc: null,
  renderedText: '',
  transcript: '',
  qaAnswerText: '',
};

export default function Home() {
  const [mode, setMode] = useState<MemoMode>('memo');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const [briefState, setBriefState] = useState<ModeState>({ ...EMPTY_MODE_STATE });
  const [memoState, setMemoState] = useState<ModeState>({ ...EMPTY_MODE_STATE });

  const currentState = mode === 'brief' ? briefState : memoState;
  const setCurrentState = mode === 'brief' ? setBriefState : setMemoState;

  const mainRecorder = useVoiceRecorder();
  const qaRecorder = useVoiceRecorder();

  function handleModeChange(newMode: MemoMode) {
    if (newMode === mode) return;
    setCurrentState(prev => ({ ...prev, transcript: mainRecorder.transcript }));
    setMode(newMode);
    setError(null);
    const otherState = newMode === 'brief' ? briefState : memoState;
    mainRecorder.clearTranscript();
    if (otherState.transcript) {
      mainRecorder.appendTranscript(otherState.transcript);
    }
    qaRecorder.clearTranscript();
  }

  async function callAPI(body: object) {
    const res = await fetch('/api/process-memo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'API error');
    }
    return res.json();
  }

  async function renderDocumentForMode(doc: ProcessedDocument, targetMode: MemoMode) {
    setIsRendering(true);
    try {
      const data = await callAPI({
        action: 'render',
        mode: doc.mode,
        existingFields: doc.fields,
      });
      const setter = targetMode === 'brief' ? setBriefState : setMemoState;
      setter(prev => ({ ...prev, renderedText: data.rendered }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Render failed');
    } finally {
      setIsRendering(false);
    }
  }

  // Normalize followUpQuestions from API (handles both old string[] and new {fieldKey, question}[] format)
  function normalizeDoc(data: any): ProcessedDocument {
    if (data.followUpQuestions && data.followUpQuestions.length > 0) {
      data.followUpQuestions = data.followUpQuestions.map((q: any) => {
        if (typeof q === 'string') {
          return { fieldKey: '', question: q };
        }
        return q;
      });
    }
    return data as ProcessedDocument;
  }

  async function handleProcess() {
    const transcript = mainRecorder.transcript.trim();
    if (!transcript) {
      setError('Please record or type something first.');
      return;
    }

    setError(null);
    setIsLoading(true);
    setCurrentState(prev => ({ ...prev, stage: 'processing', transcript }));

    try {
      const data = await callAPI({ action: 'extract', mode, transcript });
      const doc = normalizeDoc(data);

      if (doc.followUpQuestions && doc.followUpQuestions.length > 0) {
        setCurrentState(prev => ({ ...prev, processedDoc: doc, stage: 'qa' }));
      } else {
        setCurrentState(prev => ({ ...prev, processedDoc: doc, stage: 'output' }));
        await renderDocumentForMode(doc, mode);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed');
      setCurrentState(prev => ({ ...prev, stage: 'input' }));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmitQA() {
    if (!currentState.processedDoc) return;

    // Combine voice transcript + typed text
    const voiceText = qaRecorder.transcript.trim();
    const typedText = currentState.qaAnswerText.trim();
    const answers = [voiceText, typedText].filter(Boolean).join(' ');
    if (!answers) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await callAPI({
        action: 'merge',
        mode,
        transcript: currentState.transcript,
        answers,
        existingFields: currentState.processedDoc.fields,
      });
      const updated = normalizeDoc(data);

      if (updated.followUpQuestions && updated.followUpQuestions.length > 0) {
        setCurrentState(prev => ({
          ...prev,
          processedDoc: updated,
          qaAnswerText: '',
          stage: 'qa',
        }));
        qaRecorder.clearTranscript();
      } else {
        setCurrentState(prev => ({
          ...prev,
          processedDoc: updated,
          stage: 'output',
        }));
        await renderDocumentForMode(updated, mode);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Merge failed');
    } finally {
      setIsLoading(false);
    }
  }

  // Bypass a single field → mark as CLASSIFIED, remove its question
  function handleBypassField(fieldKey: string) {
    setCurrentState(prev => {
      if (!prev.processedDoc) return prev;
      const updatedFields = {
        ...prev.processedDoc.fields,
        [fieldKey]: { value: 'CLASSIFIED', status: 'filled' as const },
      };
      const remainingQuestions = prev.processedDoc.followUpQuestions.filter(
        q => q.fieldKey !== fieldKey
      );
      const updatedDoc = {
        ...prev.processedDoc,
        fields: updatedFields,
        followUpQuestions: remainingQuestions,
        isComplete: remainingQuestions.length === 0,
      } as ProcessedDocument;

      // If no more questions, go to output
      if (remainingQuestions.length === 0) {
        renderDocumentForMode(updatedDoc, mode);
        return { ...prev, processedDoc: updatedDoc, stage: 'output' };
      }
      return { ...prev, processedDoc: updatedDoc };
    });
  }

  // Bypass all remaining missing fields → all become CLASSIFIED
  function handleBypassAll() {
    setCurrentState(prev => {
      if (!prev.processedDoc) return prev;
      const updatedFields = { ...prev.processedDoc.fields };

      // Set all missing/partial fields to CLASSIFIED
      for (const q of prev.processedDoc.followUpQuestions) {
        if (q.fieldKey) {
          (updatedFields as any)[q.fieldKey] = { value: 'CLASSIFIED', status: 'filled' as const };
        }
      }

      const updatedDoc = {
        ...prev.processedDoc,
        fields: updatedFields,
        followUpQuestions: [],
        isComplete: true,
      } as ProcessedDocument;

      renderDocumentForMode(updatedDoc, mode);
      return { ...prev, processedDoc: updatedDoc, stage: 'output' };
    });
  }

  function handleFieldChange(key: string, value: string) {
    setCurrentState(prev => {
      if (!prev.processedDoc) return prev;
      return {
        ...prev,
        processedDoc: {
          ...prev.processedDoc,
          fields: {
            ...prev.processedDoc.fields,
            [key]: { value, status: value.trim() ? 'filled' : 'missing' },
          },
        } as ProcessedDocument,
      };
    });
  }

  async function handleRegenerate() {
    if (!currentState.processedDoc) return;
    await renderDocumentForMode(currentState.processedDoc, mode);
  }

  async function handleExportPDF() {
    if (!currentState.renderedText) return;

    const jsPDF = (await import('jspdf')).default;
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });

    const margin = 60;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - margin * 2;

    // Load and add logo to top-right corner
    try {
      const logoImg = new window.Image();
      logoImg.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        logoImg.onload = () => resolve();
        logoImg.onerror = () => reject();
        logoImg.src = '/logo.jpeg';
      });
      doc.addImage(logoImg, 'JPEG', pageWidth - margin - 40, margin - 25, 40, 40);
    } catch {
      // Logo failed to load — continue without it
    }

    // Header text
    doc.setFont('Courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(150, 100, 0);
    doc.text('THE DEPARTMENT OF GROWTH', margin, margin - 10);

    doc.setDrawColor(80, 80, 80);
    doc.line(margin, margin, pageWidth - margin, margin);

    // Body
    doc.setFont('Courier', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 30);

    const lines = doc.splitTextToSize(currentState.renderedText, contentWidth - 50);
    let y = margin + 20;

    for (const line of lines) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 14;
    }

    // Footer
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    const today = new Date().toISOString().split('T')[0];
    doc.text(
      `Generated ${today} // THE DEPARTMENT OF GROWTH // EYES ONLY`,
      margin,
      pageHeight - 30
    );

    doc.save(`mission-${mode}-${Date.now()}.pdf`);
  }

  function handleReset() {
    setCurrentState({ ...EMPTY_MODE_STATE });
    setError(null);
    mainRecorder.clearTranscript();
    qaRecorder.clearTranscript();
  }

  const { stage, processedDoc, renderedText, qaAnswerText } = currentState;

  // Build combined QA answer text from voice + typed for display
  const qaDisplayText = qaRecorder.transcript
    ? qaRecorder.transcript + (qaAnswerText ? ' ' + qaAnswerText : '')
    : qaAnswerText;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-8 space-y-8">

        <div className="flex items-center justify-between flex-wrap gap-4">
          <ModeSelector
            mode={mode}
            onChange={handleModeChange}
            disabled={stage === 'processing' || isLoading}
          />
          {stage !== 'input' && (
            <button
              onClick={handleReset}
              className="text-[10px] text-slate-400 hover:text-slate-400 tracking-widest transition-colors"
            >
              [← NEW DIRECTIVE]
            </button>
          )}
        </div>

        <div className="text-[11px] text-slate-400 leading-relaxed border-l-2 border-amber-500/20 pl-4">
          {mode === 'brief' ? (
            <>
              <strong className="text-amber-500/70">MISSION BRIEF:</strong> A short 1-paragraph hook to gauge contractor interest.
              Sent early — before the full deal. Fast, direct, casual.
            </>
          ) : (
            <>
              <strong className="text-amber-500/70">MISSION MEMO:</strong> Full 1-3 page directive sent after the contractor agrees.
              Covers Objective, The Idea, Your Role, Deliverables, Timeline, Budget, and Notes.
            </>
          )}
        </div>

        <hr className="dashed-divider" />

        {error && (
          <div className="border border-red-500/30 bg-red-500/5 p-4 text-xs text-red-400 font-mono">
            // ERROR: {error}
          </div>
        )}

        {/* STAGE: INPUT */}
        {(stage === 'input' || stage === 'processing') && (
          <div className="space-y-6">
            <VoiceInput
              transcript={mainRecorder.transcript}
              interimTranscript={mainRecorder.interimTranscript}
              recordingState={mainRecorder.state}
              error={mainRecorder.error}
              onTranscriptChange={(val) => {
                mainRecorder.clearTranscript();
                mainRecorder.appendTranscript(val);
              }}
              onStartRecording={mainRecorder.startRecording}
              onStopRecording={mainRecorder.stopRecording}
              onClear={mainRecorder.clearTranscript}
              disabled={stage === 'processing'}
            />

            <button
              onClick={handleProcess}
              disabled={!mainRecorder.transcript.trim() || isLoading || mainRecorder.state === 'recording'}
              className="w-full py-3.5 text-sm font-bold tracking-[0.2em] border border-amber-500/40 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-3">
                  <span className="animate-blink">█</span>
                  PROCESSING DIRECTIVE...
                </span>
              ) : (
                `GENERATE ${mode === 'brief' ? 'MISSION BRIEF' : 'MISSION MEMO'} →`
              )}
            </button>
          </div>
        )}

        {/* STAGE: Q&A */}
        {stage === 'qa' && processedDoc && (
          <div className="space-y-6">
            <ScanReport document={processedDoc} />
            <hr className="dashed-divider" />

            <QAPanel
              questions={processedDoc.followUpQuestions.map(q => q.question)}
              fieldKeys={processedDoc.followUpQuestions.map(q => q.fieldKey)}
              recordingState={qaRecorder.state}
              answerText={qaDisplayText}
              interimTranscript={qaRecorder.interimTranscript}
              onAnswerChange={(val) => {
                // If voice recorder has content, only update the typed portion
                if (qaRecorder.transcript) {
                  const voicePart = qaRecorder.transcript;
                  const newTyped = val.startsWith(voicePart) ? val.slice(voicePart.length).trimStart() : val;
                  setCurrentState(prev => ({ ...prev, qaAnswerText: newTyped }));
                } else {
                  setCurrentState(prev => ({ ...prev, qaAnswerText: val }));
                }
              }}
              onStartRecording={qaRecorder.startRecording}
              onStopRecording={qaRecorder.stopRecording}
              onSubmitAnswers={handleSubmitQA}
              onBypassField={handleBypassField}
              onBypassAll={handleBypassAll}
              isLoading={isLoading}
            />
          </div>
        )}

        {/* STAGE: OUTPUT */}
        {stage === 'output' && processedDoc && (
          <div className="space-y-6">
            {!processedDoc.isComplete && (
              <>
                <ScanReport document={processedDoc} />
                <hr className="dashed-divider" />
              </>
            )}

            <DocumentOutput
              document={processedDoc}
              renderedText={renderedText}
              isRendering={isRendering}
              onFieldChange={handleFieldChange}
              onRenderedTextChange={(text) => setCurrentState(prev => ({ ...prev, renderedText: text }))}
              onRegenerate={handleRegenerate}
              onExportPDF={handleExportPDF}
            />
          </div>
        )}

        <div className="pt-8 text-center text-[10px] text-slate-600 tracking-widest">
          THE DEPARTMENT OF GROWTH — DIRECTIVE GENERATION SYSTEM // {new Date().getFullYear()}
        </div>
      </main>
    </div>
  );
}
