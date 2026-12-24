'use client';

import { useEffect } from 'react';
import type gsap from 'gsap';

const REVEAL_SELECTOR = '.scroll-reveal, .scroll-reveal-left, .scroll-reveal-right, .scroll-reveal-scale';

export function useGsapAnimations() {
  useEffect(() => {
    let isDisposed = false;
    let context: gsap.Context | undefined;
    let revealObserver: IntersectionObserver | null = null;
    let footerObserver: IntersectionObserver | null = null;
    let cleanupFallbackScroll: (() => void) | null = null;

    const raf = requestAnimationFrame(() => {
      const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isAutomated = typeof navigator !== 'undefined' && Boolean(navigator.webdriver);

      if (noMotion || isAutomated) {
        return;
      }

      // Fallback only for browsers lacking native CSS Scroll-Driven Animations.
      // Brave/Chromium 115+, Firefox 159+, and Safari 26+ run .scroll-reveal* on the compositor thread.
      const supportsViewTimeline =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

      if (!supportsViewTimeline && typeof IntersectionObserver !== 'undefined') {
        const revealEls = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
        if (revealEls.length > 0) {
          document.documentElement.classList.add('scroll-reveal-js-ready');
          const pending = new Set<HTMLElement>();

          const markRevealed = (el: HTMLElement) => {
            el.classList.add('is-revealed');
            pending.delete(el);
            revealObserver?.unobserve(el);
          };

          revealObserver = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) {
                  markRevealed(entry.target as HTMLElement);
                }
              }
            },
            { rootMargin: '120px 0px 0px 0px', threshold: 0 }
          );

          const viewportBottom = window.innerHeight;
          for (const el of revealEls) {
            if (el.getBoundingClientRect().top < viewportBottom + 120) {
              el.classList.add('is-revealed');
            } else {
              pending.add(el);
              revealObserver.observe(el);
            }
          }

          const settlePassed = () => {
            if (pending.size === 0) return;
            const limit = window.innerHeight + 120;
            for (const el of Array.from(pending)) {
              if (el.getBoundingClientRect().top < limit) {
                markRevealed(el);
              }
            }
          };

          const supportsScrollEnd = 'onscrollend' in window;
          if (supportsScrollEnd) {
            window.addEventListener('scrollend', settlePassed, { passive: true });
          }
          window.addEventListener('resize', settlePassed, { passive: true });
          cleanupFallbackScroll = () => {
            if (supportsScrollEnd) {
              window.removeEventListener('scrollend', settlePassed);
            }
            window.removeEventListener('resize', settlePassed);
            document.documentElement.classList.remove('scroll-reveal-js-ready');
          };
        }
      }

      // Lazy-load GSAP only when the footer nears the viewport so mobile initial load skips the gsap chunk.
      const footerContainer = document.querySelector('footer') as HTMLElement | null;
      const nameBanner = document.querySelector('.footer-brand-title') as HTMLElement | null;
      const float1 = document.querySelector('.floating-letter-1') as HTMLElement | null;
      const float2 = document.querySelector('.floating-letter-2') as HTMLElement | null;
      const float3 = document.querySelector('.floating-letter-3') as HTMLElement | null;
      const floatingLetters = [float1, float2, float3].filter(Boolean) as HTMLElement[];
      const triggerTarget = nameBanner || footerContainer;

      if (!triggerTarget || floatingLetters.length === 0) {
        return;
      }

      let gsapLoaded = false;
      let startLiftoff: (() => void) | null = null;
      let returnToRealPlace: (() => void) | null = null;
      let resetMotion: (() => void) | null = null;
      let pendingVisible = false;

      const loadFooterGsap = () => {
        if (gsapLoaded) return;
        gsapLoaded = true;
        void import('gsap').then((mod) => {
          if (isDisposed) return;
          const gsapInstance = mod.default;

          context = gsapInstance.context(() => {
            // Letters default to opacity: 1 and transform: none in CSS; avoid mount-time gsap.set forced reflow.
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
              if (floatingLetters.length) gsapInstance.killTweensOf(floatingLetters);
            };

            startLiftoff = () => {
              if (isLifted) return;
              isLifted = true;
              killAllMotion();
              setWillChange(true);

              const tl = gsapInstance.timeline({ defaults: { ease: 'power3.out' } });
              activeTimeline = tl;

              if (float1) tl.to(float1, { yPercent: -20, rotate: -2, duration: 1.0 }, 0.05);
              if (float2) tl.to(float2, { yPercent: -45, rotate: -5, duration: 1.2 }, 0.12);
              if (float3) tl.to(float3, { yPercent: -75, rotate: -8, duration: 1.4 }, 0.2);

              tl.add(() => {
                activeTimeline = null;
                if (float1) {
                  idleTweens.push(
                    gsapInstance.to(float1, { yPercent: -28, rotate: -1, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' })
                  );
                }
                if (float2) {
                  idleTweens.push(
                    gsapInstance.to(float2, { yPercent: -55, rotate: -6.5, duration: 2.7, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.15 })
                  );
                }
                if (float3) {
                  idleTweens.push(
                    gsapInstance.to(float3, { yPercent: -88, rotate: -9.5, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: 0.3 })
                  );
                }
              });
            };

            returnToRealPlace = () => {
              if (!isLifted) return;
              isLifted = false;
              killAllMotion();
              const tl = gsapInstance.timeline({
                defaults: { ease: 'power2.inOut', duration: 0.6 },
                onComplete: () => setWillChange(false),
              });
              activeTimeline = tl;
              if (float1) tl.to(float1, { yPercent: 0, rotate: 0 }, 0);
              if (float2) tl.to(float2, { yPercent: 0, rotate: 0 }, 0.04);
              if (float3) tl.to(float3, { yPercent: 0, rotate: 0 }, 0.08);
            };

            resetMotion = () => {
              killAllMotion();
              setWillChange(false);
              isLifted = false;
            };

            if (pendingVisible) {
              startLiftoff();
            }
          });
        });
      };

      footerObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              pendingVisible = true;
              if (startLiftoff) {
                startLiftoff();
              } else {
                loadFooterGsap();
              }
            } else if (entry.boundingClientRect.top > 0) {
              pendingVisible = false;
              returnToRealPlace?.();
            } else {
              pendingVisible = false;
              resetMotion?.();
            }
          }
        },
        { threshold: 0.15 }
      );
      footerObserver.observe(triggerTarget);
    });

    return () => {
      isDisposed = true;
      cancelAnimationFrame(raf);
      revealObserver?.disconnect();
      footerObserver?.disconnect();
      cleanupFallbackScroll?.();
      context?.revert();
    };
  }, []);
}
