'use client';

import { useEffect, useRef, type MutableRefObject } from 'react';

export type HeroPhase = 'typing' | 'name' | 'buttons' | 'all';

interface HeroTypewriterProps {
  onPhaseChange: (phase: HeroPhase) => void;
}

const LINE_1 = 'I Build AI Systems';
const LINE_2 = 'That Actually Ship.';

function renderWords(
  text: string,
  startIndex: number,
  refs: MutableRefObject<(HTMLSpanElement | null)[]>,
) {
  const words = text.split(' ');
  let cursor = startIndex;

  return words.map((word, wordIdx) => {
    const wordStart = cursor;
    cursor += word.length + (wordIdx < words.length - 1 ? 1 : 0);

    return (
      <span key={`${startIndex}-${wordIdx}`}>
        <span className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch, charIdx) => {
            const index = wordStart + charIdx;
            return (
              <span
                key={index}
                ref={(el) => {
                  refs.current[index] = el;
                }}
                className="tw-char"
              >
                {ch}
              </span>
            );
          })}
        </span>
        {wordIdx < words.length - 1 && (
          <span
            ref={(el) => {
              refs.current[wordStart + word.length] = el;
            }}
            className="tw-char"
          >
            {' '}
          </span>
        )}
      </span>
    );
  });
}

export function HeroTypewriter({ onPhaseChange }: HeroTypewriterProps) {
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const isReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isAutomated =
      typeof navigator !== 'undefined' && Boolean((navigator as { webdriver?: boolean }).webdriver);

    const totalLine1 = LINE_1.length;
    const totalChars = LINE_1.length + LINE_2.length;

    const triggerHomeReady = () => {
      if (typeof document !== 'undefined') {
        document.body.classList.add('hero-ready');
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hero-typing-complete'));
      }
    };

    let activeCursorIdx = -1;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let isMounted = true;
    let isCompleted = false;

    const setCursorAt = (idx: number) => {
      if (activeCursorIdx >= 0) {
        charRefs.current[activeCursorIdx]?.classList.remove('tw-cursor');
      }
      activeCursorIdx = idx;
      if (idx >= 0) {
        charRefs.current[idx]?.classList.add('tw-cursor');
      }
    };

    const revealChar = (idx: number) => {
      const el = charRefs.current[idx];
      if (el) el.style.opacity = '1';
      setCursorAt(idx);
    };

    const completeHero = () => {
      if (isCompleted || !isMounted) return;
      isCompleted = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      for (let i = 0; i < totalChars; i++) {
        const el = charRefs.current[i];
        if (el) el.style.opacity = '1';
      }
      setCursorAt(-1);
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
      (typeof performance !== 'undefined' && (performance as { navigation?: { type?: number } }).navigation?.type === 1);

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

    // Typing cadence matches original phrase pauses with zero React re-renders and zero layout shifts.
    const aiStart = 'I Build '.length;
    const aiEnd = aiStart + 'AI'.length;
    let idx = 0;

    const step = () => {
      if (!isMounted || isCompleted) return;
      if (idx < totalChars) {
        revealChar(idx);
        idx++;

        let delay = 20;
        if (idx === aiEnd) {
          delay = 120;
        } else if (idx === totalLine1) {
          delay = 80;
        } else if (idx < aiStart) {
          delay = 26;
        } else if (idx < aiEnd) {
          delay = 36;
        } else if (idx < totalLine1) {
          delay = 22;
        }

        timeoutId = setTimeout(step, delay);
      } else {
        timeoutId = setTimeout(() => {
          if (!isMounted || isCompleted) return;
          setCursorAt(-1);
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

    timeoutId = setTimeout(step, 30);

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      setCursorAt(-1);
      window.removeEventListener('scroll', onEarlyScroll);
    };
  }, [onPhaseChange]);

  return (
    <h1 className="text-[clamp(2.75rem,7.5vw,6.5rem)] sm:text-[7vw] md:text-[6.5vw] lg:text-[6vw] font-black tracking-tighter leading-[0.98] sm:leading-[1.0] uppercase break-words overflow-visible">
      <span className="sr-only">I Build AI Systems That Actually Ship.</span>
      <span aria-hidden="true" className="block text-white">
        {renderWords(LINE_1, 0, charRefs)}
      </span>
      <span aria-hidden="true" className="block text-[#A1A1A1] transition-colors duration-200 hover:text-white mt-2 sm:mt-3">
        {renderWords(LINE_2, LINE_1.length, charRefs)}
      </span>
    </h1>
  );
}
