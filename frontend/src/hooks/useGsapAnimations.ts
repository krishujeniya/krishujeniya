'use client';

import { useEffect } from 'react';
import gsap from 'gsap';

interface RevealConfig {
  y?: number;
  x?: number;
  scale?: number;
  duration?: number;
  delay?: number;
  floatAfter?: boolean;
}

const MAX_BATCH_STAGGER = 0.2;
const BATCH_STAGGER_STEP = 0.05;

export function useGsapAnimations() {
  useEffect(() => {
    let context: gsap.Context | undefined;
    let revealObserver: IntersectionObserver | null = null;
    let footerObserver: IntersectionObserver | null = null;
    let scrollEndTimer: ReturnType<typeof setTimeout> | null = null;
    let cleanupScroll: (() => void) | null = null;

    // Give React one frame to finish painting before querying DOM
    const raf = requestAnimationFrame(() => {
      context = gsap.context(() => {
        const mm = gsap.matchMedia();

        mm.add(
          {
            noMotion: '(prefers-reduced-motion: reduce)',
            motion: '(prefers-reduced-motion: no-preference)',
          },
          (ctx) => {
            const { noMotion } = (ctx as unknown as { conditions: { noMotion: boolean } }).conditions;
            const skipMotion = noMotion || (typeof navigator !== 'undefined' && navigator.webdriver);

            // Reduced motion or automated runner: make everything visible immediately
            if (skipMotion) {
              gsap.set('section, section *', { opacity: 1, visibility: 'visible' });
              return;
            }

            // ── 0. Hero entrance ──
            const heroH1 = document.querySelector('#home h1') as HTMLElement | null;
            if (heroH1) {
              gsap.set(heroH1, { opacity: 1, y: 0, clearProps: 'transform' });
            }

            // Shared batched IntersectionObserver replaces 40+ ScrollTrigger instances (O(1) scroll overhead).
            const pendingReveals = new Map<HTMLElement, RevealConfig>();
            const inFlightReveals = new Set<HTMLElement>();

            const snapElementVisible = (el: HTMLElement) => {
              pendingReveals.delete(el);
              inFlightReveals.delete(el);
              revealObserver?.unobserve(el);
              gsap.killTweensOf(el);
              gsap.set(el, { opacity: 1, y: 0, x: 0, scale: 1, clearProps: 'transform' });
            };

            const revealElement = (el: HTMLElement, cfg: RevealConfig, batchDelay: number, fastSettle = false) => {
              if (!pendingReveals.has(el)) return;
              pendingReveals.delete(el);
              revealObserver?.unobserve(el);
              inFlightReveals.add(el);

              const duration = fastSettle ? 0.15 : (cfg.duration ?? 0.65);
              const delay = fastSettle ? 0 : ((cfg.delay ?? 0) + batchDelay);

              gsap.to(el, {
                opacity: 1,
                y: 0,
                x: 0,
                scale: 1,
                duration,
                delay,
                ease: fastSettle ? 'power2.out' : 'power3.out',
                clearProps: 'transform',
                onComplete: () => {
                  inFlightReveals.delete(el);
                  if (cfg.floatAfter && !fastSettle) {
                    gsap.to(el, {
                      y: -12,
                      duration: 1.5,
                      repeat: 1,
                      yoyo: true,
                      ease: 'sine.inOut',
                      clearProps: 'transform',
                    });
                  }
                },
              });
            };

            revealObserver = new IntersectionObserver(
              (entries) => {
                let batchIndex = 0;
                for (const entry of entries) {
                  if (!entry.isIntersecting) continue;
                  const el = entry.target as HTMLElement;
                  const cfg = pendingReveals.get(el);
                  if (!cfg) continue;
                  const batchDelay = Math.min(batchIndex * BATCH_STAGGER_STEP, MAX_BATCH_STAGGER);
                  batchIndex++;
                  revealElement(el, cfg, batchDelay, false);
                }
              },
              { rootMargin: '0px 0px -6% 0px', threshold: 0.01 }
            );

            const registerReveal = (selector: string, opts: RevealConfig = {}) => {
              const els = gsap.utils.toArray<HTMLElement>(selector);
              if (!els.length) return;

              const viewportBottom = window.innerHeight;
              const toHide: HTMLElement[] = [];

              for (const el of els) {
                const rect = el.getBoundingClientRect();
                // Keep elements already inside or above the viewport visible immediately (no flash or Obscura IO race).
                if (rect.top < viewportBottom) {
                  gsap.set(el, { opacity: 1, y: 0, x: 0, scale: 1, clearProps: 'transform' });
                } else {
                  toHide.push(el);
                }
              }

              if (!toHide.length) return;
              const { y = 40, x = 0, scale = 1 } = opts;
              gsap.set(toHide, { opacity: 0, y, x, scale });

              for (const el of toHide) {
                pendingReveals.set(el, opts);
                revealObserver?.observe(el);
              }
            };

            // ── 1. About section ──
            registerReveal('#about .aspect-square', { y: 0, scale: 0.9, duration: 0.9, floatAfter: true });
            registerReveal('#about .grid.md\\:grid-cols-3 > div', { y: 32, duration: 0.7 });

            // ── 2. Experience rows & heading ──
            registerReveal('#experience h2', { y: 50, duration: 0.85 });
            registerReveal('#experience .space-y-12 > div', { x: -32, y: 0, duration: 0.7 });

            // ── 3. Services cards & heading ──
            registerReveal('#services h2', { y: 45, duration: 0.75 });
            registerReveal('#services .grid > div', { y: 44, duration: 0.7 });

            // ── 4. Projects carousel cards ──
            registerReveal('#projects [role="button"]', { y: 32, duration: 0.55 });

            // ── 5. Documents / Resources carousel cards ──
            registerReveal('#documents h2', { y: 28, duration: 0.4 });
            registerReveal('#documents .document-card', { scale: 0.96, y: 15, duration: 0.35 });

            // ── 6. Testimonials ──
            registerReveal('#testimonials h2', { y: 28, duration: 0.4 });
            registerReveal('#testimonials .grid > div', { y: 28, duration: 0.4 });

            // ── 7. Contact columns ──
            registerReveal('#contact .lg\\:col-span-6:first-child', { x: -40, y: 0, duration: 0.8 });
            registerReveal('#contact .lg\\:col-span-6:last-child', { x: 40, y: 0, duration: 0.8, delay: 0.08 });

            // Fast-scroll safety net: settle passed/skipped elements and snap off-screen tweens immediately.
            const settlePassedElements = () => {
              const viewportBottom = window.innerHeight;
              if (pendingReveals.size > 0) {
                for (const [el, cfg] of Array.from(pendingReveals.entries())) {
                  const rect = el.getBoundingClientRect();
                  if (rect.bottom < 0) {
                    snapElementVisible(el);
                  } else if (rect.top < viewportBottom) {
                    revealElement(el, cfg, 0, true);
                  }
                }
              }
              if (inFlightReveals.size > 0) {
                for (const el of Array.from(inFlightReveals)) {
                  const rect = el.getBoundingClientRect();
                  if (rect.bottom < 0) {
                    snapElementVisible(el);
                  }
                }
              }
            };

            const supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window;
            const onScrollFallback = () => {
              if (scrollEndTimer) clearTimeout(scrollEndTimer);
              scrollEndTimer = setTimeout(settlePassedElements, 120);
            };

            if (supportsScrollEnd) {
              window.addEventListener('scrollend', settlePassedElements, { passive: true });
            }
            window.addEventListener('scroll', onScrollFallback, { passive: true });
            window.addEventListener('resize', settlePassedElements, { passive: true });
            // Immediately settle any elements already inside/above the viewport when raf runs.
            settlePassedElements();

            cleanupScroll = () => {
              if (scrollEndTimer) {
                clearTimeout(scrollEndTimer);
                scrollEndTimer = null;
              }
              if (supportsScrollEnd) {
                window.removeEventListener('scrollend', settlePassedElements);
              }
              window.removeEventListener('scroll', onScrollFallback);
              window.removeEventListener('resize', settlePassedElements);
            };

            // ── 8. Footer Antigravity Liftoff & Floating Flow (IntersectionObserver) ──
            const footerContainer = document.querySelector('footer') as HTMLElement | null;
            const nameBanner = document.querySelector('.footer-brand-title') as HTMLElement | null;
            const groundedLetters = gsap.utils.toArray<HTMLElement>('.footer-brand-title .footer-letter:not(.floating-letter)');
            const float1 = document.querySelector('.floating-letter-1') as HTMLElement | null;
            const float2 = document.querySelector('.floating-letter-2') as HTMLElement | null;
            const float3 = document.querySelector('.floating-letter-3') as HTMLElement | null;
            const floatingLetters = [float1, float2, float3].filter(Boolean) as HTMLElement[];

            if ((footerContainer || nameBanner) && (groundedLetters.length || floatingLetters.length)) {
              gsap.set(groundedLetters, { opacity: 1, yPercent: 0, y: 0 });
              gsap.set(floatingLetters, { opacity: 1, yPercent: 0, rotate: 0 });

              let activeTimeline: gsap.core.Timeline | null = null;
              let idleTweens: gsap.core.Tween[] = [];
              let isLifted = false;

              const setWillChange = (enabled: boolean) => {
                for (const letter of floatingLetters) {
                  letter.style.willChange = enabled ? 'transform' : '';
                }
              };

              const killAllMotion = () => {
                if (activeTimeline) {
                  activeTimeline.kill();
                  activeTimeline = null;
                }
                idleTweens.forEach((t) => t.kill());
                idleTweens = [];
                if (floatingLetters.length) gsap.killTweensOf(floatingLetters);
              };

              const startLiftoff = () => {
                if (isLifted) return;
                isLifted = true;
                killAllMotion();
                setWillChange(true);

                const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
                activeTimeline = tl;

                if (float1) tl.to(float1, { yPercent: -20, rotate: -2, duration: 1.0 }, 0.05);
                if (float2) tl.to(float2, { yPercent: -45, rotate: -5, duration: 1.2 }, 0.12);
                if (float3) tl.to(float3, { yPercent: -75, rotate: -8, duration: 1.4 }, 0.2);

                tl.add(() => {
                  activeTimeline = null;
                  if (float1) {
                    idleTweens.push(
                      gsap.to(float1, { yPercent: -28, rotate: -1, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' })
                    );
                  }
                  if (float2) {
                    idleTweens.push(
                      gsap.to(float2, { yPercent: -55, rotate: -6.5, duration: 2.7, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.15 })
                    );
                  }
                  if (float3) {
                    idleTweens.push(
                      gsap.to(float3, { yPercent: -88, rotate: -9.5, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.3 })
                    );
                  }
                });
              };

              const returnToRealPlace = () => {
                if (!isLifted) return;
                isLifted = false;
                killAllMotion();
                const tl = gsap.timeline({
                  defaults: { ease: 'power2.inOut', duration: 0.6 },
                  onComplete: () => setWillChange(false),
                });
                activeTimeline = tl;
                if (float1) tl.to(float1, { yPercent: 0, rotate: 0 }, 0);
                if (float2) tl.to(float2, { yPercent: 0, rotate: 0 }, 0.04);
                if (float3) tl.to(float3, { yPercent: 0, rotate: 0 }, 0.08);
              };

              const triggerTarget = nameBanner || footerContainer;
              if (triggerTarget) {
                footerObserver = new IntersectionObserver(
                  (entries) => {
                    for (const entry of entries) {
                      if (entry.isIntersecting) {
                        startLiftoff();
                      } else if (entry.boundingClientRect.top > 0) {
                        returnToRealPlace();
                      } else {
                        // Pause infinite idle loops when scrolled far past footer (unlikely but clean)
                        killAllMotion();
                        setWillChange(false);
                        isLifted = false;
                      }
                    }
                  },
                  { threshold: 0.35 }
                );
                footerObserver.observe(triggerTarget);
              }
            }
          }
        );
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      revealObserver?.disconnect();
      footerObserver?.disconnect();
      cleanupScroll?.();
      context?.revert();
    };
  }, []);
}
