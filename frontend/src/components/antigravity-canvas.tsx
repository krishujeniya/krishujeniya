'use client';

import { useEffect, useRef } from 'react';
import { AntigravityEngine } from '@/lib/motion/antigravity-engine';
import { AntigravityConfig } from '@/lib/motion/motion-config';

interface AntigravityCanvasProps {
  className?: string;
  config?: Partial<AntigravityConfig>;
  active?: boolean;
}

export function AntigravityCanvas({ className = '', config, active = true }: AntigravityCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AntigravityEngine | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isAutomated = Boolean(typeof navigator !== 'undefined' && (navigator as any).webdriver);
    const supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window;

    let isInitialized = false;
    let isDisposed = false;
    let isIntersecting = false;
    let cachedRect: DOMRect | null = null;
    let scrollEndTimer: ReturnType<typeof setTimeout> | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let startupObserver: IntersectionObserver | null = null;
    let cleanupActiveListeners: (() => void) | null = null;

    const initEngine = () => {
      if (isInitialized || isDisposed) return;
      isInitialized = true;

      const engine = new AntigravityEngine(config);
      engineRef.current = engine;
      engine.initialize(canvas);

      const updateCachedBounds = () => {
        if (isIntersecting) {
          cachedRect = container.getBoundingClientRect();
          engine.refreshBounds(cachedRect);
        }
      };

      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            engine.resize(width, height);
            if (motionMedia.matches || isAutomated) {
              engine.renderStaticFrame();
            }
          }
        }
        updateCachedBounds();
      });
      resizeObserver.observe(container);

      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            isIntersecting = entry.isIntersecting;
            engine.setIntersecting(isIntersecting);
            if (isIntersecting) {
              cachedRect = container.getBoundingClientRect();
              engine.refreshBounds(cachedRect);
            }
          }
        },
        { threshold: 0.05 }
      );
      intersectionObserver.observe(container);

      const syncMotion = () => {
        if (motionMedia.matches || isAutomated) {
          engine.pause();
          engine.renderStaticFrame();
        } else {
          engine.start();
          if (isIntersecting) {
            engine.resume();
          }
        }
      };
      syncMotion();
      motionMedia.addEventListener('change', syncMotion);

      const onPointerMove = (e: PointerEvent) => {
        if (!isIntersecting) return;
        if (!cachedRect) {
          cachedRect = container.getBoundingClientRect();
          engine.refreshBounds(cachedRect);
        }
        const isInside =
          e.clientX >= cachedRect.left &&
          e.clientX <= cachedRect.right &&
          e.clientY >= cachedRect.top &&
          e.clientY <= cachedRect.bottom;

        if (isInside) {
          engine.updatePointer(e.clientX, e.clientY, true);
        } else {
          engine.updatePointer(-9999, -9999, false);
        }
      };

      const onPointerEnter = (e: PointerEvent) => {
        if (!isIntersecting) return;
        if (!cachedRect) {
          cachedRect = container.getBoundingClientRect();
          engine.refreshBounds(cachedRect);
        }
        const isInside =
          e.clientX >= cachedRect.left &&
          e.clientX <= cachedRect.right &&
          e.clientY >= cachedRect.top &&
          e.clientY <= cachedRect.bottom;

        if (isInside) {
          engine.updatePointer(e.clientX, e.clientY, true);
        }
      };

      const onPointerLeave = () => {
        engine.updatePointer(-9999, -9999, false);
      };

      const onScrollEnd = () => {
        if (scrollEndTimer) {
          clearTimeout(scrollEndTimer);
          scrollEndTimer = null;
        }
        if (isIntersecting) {
          cachedRect = container.getBoundingClientRect();
          engine.refreshBounds(cachedRect);
        }
        engine.setScrolling(false);
      };

      const onScroll = () => {
        cachedRect = null;
        engine.setScrolling(true);
        if (!supportsScrollEnd) {
          if (scrollEndTimer) clearTimeout(scrollEndTimer);
          scrollEndTimer = setTimeout(onScrollEnd, 120);
        }
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerenter', onPointerEnter, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      if (supportsScrollEnd) {
        window.addEventListener('scrollend', onScrollEnd, { passive: true });
      }

      cleanupActiveListeners = () => {
        if (scrollEndTimer) clearTimeout(scrollEndTimer);
        motionMedia.removeEventListener('change', syncMotion);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerenter', onPointerEnter);
        document.removeEventListener('pointerleave', onPointerLeave);
        window.removeEventListener('scroll', onScroll);
        if (supportsScrollEnd) {
          window.removeEventListener('scrollend', onScrollEnd);
        }
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        engine.destroy();
        engineRef.current = null;
      };
    };

    // Defer particle allocation and scroll/pointer listeners until the canvas nears the viewport and the main thread is idle.
    let idleId: number | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleInit = () => {
      if (isInitialized || isDisposed || idleId !== null || idleTimer !== null) return;
      if (motionMedia.matches || isAutomated) {
        initEngine();
        return;
      }
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        idleId = window.requestIdleCallback(
          () => {
            idleId = null;
            initEngine();
          },
          { timeout: 1000 }
        );
      } else {
        idleTimer = setTimeout(() => {
          idleTimer = null;
          initEngine();
        }, 350);
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      startupObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              startupObserver?.disconnect();
              startupObserver = null;
              scheduleInit();
              break;
            }
          }
        },
        { rootMargin: '250px 0px' }
      );
      startupObserver.observe(container);
    } else {
      scheduleInit();
    }

    return () => {
      isDisposed = true;
      if (idleId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (idleTimer !== null) {
        clearTimeout(idleTimer);
      }
      startupObserver?.disconnect();
      cleanupActiveListeners?.();
    };
  }, [config, active]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full pointer-events-none block"
      />
    </div>
  );
}
