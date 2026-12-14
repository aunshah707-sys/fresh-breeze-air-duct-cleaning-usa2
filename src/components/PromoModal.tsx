import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, ArrowRight, Copy, Check, ShieldCheck } from 'lucide-react';
import { CHRISTMAS_COUPON_CODE } from '../../lib/pricing';
import { lockBodyScroll, unlockBodyScroll } from '../utils/scrollLock';

export const CHRISTMAS_PROMO_DISMISS_KEY = 'fresh_breeze_christmas_promo_dismissed_at';
export const CHRISTMAS_PROMO_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
const AUTO_SHOW_DELAY_MS = 3000;

export function isPromoDismissedWithin24Hours(nowMs: number = Date.now()): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(CHRISTMAS_PROMO_DISMISS_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt) || dismissedAt <= 0) return false;
    return nowMs - dismissedAt < CHRISTMAS_PROMO_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function recordPromoDismissal(nowMs: number = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHRISTMAS_PROMO_DISMISS_KEY, String(nowMs));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

interface PromoModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  isChristmasActive?: boolean;
  hasBlockingModal?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  onClaimOffer: (couponCode?: string, serviceName?: string) => void;
}

export const PromoModal: React.FC<PromoModalProps> = ({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  isChristmasActive = true,
  hasBlockingModal = false,
  onOpenChange,
  onClaimOffer,
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const isControlled = controlledIsOpen !== undefined;
  const rawIsOpen = isChristmasActive && (isControlled ? controlledIsOpen : internalIsOpen);

  const hasBlockingModalRef = useRef(hasBlockingModal);
  const isChristmasActiveRef = useRef(isChristmasActive);
  hasBlockingModalRef.current = hasBlockingModal;
  isChristmasActiveRef.current = isChristmasActive;

  const autoAttemptedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const shouldRestoreFocusRef = useRef(true);
  const wasOpenRef = useRef(false);

  // Schedule auto-popup 3 seconds after homepage loads (max once every 24h, never over active modals)
  useEffect(() => {
    if (isControlled || !isChristmasActive || autoAttemptedRef.current) return;
    if (isPromoDismissedWithin24Hours()) {
      autoAttemptedRef.current = true;
      return;
    }

    const timerId = window.setTimeout(() => {
      autoAttemptedRef.current = true;
      if (
        isChristmasActiveRef.current &&
        !hasBlockingModalRef.current &&
        !isPromoDismissedWithin24Hours()
      ) {
        setInternalIsOpen(true);
      }
    }, AUTO_SHOW_DELAY_MS);

    return () => window.clearTimeout(timerId);
  }, [isControlled, isChristmasActive]);

  // If Christmas expires while popup is open, disable immediately
  useEffect(() => {
    if (!isChristmasActive && internalIsOpen) {
      setInternalIsOpen(false);
    }
  }, [isChristmasActive, internalIsOpen]);

  // Notify parent of open state & manage smooth mount/unmount animations
  useEffect(() => {
    if (rawIsOpen) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      setIsRendered(true);
      onOpenChange?.(true);
      const raf1 = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
      return () => window.cancelAnimationFrame(raf1);
    } else if (isRendered) {
      setIsVisible(false);
      onOpenChange?.(false);
      exitTimerRef.current = window.setTimeout(() => {
        setIsRendered(false);
        exitTimerRef.current = null;
      }, 220);
    }
  }, [rawIsOpen, isRendered, onOpenChange]);

  // Lock background scroll & restore exact scroll position on close
  useEffect(() => {
    if (!isRendered) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [isRendered]);

  const restorePreviousFocus = useCallback(() => {
    const prevEl = previousActiveElementRef.current;
    previousActiveElementRef.current = null;
    if (shouldRestoreFocusRef.current && prevEl && prevEl.isConnected) {
      try {
        prevEl.focus({ preventScroll: true });
      } catch {
        prevEl.focus?.();
      }
    }
  }, []);

  // Capture triggering element before opening and restore focus when closed/expired
  useEffect(() => {
    if (rawIsOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      shouldRestoreFocusRef.current = true;
      previousActiveElementRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (!rawIsOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      restorePreviousFocus();
    }
  }, [rawIsOpen, restorePreviousFocus]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleDismiss = useCallback(() => {
    shouldRestoreFocusRef.current = true;
    recordPromoDismissal();
    if (controlledOnClose) {
      controlledOnClose();
    } else {
      setInternalIsOpen(false);
    }
  }, [controlledOnClose]);

  const handleClaim = useCallback(() => {
    shouldRestoreFocusRef.current = false;
    previousActiveElementRef.current = null;
    recordPromoDismissal();
    if (controlledOnClose) {
      controlledOnClose();
    } else {
      setInternalIsOpen(false);
    }
    onClaimOffer(CHRISTMAS_COUPON_CODE, 'Air Duct Cleaning');
  }, [controlledOnClose, onClaimOffer]);

  // Focus first control when dialog renders + trap Tab/Shift+Tab + Escape to close
  useEffect(() => {
    if (!isRendered) return;

    const getFocusableElements = (): HTMLElement[] => {
      const container = cardRef.current;
      if (!container) return [];
      const selector =
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => !el.hasAttribute('aria-hidden') && el.tabIndex !== -1
      );
    };

    const container = cardRef.current;
    if (container && !container.contains(document.activeElement)) {
      const focusables = getFocusableElements();
      const target = focusables[0] || container;
      try {
        target.focus({ preventScroll: true });
      } catch {
        target.focus?.();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleDismiss();
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusableElements();
        const card = cardRef.current;
        if (!card) return;
        if (focusables.length === 0) {
          e.preventDefault();
          card.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!card.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }

        if (e.shiftKey) {
          if (active === first || active === card) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRendered, handleDismiss]);

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(CHRISTMAS_COUPON_CODE);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = CHRISTMAS_COUPON_CODE;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch {
      // Clipboard fallback
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  if (!isRendered) return null;

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs overflow-y-auto transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="christmas-promo-title"
      onClick={handleDismiss}
    >
      {/* Popup Card Container */}
      <div
        ref={cardRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[385px] sm:max-w-[420px] max-h-[90dvh] my-auto flex flex-col rounded-3xl overflow-hidden bg-gradient-to-b from-[#0b1933]/96 via-[#081326]/98 to-[#050d1c]/98 text-white border-2 border-amber-400/55 ring-1 ring-amber-200/20 shadow-[0_24px_64px_rgba(0,0,0,0.75),0_0_40px_rgba(245,158,11,0.18)] transition-all duration-200 will-change-transform focus:outline-hidden ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
        }`}
      >
        {/* Subtle Inner Gold Hairline Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[6px] rounded-[20px] border border-amber-300/20 z-10"
        />

        {/* Ambient Warm Christmas Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full bg-amber-400/18 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/2 -translate-x-1/2 w-64 h-36 rounded-full bg-emerald-500/12 blur-2xl"
        />

        {/* Christmas Pine Branches, Warm Fairy Lights & Red/Gold Ornaments (Top Garland Artwork) */}
        <div aria-hidden="true" className="pointer-events-none relative w-full h-[76px] sm:h-[84px] shrink-0 overflow-hidden">
          <svg
            viewBox="0 0 420 90"
            className="w-full h-full block"
            preserveAspectRatio="none"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="xmas-bulb-warm" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff7d6" />
                <stop offset="45%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="xmas-ornament-red" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fda4af" />
                <stop offset="30%" stopColor="#dc2626" />
                <stop offset="85%" stopColor="#7f1d1d" />
                <stop offset="100%" stopColor="#450a0a" />
              </radialGradient>
              <radialGradient id="xmas-ornament-gold" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="35%" stopColor="#f59e0b" />
                <stop offset="85%" stopColor="#b45309" />
                <stop offset="100%" stopColor="#78350f" />
              </radialGradient>
            </defs>

            {/* Draped Pine Garland Base Left & Right */}
            <path
              d="M-10 4 C 70 28, 150 26, 210 14 C 270 26, 350 28, 430 4"
              stroke="#064e3b"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M-10 8 C 75 32, 155 28, 210 16 C 265 28, 345 32, 430 8"
              stroke="#065f46"
              strokeWidth="7"
              strokeLinecap="round"
            />

            {/* Evergreen Pine Needles Left Cluster */}
            <g stroke="#10b981" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round">
              <path d="M8 14 L2 28 M18 16 L12 31 M28 19 L23 34 M40 21 L36 37 M54 23 L51 39 M68 24 L67 40 M84 24 L85 39" />
              <path d="M12 10 L26 24 M30 14 L46 27 M52 17 L68 29 M74 18 L90 29" />
            </g>
            <g stroke="#047857" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6 L22 26 M20 6 L38 29 M40 10 L58 32 M64 13 L80 34 M92 15 L106 33" />
            </g>

            {/* Evergreen Pine Needles Right Cluster */}
            <g stroke="#10b981" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round">
              <path d="M412 14 L418 28 M402 16 L408 31 M392 19 L397 34 M380 21 L384 37 M366 23 L369 39 M352 24 L353 40 M336 24 L335 39" />
              <path d="M408 10 L394 24 M390 14 L374 27 M368 17 L352 29 M346 18 L330 29" />
            </g>
            <g stroke="#047857" strokeWidth="2" strokeLinecap="round">
              <path d="M416 6 L398 26 M400 6 L382 29 M380 10 L362 32 M356 13 L340 34 M328 15 L314 33" />
            </g>

            {/* Draped Fairy Light Wire */}
            <path
              d="M0 14 Q 55 44 115 24 Q 170 40 210 20 Q 250 40 305 24 Q 365 44 420 14"
              stroke="#fcd34d"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              fill="none"
            />

            {/* Warm Glowing Fairy Light Bulbs */}
            {[
              { x: 24, y: 24 },
              { x: 64, y: 31 },
              { x: 112, y: 25 },
              { x: 162, y: 29 },
              { x: 210, y: 20 },
              { x: 258, y: 29 },
              { x: 308, y: 25 },
              { x: 356, y: 31 },
              { x: 396, y: 24 },
            ].map((b, i) => (
              <g key={i}>
                <circle cx={b.x} cy={b.y} r="9" fill="url(#xmas-bulb-warm)" opacity="0.7" />
                <circle cx={b.x} cy={b.y} r="2.7" fill="#fef3c7" />
              </g>
            ))}

            {/* Left Red & Gold Hanging Ornaments */}
            <line x1="42" y1="22" x2="42" y2="48" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.8" />
            <rect x="38.5" y="46" width="7" height="3.5" rx="1" fill="#fbbf24" />
            <circle cx="42" cy="60" r="11" fill="url(#xmas-ornament-red)" stroke="#fca5a5" strokeOpacity="0.35" strokeWidth="0.8" />
            <ellipse cx="38" cy="56" rx="2.6" ry="1.6" fill="#ffffff" fillOpacity="0.55" transform="rotate(-25 38 56)" />

            <line x1="88" y1="25" x2="88" y2="41" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.8" />
            <rect x="85.5" y="39" width="5" height="3" rx="1" fill="#fbbf24" />
            <circle cx="88" cy="49" r="7.5" fill="url(#xmas-ornament-gold)" stroke="#fef08a" strokeOpacity="0.4" strokeWidth="0.8" />

            {/* Right Gold & Red Hanging Ornaments */}
            <line x1="332" y1="25" x2="332" y2="41" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.8" />
            <rect x="329.5" y="39" width="5" height="3" rx="1" fill="#fbbf24" />
            <circle cx="332" cy="49" r="7.5" fill="url(#xmas-ornament-gold)" stroke="#fef08a" strokeOpacity="0.4" strokeWidth="0.8" />

            <line x1="378" y1="22" x2="378" y2="48" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.8" />
            <rect x="374.5" y="46" width="7" height="3.5" rx="1" fill="#fbbf24" />
            <circle cx="378" cy="60" r="11" fill="url(#xmas-ornament-red)" stroke="#fca5a5" strokeOpacity="0.35" strokeWidth="0.8" />
            <ellipse cx="374" cy="56" rx="2.6" ry="1.6" fill="#ffffff" fillOpacity="0.55" transform="rotate(-25 374 56)" />
          </svg>
        </div>

        {/* Subtle Animated Golden Sparkles (Lightweight CSS, pointer-events-none) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          <span
            className="animate-christmas-twinkle absolute top-14 left-6 text-amber-300 text-xs select-none"
            style={{ animationDelay: '0s' }}
          >
            ✦
          </span>
          <span
            className="animate-christmas-twinkle absolute top-20 right-10 text-amber-200 text-[10px] select-none"
            style={{ animationDelay: '0.8s' }}
          >
            ✦
          </span>
          <span
            className="animate-christmas-twinkle absolute bottom-28 left-7 text-amber-300/80 text-[11px] select-none"
            style={{ animationDelay: '1.4s' }}
          >
            ✦
          </span>
          <span
            className="animate-christmas-twinkle absolute bottom-32 right-6 text-amber-200/80 text-xs select-none"
            style={{ animationDelay: '0.5s' }}
          >
            ✦
          </span>
        </div>

        {/* Visible Top-Right Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close Christmas offer popup"
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-slate-900/75 hover:bg-slate-800 text-amber-100 hover:text-white border border-amber-300/40 flex items-center justify-center transition-colors shadow-md cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-amber-300"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scrollable Content Body */}
        <div className="relative z-20 px-5 sm:px-7 pb-6 -mt-5 overflow-y-auto text-center space-y-3.5">
          {/* Brand Eyebrow */}
          <div className="space-y-0.5">
            <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.26em] text-amber-300 font-display">
              FRESH BREEZE
            </p>
            <h2
              id="christmas-promo-title"
              className="text-xl sm:text-2xl font-extrabold text-amber-100 font-display tracking-tight"
            >
              Christmas Special
            </h2>
          </div>

          {/* Giant Metallic Gold 40% OFF */}
          <div className="py-1">
            <div className="inline-block px-5 py-2 rounded-2xl bg-gradient-to-b from-amber-300/15 via-amber-400/10 to-amber-500/5 border border-amber-300/40 shadow-[inset_0_1px_1px_rgba(254,243,199,0.25)]">
              <div className="text-4xl sm:text-5xl font-black tracking-tight font-display bg-gradient-to-b from-[#fef3c7] via-[#fbbf24] to-[#d97706] bg-clip-text text-transparent drop-shadow-xs leading-none">
                40% OFF
              </div>
            </div>
            <p className="mt-2.5 text-sm sm:text-base font-bold text-white font-display">
              Whole House Air Duct Cleaning
            </p>
          </div>

          {/* Pricing Glass Box */}
          <div className="rounded-2xl bg-slate-900/75 border border-amber-300/25 px-4 py-3 space-y-1.5 shadow-inner">
            <div className="text-xs sm:text-sm text-slate-300 font-medium">
              Regular Price:{' '}
              <span className="line-through text-slate-400 font-semibold">$359</span>
            </div>
            <div className="text-base sm:text-lg font-extrabold text-emerald-400 font-display">
              Christmas Price: <span className="text-xl sm:text-2xl text-emerald-300">$215.40</span>
            </div>

            {/* Coupon Code Box */}
            <div className="pt-1.5 flex items-center justify-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-400/10 border border-amber-300/35 text-xs">
                <span className="text-amber-100/85 font-medium">Coupon Code:</span>
                <span className="font-mono font-extrabold tracking-wider text-amber-300">
                  {CHRISTMAS_COUPON_CODE}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy coupon code CHRISTMAS40"
                  title="Copy coupon code"
                  className="p-1 rounded-md hover:bg-amber-300/20 text-amber-200 hover:text-white transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <p className="text-[11px] font-medium text-amber-100/75 pt-0.5">
              Valid through December 25, 2026.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleClaim}
              className="w-full py-3.5 px-5 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 hover:from-amber-300 hover:via-amber-400 hover:to-emerald-400 active:scale-[0.99] text-slate-950 font-black text-xs sm:text-sm tracking-wide shadow-[0_8px_24px_rgba(245,158,11,0.35)] hover:shadow-[0_12px_30px_rgba(16,185,129,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer border border-amber-200/60"
            >
              <span>Claim My Christmas Offer</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className="w-full py-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              No thanks
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>Upfront residential pricing • Zero hidden fees</span>
          </div>
        </div>
      </div>
    </div>
  );
};
