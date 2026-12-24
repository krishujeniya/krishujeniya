'use client';

import { useEffect, useState } from 'react';

export type HeroPhase = 'typing' | 'name' | 'buttons' | 'all';

interface HeroTypewriterProps {
  onPhaseChange: (phase: HeroPhase) => void;
}

export function HeroTypewriter({ onPhaseChange }: HeroTypewriterProps) {
  const [typedLine1, setTypedLine1] = useState('');
  const [typedLine2, setTypedLine2] = useState('');
  const [activeCursor, setActiveCursor] = useState<'line1' | 'line2' | null>('line1');

  useEffect(() => {
    const isReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isAutomated =
      typeof navigator !== 'undefined' && Boolean((navigator as any).webdriver);

    const triggerHomeReady = () => {
      if (typeof document !== 'undefined') {
        document.body.classList.add('hero-ready');
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hero-typing-complete'));
      }
    };

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let isMounted = true;
    let isCompleted = false;

    const completeHero = () => {
      if (isCompleted || !isMounted) return;
      isCompleted = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      setTypedLine1('I Build AI Systems');
      setTypedLine2('That Actually Ship.');
      setActiveCursor(null);
      onPhaseChange('all');
      triggerHomeReady();
      window.removeEventListener('scroll', onEarlyScroll);
    };

    const onEarlyScroll = () => {
      if (window.scrollY > 20) {
        completeHero();
      }
    };
    window.addEventListener('scroll', onEarlyScroll, { passive: true });

    const navEntries =
      typeof performance !== 'undefined' ? performance.getEntriesByType('navigation') : [];
    const isReload =
      (navEntries.length > 0 && (navEntries[0] as PerformanceNavigationTiming).type === 'reload') ||
      (typeof performance !== 'undefined' && (performance as any).navigation?.type === 1);

    if (
      isReduced ||
      isAutomated ||
      (!isReload && typeof window !== 'undefined' && window.scrollY > 20) ||
      (!isReload &&
        typeof window !== 'undefined' &&
        window.location.hash &&
        window.location.hash !== '#home' &&
        window.location.hash !== '#')
    ) {
      completeHero();
      return () => {
        isMounted = false;
        window.removeEventListener('scroll', onEarlyScroll);
      };
    }

    const line1Prefix = 'I Build ';
    const line1Ai = 'AI';
    const line1Suffix = ' Systems';
    const line2Full = 'That Actually Ship.';

    let idx = 0;
    let line1Accum = '';
    let line2Accum = '';

    const typePrefix = () => {
      if (!isMounted || isCompleted) return;
      if (idx < line1Prefix.length) {
        line1Accum += line1Prefix[idx];
        setTypedLine1(line1Accum);
        idx++;
        timeoutId = setTimeout(typePrefix, 26);
      } else {
        idx = 0;
        typeAi();
      }
    };

    const typeAi = () => {
      if (!isMounted || isCompleted) return;
      if (idx < line1Ai.length) {
        line1Accum += line1Ai[idx];
        setTypedLine1(line1Accum);
        idx++;
        timeoutId = setTimeout(typeAi, 36);
      } else {
        timeoutId = setTimeout(() => {
          idx = 0;
          typeSuffix();
        }, 120);
      }
    };

    const typeSuffix = () => {
      if (!isMounted || isCompleted) return;
      if (idx < line1Suffix.length) {
        line1Accum += line1Suffix[idx];
        setTypedLine1(line1Accum);
        idx++;
        timeoutId = setTimeout(typeSuffix, 22);
      } else {
        setActiveCursor('line2');
        timeoutId = setTimeout(() => {
          idx = 0;
          typeLine2();
        }, 80);
      }
    };

    const typeLine2 = () => {
      if (!isMounted || isCompleted) return;
      if (idx < line2Full.length) {
        line2Accum += line2Full[idx];
        setTypedLine2(line2Accum);
        idx++;
        timeoutId = setTimeout(typeLine2, 20);
      } else {
        timeoutId = setTimeout(() => {
          if (!isMounted || isCompleted) return;
          setActiveCursor(null);
          onPhaseChange('name');
          timeoutId = setTimeout(() => {
            if (!isMounted || isCompleted) return;
            onPhaseChange('buttons');
            timeoutId = setTimeout(() => {
              if (!isMounted || isCompleted) return;
              completeHero();
            }, 120);
          }, 100);
        }, 80);
      }
    };

    timeoutId = setTimeout(typePrefix, 30);

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      window.removeEventListener('scroll', onEarlyScroll);
    };
  }, [onPhaseChange]);

  return (
    <h1 className="text-[clamp(2.75rem,7.5vw,6.5rem)] sm:text-[7vw] md:text-[6.5vw] lg:text-[6vw] font-black tracking-tighter leading-[0.98] sm:leading-[1.0] uppercase break-words overflow-visible">
      <span className="sr-only">I Build AI Systems That Actually Ship.</span>
      {/* Reserve final text box dimensions from frame 0 to eliminate CLS during typing */}
      <span aria-hidden="true" className="grid text-white">
        <span className="col-start-1 row-start-1 invisible select-none pointer-events-none">
          I Build AI Systems
        </span>
        <span className="col-start-1 row-start-1">
          {typedLine1}
          {activeCursor === 'line1' && (
            <span className="inline-block relative w-0 h-[0.75em] align-middle overflow-visible">
              <span className="absolute left-1.5 top-0 w-[3px] h-full bg-white animate-pulse" />
            </span>
          )}
        </span>
      </span>
      <span aria-hidden="true" className="grid text-[#A1A1A1] transition-colors duration-200 hover:text-white mt-2 sm:mt-3">
        <span className="col-start-1 row-start-1 invisible select-none pointer-events-none">
          That Actually Ship.
        </span>
        <span className="col-start-1 row-start-1">
          {typedLine2}
          {activeCursor === 'line2' && (
            <span className="inline-block relative w-0 h-[0.75em] align-middle overflow-visible">
              <span className="absolute left-1.5 top-0 w-[3px] h-full bg-[#A1A1A1] animate-pulse" />
            </span>
          )}
        </span>
      </span>
    </h1>
  );
}
