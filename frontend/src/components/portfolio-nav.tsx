'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Mail } from 'lucide-react';

const SECTIONS = ['home', 'about', 'experience', 'services', 'projects', 'documents', 'testimonials', 'contact'] as const;
const NAV_ITEMS = ['about', 'experience', 'services', 'projects', 'documents', 'testimonials', 'contact'] as const;
const MOBILE_ITEMS = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'services', label: 'Services' },
    { id: 'projects', label: 'Projects' },
    { id: 'documents', label: 'Documents' },
    { id: 'testimonials', label: 'Testimonials' },
    { id: 'contact', label: 'Contact' },
] as const;

interface PortfolioNavProps {
    isAllVisible: boolean;
    basePath: string;
    onNavigate: (id: string) => void;
}

export function PortfolioNav({ isAllVisible, basePath, onNavigate }: PortfolioNavProps) {
    const [activeSection, setActiveSection] = useState<string>('home');
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
    const mobileNavRef = useRef<HTMLDivElement | null>(null);
    const mobileNavToggleRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
        const visibleSections = new Map<string, number>();
        let sectionObserver: IntersectionObserver | null = null;
        let settleTimer: ReturnType<typeof setTimeout> | null = null;
        const supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window;

        const computeActiveFromLayout = () => {
            if (window.scrollY < 100) {
                setActiveSection((prev) => (prev === 'home' ? prev : 'home'));
                return;
            }
            const threshold = window.innerHeight * 0.35;
            let activeId = 'home';
            for (const id of SECTIONS) {
                const el = document.getElementById(id);
                if (!el) continue;
                if (el.getBoundingClientRect().top <= threshold) {
                    activeId = id;
                }
            }
            setActiveSection((prev) => (prev === activeId ? prev : activeId));
        };

        const updateActiveFromVisible = () => {
            if (window.scrollY < 100) {
                setActiveSection((prev) => (prev === 'home' ? prev : 'home'));
                return;
            }
            for (let i = SECTIONS.length - 1; i >= 0; i--) {
                const id = SECTIONS[i];
                if (visibleSections.has(id)) {
                    setActiveSection((prev) => (prev === id ? prev : id));
                    return;
                }
            }
        };

        if (typeof IntersectionObserver !== 'undefined') {
            sectionObserver = new IntersectionObserver(
                (entries) => {
                    for (const entry of entries) {
                        const id = entry.target.id;
                        if (entry.isIntersecting) {
                            visibleSections.set(id, entry.intersectionRatio);
                        } else {
                            visibleSections.delete(id);
                        }
                    }
                    updateActiveFromVisible();
                },
                { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
            );

            for (const id of SECTIONS) {
                const el = document.getElementById(id);
                if (el) sectionObserver.observe(el);
            }
        }

        const onScrollEnd = () => {
            if (settleTimer) {
                clearTimeout(settleTimer);
                settleTimer = null;
            }
            computeActiveFromLayout();
        };

        const onScrollFallback = () => {
            if (settleTimer) clearTimeout(settleTimer);
            settleTimer = setTimeout(onScrollEnd, 100);
        };

        const onSectionChange = (event: Event) => {
            const nextId = (event as CustomEvent<string>).detail;
            if (nextId && (SECTIONS as readonly string[]).includes(nextId)) {
                setActiveSection((prev) => (prev === nextId ? prev : nextId));
            }
        };

        // Skip synchronous mount-time layout read (activeSection defaults to 'home'; sectionObserver handles scrolled loads without forced reflow).
        if (supportsScrollEnd) {
            window.addEventListener('scrollend', onScrollEnd, { passive: true });
        } else {
            window.addEventListener('scroll', onScrollFallback, { passive: true });
        }
        window.addEventListener('portfolio-section-change', onSectionChange);

        return () => {
            if (settleTimer) clearTimeout(settleTimer);
            sectionObserver?.disconnect();
            if (supportsScrollEnd) {
                window.removeEventListener('scrollend', onScrollEnd);
            } else {
                window.removeEventListener('scroll', onScrollFallback);
            }
            window.removeEventListener('portfolio-section-change', onSectionChange);
        };
    }, []);

    useEffect(() => {
        if (!isMobileNavOpen) return;
        const handleClickOutside = (e: MouseEvent | TouchEvent) => {
            if (mobileNavRef.current && !mobileNavRef.current.contains(e.target as Node)) {
                setIsMobileNavOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMobileNavOpen(false);
                mobileNavToggleRef.current?.focus();
            }
        };
        const handleResize = () => {
            if (window.innerWidth >= 768) {
                setIsMobileNavOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside, { passive: true });
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('resize', handleResize, { passive: true });
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('resize', handleResize);
        };
    }, [isMobileNavOpen]);

    return (
        <nav
            className={`fixed top-3 sm:top-5 inset-x-3 sm:inset-x-6 md:inset-x-8 max-w-[1440px] mx-auto z-[100] transition-[transform,opacity] duration-300 ease-out rounded-full flex items-center justify-between px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 bg-[#050505]/95 border border-white/10 ${
                isAllVisible
                    ? 'translate-y-0 opacity-100 pointer-events-auto'
                    : '-translate-y-8 opacity-0 pointer-events-none'
            }`}
        >
            {/* Left: Brand Name & Mobile Dropdown */}
            <div className="flex-1 flex items-center justify-start min-w-[120px]">
                <div ref={mobileNavRef} className="relative md:hidden">
                    <button
                        ref={mobileNavToggleRef}
                        type="button"
                        onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                        aria-expanded={isMobileNavOpen}
                        aria-haspopup="true"
                        aria-controls="mobile-menu"
                        aria-label="Toggle mobile menu"
                        className="flex items-center gap-1.5 text-xs font-black tracking-tighter text-white py-1 px-1.5 rounded-full hover:bg-white/10 active:scale-95 transition-[background-color,transform] duration-150 outline-none"
                    >
                        <span className="truncate max-w-[130px]">
                            {activeSection === 'home' ? (
                                <>KRISH <span className="text-[#A1A1A1]">UJENIYA</span></>
                            ) : activeSection.toUpperCase()}
                        </span>
                        <ChevronDown
                            size={14}
                            className={`transition-transform duration-300 shrink-0 text-[#A1A1A1] ${isMobileNavOpen ? 'rotate-180 text-white' : 'rotate-0'}`}
                            aria-hidden="true"
                        />
                    </button>

                    {isMobileNavOpen && (
                        <div
                            id="mobile-menu"
                            role="region"
                            aria-label="Sections menu"
                            className="absolute top-full left-0 mt-3 w-48 bg-[#050505]/95 border border-white/10 rounded-2xl p-2 shadow-2xl z-[150] flex flex-col gap-1"
                        >
                            {MOBILE_ITEMS.map((section) => (
                                <a
                                    key={section.id}
                                    href={section.id === 'home' ? basePath : `#${section.id}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onNavigate(section.id);
                                        setActiveSection(section.id);
                                        setIsMobileNavOpen(false);
                                    }}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-left text-[11px] font-black uppercase tracking-[0.2em] rounded-xl transition-colors duration-150 ${
                                        activeSection === section.id
                                            ? 'bg-white text-black font-black'
                                            : 'text-[#A1A1A1] hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                    <span>{section.label}</span>
                                    {activeSection === section.id && (
                                        <div className="w-1.5 h-1.5 rounded-full bg-black shrink-0" />
                                    )}
                                </a>
                            ))}
                        </div>
                    )}
                </div>

                {/* Desktop Brand Title */}
                <a
                    href={basePath}
                    className="hidden md:flex text-sm sm:text-base font-black tracking-tighter cursor-pointer hover:opacity-70 transition-opacity whitespace-nowrap outline-none items-center gap-2 no-underline text-inherit"
                    onClick={(e) => {
                        e.preventDefault();
                        onNavigate('home');
                    }}
                >
                    KRISH <span className="text-[#A1A1A1]">UJENIYA</span>
                </a>
            </div>

            {/* Center: Desktop Navigation Links (About to Contact) */}
            <div className="hidden md:flex items-center justify-center gap-6 lg:gap-8 overflow-x-auto no-scrollbar">
                {NAV_ITEMS.map((item) => (
                    <a
                        key={item}
                        href={`#${item}`}
                        onClick={(e) => {
                            e.preventDefault();
                            onNavigate(item);
                        }}
                        className={`text-[10px] font-black uppercase tracking-[0.25em] transition-colors duration-150 hover:text-white py-1.5 whitespace-nowrap animated-underline ${activeSection === item ? 'text-white' : 'text-white/60'}`}
                        aria-current={activeSection === item ? 'page' : undefined}
                    >
                        {item}
                    </a>
                ))}
            </div>

            {/* Right: Hire Me CTA */}
            <div className="flex-1 flex items-center justify-end min-w-[120px]">
                <a
                    href="#contact"
                    onClick={(e) => {
                        e.preventDefault();
                        onNavigate('contact');
                        setActiveSection('contact');
                    }}
                    aria-label="Hire me for your next project"
                    className="flex items-center gap-2 bg-white text-black text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] px-4 sm:px-5 py-2 rounded-full transition-[background-color,transform] duration-200 shadow-xl shadow-white/5 active:scale-95 whitespace-nowrap hover:bg-[#E0E0E0]"
                >
                    Hire Me <Mail size={12} className="group-hover:translate-x-1 transition-transform" />
                </a>
            </div>
        </nav>
    );
}
