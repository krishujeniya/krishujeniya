'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const CustomCursorChunk = dynamic(
  () => import('./custom-cursor').then((m) => m.CustomCursor),
  { ssr: false },
);

const ChatBotChunk = dynamic(
  () => import('./chat-bot').then((m) => m.ChatBot),
  { ssr: false },
);

export const AntigravityCanvas = dynamic(
  () => import('./antigravity-canvas').then((m) => m.AntigravityCanvas),
  { ssr: false },
);

export function DynamicCustomCursor() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const hoverMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => {
      const isAutomated = Boolean(typeof navigator !== 'undefined' && navigator.webdriver);
      setEnabled(hoverMedia.matches && !isAutomated);
    };
    sync();
    hoverMedia.addEventListener('change', sync);
    return () => hoverMedia.removeEventListener('change', sync);
  }, []);

  return enabled ? <CustomCursorChunk /> : null;
}

export function DynamicChatBot() {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isAutomated = Boolean(typeof navigator !== 'undefined' && navigator.webdriver);
    if (isReduced || isAutomated || document.body.classList.contains('hero-ready')) {
      setShouldLoad(true);
      return;
    }

    const handleReady = () => setShouldLoad(true);
    window.addEventListener('hero-typing-complete', handleReady, { once: true });
    const fallbackTimer = setTimeout(() => setShouldLoad(true), 12000);

    return () => {
      window.removeEventListener('hero-typing-complete', handleReady);
      clearTimeout(fallbackTimer);
    };
  }, []);

  return shouldLoad ? <ChatBotChunk /> : null;
}
