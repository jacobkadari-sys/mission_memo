'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';

const TITLES = ['MISSION MEMO', "BRIAN'S MISSION CENTER"];
const TYPE_SPEED = 80;
const DELETE_SPEED = 50;
const PAUSE_AFTER_TYPE = 2500;
const PAUSE_AFTER_DELETE = 400;

export default function Header() {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0].replace(/-/g, '.');
  const timeStr = now.toTimeString().slice(0, 5);

  const [displayText, setDisplayText] = useState('');
  const [titleIndex, setTitleIndex] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'paused' | 'deleting' | 'deleted'>('typing');
  const [charIndex, setCharIndex] = useState(0);

  useEffect(() => {
    const currentTitle = TITLES[titleIndex];

    if (phase === 'typing') {
      if (charIndex < currentTitle.length) {
        const timer = setTimeout(() => {
          setDisplayText(currentTitle.slice(0, charIndex + 1));
          setCharIndex(charIndex + 1);
        }, TYPE_SPEED);
        return () => clearTimeout(timer);
      } else {
        // Done typing — pause
        const timer = setTimeout(() => setPhase('deleting'), PAUSE_AFTER_TYPE);
        return () => clearTimeout(timer);
      }
    }

    if (phase === 'deleting') {
      if (charIndex > 0) {
        const timer = setTimeout(() => {
          setDisplayText(currentTitle.slice(0, charIndex - 1));
          setCharIndex(charIndex - 1);
        }, DELETE_SPEED);
        return () => clearTimeout(timer);
      } else {
        // Done deleting — switch title
        const timer = setTimeout(() => {
          setTitleIndex((titleIndex + 1) % TITLES.length);
          setPhase('typing');
        }, PAUSE_AFTER_DELETE);
        return () => clearTimeout(timer);
      }
    }
  }, [phase, charIndex, titleIndex]);

  return (
    <header className="border-b border-[#1e2d3d] px-6 py-4">
      <div className="max-w-4xl mx-auto">
        {/* Top line with logo */}
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.jpeg"
              alt="Department of Growth"
              width={28}
              height={28}
              className="rounded-sm"
            />
            <span className="text-amber-500 text-xs font-bold tracking-[0.2em] amber-glow">
              THE DEPARTMENT OF GROWTH
            </span>
          </div>
          <div className="text-[10px] text-slate-400 tracking-widest font-mono">
            {dateStr} — {timeStr}
          </div>
        </div>

        {/* Title with typewriter */}
        <div className="flex items-start justify-between mt-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight h-9">
              {displayText}
              <span className="text-amber-500 animate-blink">_</span>
            </h1>
            <p className="text-xs text-slate-400 tracking-[0.15em] mt-0.5">
              DIRECTIVE GENERATION SYSTEM // INTERNAL USE ONLY
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="stamp stamp-red">EYES ONLY</span>
          </div>
        </div>

        {/* Bottom dashes */}
        <div className="mt-4 text-[10px] text-slate-500 tracking-widest">
          {'- '.repeat(40)}
        </div>
      </div>
    </header>
  );
}
