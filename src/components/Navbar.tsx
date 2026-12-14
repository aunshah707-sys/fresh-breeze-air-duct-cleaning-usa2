import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Logo } from './Logo';
import { Phone, Menu, X, ArrowRight, MessageSquare } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { SMS_PHONE, SMS_PHONE_FORMATTED, SMS_URL } from '../utils/constants';
import { lockBodyScroll, unlockBodyScroll } from '../utils/scrollLock';

interface NavbarProps {
  onOpenQuote: () => void;
  onOpenCallback: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenQuote,
  theme,
  onToggleTheme,
  onMenuOpenChange,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDrawerMounted, setIsDrawerMounted] = useState(false);
  const [isDrawerVisible, setIsDrawerVisible] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(98);

  // Swipe gesture state for smooth 1:1 right-swipe drawer dismissal
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const shouldRestoreMenuFocusRef = useRef(true);
  const closeTimeoutRef = useRef<number | null>(null);
  const dragOffsetRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const swipeIntentRef = useRef<'none' | 'horizontal' | 'vertical'>('none');

  // Measure header height once and on resize so fixed header never overlaps content
  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;

    const updateHeight = () => {
      const h = headerEl.getBoundingClientRect().height;
      if (h > 0) setHeaderHeight(Math.round(h));
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(headerEl);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', updateHeight, { passive: true });
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // rAF-throttled passive scroll listener for subtle shadow enhancement
  useEffect(() => {
    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const nextScrolled = window.scrollY > 20;
        setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const openDrawer = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    shouldRestoreMenuFocusRef.current = true;
    dragOffsetRef.current = 0;
    setDragOffsetX(0);
    setIsDraggingDrawer(false);
    setIsDrawerMounted(true);
    onMenuOpenChange?.(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setIsDrawerVisible(true);
      });
    });
  }, [onMenuOpenChange]);

  const closeDrawer = useCallback((restoreFocus: boolean = true) => {
    shouldRestoreMenuFocusRef.current = restoreFocus;
    setIsDraggingDrawer(false);
    dragOffsetRef.current = 0;
    setDragOffsetX(0);
    setIsDrawerVisible(false);
    onMenuOpenChange?.(false);

    if (restoreFocus && menuButtonRef.current && menuButtonRef.current.isConnected) {
      try {
        menuButtonRef.current.focus({ preventScroll: true });
      } catch {
        menuButtonRef.current.focus?.();
      }
    }

    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsDrawerMounted(false);
      closeTimeoutRef.current = null;
    }, 280);
  }, [onMenuOpenChange]);

  // Clean up close timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  // Lock background scroll while mobile drawer is open and restore scroll position on close
  useEffect(() => {
    if (!isDrawerMounted) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [isDrawerMounted]);

  // Escape key closes mobile drawer & initial focus enters drawer cleanly
  useEffect(() => {
    if (!isDrawerMounted) return;
    if (closeButtonRef.current && drawerRef.current && !drawerRef.current.contains(document.activeElement)) {
      try {
        closeButtonRef.current.focus({ preventScroll: true });
      } catch {
        closeButtonRef.current.focus?.();
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerMounted, closeDrawer]);

  // Touch swipe-right-to-close handlers on the slide-in drawer
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    dragOffsetRef.current = 0;
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: performance.now(),
    };
    swipeIntentRef.current = 'none';
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    if (swipeIntentRef.current === 'none') {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      if (deltaX > 0 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) {
        swipeIntentRef.current = 'horizontal';
        setIsDraggingDrawer(true);
      } else {
        swipeIntentRef.current = 'vertical';
        return;
      }
    }

    if (swipeIntentRef.current === 'horizontal') {
      const clampedX = Math.max(0, deltaX);
      dragOffsetRef.current = clampedX;
      setDragOffsetX(clampedX);
    }
  };

  const handleTouchEnd = () => {
    const start = touchStartRef.current;
    const wasHorizontal = swipeIntentRef.current === 'horizontal';
    const currentDragOffsetX = dragOffsetRef.current;
    touchStartRef.current = null;
    swipeIntentRef.current = 'none';

    if (!wasHorizontal || !start) {
      setIsDraggingDrawer(false);
      dragOffsetRef.current = 0;
      setDragOffsetX(0);
      return;
    }

    const elapsed = Math.max(1, performance.now() - start.time);
    const velocity = currentDragOffsetX / elapsed; // px per ms
    const drawerWidth = drawerRef.current?.offsetWidth || 320;

    if (currentDragOffsetX > Math.min(85, drawerWidth * 0.28) || velocity > 0.38) {
      closeDrawer(true);
    } else {
      setIsDraggingDrawer(false);
      dragOffsetRef.current = 0;
      setDragOffsetX(0);
    }
  };

  const navLinks: { label: string; href?: string; onClick?: () => void }[] = [
    { label: 'Home', href: '#home' },
    { label: 'Our Services', href: '#services' },
    { label: 'Reviews', href: '#customer-feedback' },
    { label: 'Why Fresh Breeze', href: '#why-us' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Service Areas', href: '#service-area' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Contact', onClick: onOpenQuote },
  ];

  // Calculate backdrop fade opacity during drag
  const drawerWidthEstimate = 320;
  const dragRatio = Math.min(1, dragOffsetX / drawerWidthEstimate);
  const backdropOpacity = isDrawerVisible ? Math.max(0, 1 - dragRatio) : 0;

  return (
    <>
      <header
        ref={headerRef}
        className="fixed top-0 left-0 right-0 z-40 w-full will-change-transform"
      >
        {/* TOP CONTACT STRIP: TEXT US | (737) 282-1351 (respects iPhone notch/Dynamic Island safe area) */}
        <div className="w-full bg-gradient-to-r from-sky-600 via-sky-700 to-sky-800 dark:from-slate-900 dark:via-sky-950 dark:to-slate-900 text-white shadow-xs border-b border-white/15 px-3 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-1.5 transition-colors">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 sm:gap-4 text-xs">
            {/* TEXT US button with green gradient pill */}
            <a
              href={SMS_URL}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-extrabold text-[11px] sm:text-xs shadow-[0_2px_8px_rgba(16,185,129,0.35)] border border-emerald-300/40 active:scale-95 transition-transform"
              aria-label={`Text us at ${SMS_PHONE_FORMATTED}`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-white fill-current" />
              <span>TEXT US</span>
            </a>

            <span className="text-white/40 font-light select-none text-xs sm:text-sm" aria-hidden="true">|</span>

            {/* Clickable Phone Number */}
            <a
              href="tel:+17372821351"
              className="inline-flex items-center gap-1.5 text-white hover:text-sky-200 transition-colors font-bold text-xs sm:text-sm tracking-wide"
              aria-label="Call Fresh Breeze at (737) 282-1351"
            >
              <Phone className="w-3.5 h-3.5 text-sky-200 fill-current shrink-0" />
              <span className="font-semibold">{SMS_PHONE_FORMATTED}</span>
            </a>
          </div>
        </div>

        {/* MAIN SOLID WHITE NAVIGATION BAR (#FFFFFF) */}
        <nav
          aria-label="Main Navigation"
          className={`w-full bg-white border-b border-slate-200/90 transition-shadow duration-200 ${
            isScrolled
              ? 'shadow-[0_8px_28px_rgba(15,23,42,0.14)]'
              : 'shadow-[0_4px_14px_rgba(15,23,42,0.06)]'
          }`}
        >
          <div className="max-w-7xl mx-auto px-2.5 min-[360px]:px-3 sm:px-6 lg:px-8 min-h-[60px] sm:min-h-[66px] py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-4">
            {/* Left: Horizontal Fresh Breeze Logo */}
            <a
              href="#home"
              className="group shrink-0 focus-visible:outline-sky-600 rounded-lg flex items-center min-w-0"
              aria-label="Fresh Breeze Duct Cleaning Home"
            >
              <Logo size="md" layout="horizontal" />
            </a>

            {/* Center: Desktop Navigation Links */}
            <div className="hidden lg:flex items-center gap-5 xl:gap-6">
              {navLinks.map((link) =>
                link.onClick ? (
                  <button
                    key={link.label}
                    type="button"
                    onClick={link.onClick}
                    className="text-xs font-bold text-slate-800 hover:text-sky-600 transition-colors py-1 focus-visible:outline-sky-600 rounded cursor-pointer whitespace-nowrap"
                  >
                    {link.label}
                  </button>
                ) : (
                  <a
                    key={link.label}
                    href={link.href}
                    className="text-xs font-bold text-slate-800 hover:text-sky-600 transition-colors py-1 focus-visible:outline-sky-600 rounded whitespace-nowrap"
                  >
                    {link.label}
                  </a>
                )
              )}
            </div>

            {/* Right: Gradient FREE QUOTE CTA + Dark Navy Hamburger Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* FREE QUOTE Gradient Pill Button */}
              <button
                type="button"
                onClick={onOpenQuote}
                className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 min-[360px]:px-3 sm:px-4 py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-extrabold text-white bg-gradient-to-r from-sky-500 via-sky-600 to-emerald-500 hover:from-sky-400 hover:via-sky-500 hover:to-emerald-400 active:scale-[0.98] shadow-[0_4px_14px_rgba(2,132,199,0.32)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.42)] transition-transform focus-visible:outline-sky-600 whitespace-nowrap cursor-pointer shrink-0 border border-white/20"
              >
                <span>FREE QUOTE</span>
                <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-100 shrink-0" />
              </button>

              {/* Dark Navy Hamburger Menu Button (Mobile & Tablet) */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => (isDrawerMounted ? closeDrawer() : openDrawer())}
                className="lg:hidden p-1.5 min-[360px]:p-2 rounded-lg text-[#0f172a] hover:bg-slate-100 active:bg-slate-200 transition-colors focus-visible:outline-sky-600 cursor-pointer flex items-center justify-center shrink-0"
                aria-label={isDrawerMounted ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isDrawerMounted}
                aria-controls="mobile-nav-drawer"
              >
                {isDrawerMounted ? (
                  <X className="w-6 h-6 text-[#0f172a]" strokeWidth={2.5} />
                ) : (
                  <Menu className="w-6 h-6 text-[#0f172a]" strokeWidth={2.5} />
                )}
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Fixed Header Layout Spacer (prevents content from hiding under header with zero jump) */}
      <div
        aria-hidden="true"
        style={{ height: `${headerHeight}px` }}
        className="w-full shrink-0"
      />

      {/* Right-Side Slide-In Mobile Navigation Drawer */}
      {isDrawerMounted && (
        <div className="lg:hidden fixed inset-0 z-[65]" role="dialog" aria-modal="true" aria-label="Mobile navigation menu">
          {/* Dimmed Backdrop */}
          <div
            onClick={() => closeDrawer(true)}
            style={{ opacity: backdropOpacity }}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity duration-250 ease-out"
            aria-hidden="true"
          />

          {/* Slide-In Drawer Panel */}
          <div
            id="mobile-nav-drawer"
            ref={drawerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            style={{
              transform: isDrawerVisible
                ? `translate3d(${dragOffsetX}px, 0, 0)`
                : 'translate3d(100%, 0, 0)',
              transition: isDraggingDrawer
                ? 'none'
                : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="fixed inset-y-0 right-0 w-[84vw] max-w-[330px] bg-white dark:bg-[#091427] border-l border-slate-200 dark:border-white/10 shadow-2xl flex flex-col pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] will-change-transform touch-pan-y"
          >
            {/* Drawer Header */}
            <div className="px-4 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <Logo size="sm" layout="horizontal" />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => closeDrawer(true)}
                aria-label="Close navigation menu"
                className="p-2 rounded-xl text-[#0f172a] hover:bg-slate-100 active:bg-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </div>

            {/* Scrollable Links */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-1">
              {navLinks.map((link) =>
                link.onClick ? (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      closeDrawer(false);
                      link.onClick!();
                    }}
                    className="w-full text-left flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-slate-800/80 hover:text-sky-700 dark:hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 opacity-50" />
                  </button>
                ) : (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={() => closeDrawer(false)}
                    className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-slate-800/80 hover:text-sky-700 dark:hover:text-sky-400 transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 opacity-50" />
                  </a>
                )
              )}

              <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-white/10 space-y-2.5">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-white/10">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Appearance ({theme === 'dark' ? 'Dark Mode' : 'Light Mode'})
                  </span>
                  <ThemeToggle theme={theme} onToggle={onToggleTheme} />
                </div>

                <a
                  href={SMS_URL}
                  onClick={() => closeDrawer(false)}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-colors border border-emerald-500/30"
                  aria-label={`Text us at ${SMS_PHONE}`}
                >
                  <MessageSquare className="w-4 h-4 text-emerald-100" />
                  <span>TEXT US: {SMS_PHONE_FORMATTED}</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    closeDrawer(false);
                    onOpenQuote();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-sky-600 to-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <span>GET A FREE QUOTE</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Mobile Bottom CTA */}
      <aside
        aria-label="Mobile quick quote CTA"
        className="md:hidden fixed left-3 right-3 sm:left-4 sm:right-4 z-30 pointer-events-none animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[calc(100vw-1.5rem)] mx-auto bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="pointer-events-auto max-w-sm mx-auto w-full flex items-center gap-2 p-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-[0_12px_32px_rgba(2,132,199,0.25)] border border-white/80 dark:border-white/10">
          <a
            href={SMS_URL}
            aria-label={`Text us at ${SMS_PHONE_FORMATTED}`}
            className="p-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl active:scale-95 flex items-center justify-center shrink-0 shadow-xs transition-transform cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-white fill-current" />
          </a>
          <button
            type="button"
            onClick={onOpenQuote}
            className="grow min-w-0 py-2.5 px-3 sm:px-4 bg-gradient-to-r from-sky-500 via-sky-600 to-emerald-500 hover:from-sky-600 hover:to-emerald-600 text-white rounded-xl font-extrabold text-xs tracking-wider flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
          >
            <span className="truncate">GET A FREE QUOTE</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </aside>
    </>
  );
};
