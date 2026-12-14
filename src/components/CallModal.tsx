import React, { useState, useEffect, useRef } from 'react';
import { Phone, Clock, ShieldCheck, X, CheckCircle2, AlertCircle, Send, User, Mail, Wrench, MessageSquare } from 'lucide-react';
import { calculatePricing, EXPIRED_MESSAGE } from '../../lib/pricing';
import { useSeasonalPromo } from '../utils/useSeasonalPromo';
import { lockBodyScroll, unlockBodyScroll } from '../utils/scrollLock';
import { trackLeadSubmission } from '../utils/analytics';

interface CallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenQuote?: () => void;
  appliedPromo?: string;
  onClearPromo?: () => void;
}

export const CallModal: React.FC<CallModalProps> = ({ 
  isOpen, 
  onClose, 
  onOpenQuote,
  appliedPromo,
  onClearPromo,
}) => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    serviceNeeded: 'Air Duct Cleaning',
    preferredTime: 'As Soon As Possible',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const modalCardRef = useRef<HTMLDivElement | null>(null);
  const prevActiveElRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  useSeasonalPromo();

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      prevActiveElRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const card = modalCardRef.current;
      if (card && !card.contains(document.activeElement)) {
        const firstControl = card.querySelector<HTMLElement>(
          'input:not([disabled]), select:not([disabled]), button:not([disabled])'
        );
        try {
          (firstControl || card).focus({ preventScroll: true });
        } catch {
          (firstControl || card).focus?.();
        }
      }
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      setSuccessMessage(null);
      setErrorMessage(null);
      const prevEl = prevActiveElRef.current;
      prevActiveElRef.current = null;
      if (prevEl && prevEl.isConnected) {
        try {
          prevEl.focus({ preventScroll: true });
        } catch {
          prevEl.focus?.();
        }
      }
    }

    if (!isOpen) return;
    lockBodyScroll();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      unlockBodyScroll();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const promoPricing = appliedPromo
    ? calculatePricing(formData.serviceNeeded, appliedPromo)
    : null;
  const isAppliedPromoExpired = Boolean(promoPricing?.couponExpired);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!formData.fullName.trim() || !formData.phone.trim() || !formData.email.trim()) {
      setErrorMessage('Please fill in your name, phone number, and email address.');
      return;
    }

    setIsSubmitting(true);

    try {
      const promoText = appliedPromo ? ` [Offer Claimed: ${appliedPromo}]` : '';
      const finalMessage = formData.message.trim() 
        ? `${formData.message.trim()}${promoText}`
        : promoText ? `Claimed offer: ${appliedPromo}` : '';

      const response = await fetch('/api/callback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          serviceNeeded: appliedPromo ? `${formData.serviceNeeded} (${appliedPromo})` : formData.serviceNeeded,
          preferredTime: formData.preferredTime,
          message: finalMessage,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setSuccessMessage("Thank you! Your callback request has been received. We'll contact you shortly.");
        trackLeadSubmission({
          leadType: 'callback',
          service: formData.serviceNeeded,
          hasDiscount: !!appliedPromo,
        });
      } else {
        setErrorMessage(result.error || "Something went wrong. Please try again or call us directly.");
      }
    } catch (err) {
      console.error('Submission error:', err);
      setErrorMessage("Something went wrong. Please try again or call us directly.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSuccessMessage(null);
    setErrorMessage(null);
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      serviceNeeded: 'Air Duct Cleaning',
      preferredTime: 'As Soon As Possible',
      message: '',
    });
  };

  return (
    <div 
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/40 backdrop-blur-md overflow-y-auto animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div 
        ref={modalCardRef}
        tabIndex={-1}
        className="relative w-full max-w-[calc(100vw-1.25rem)] sm:max-w-lg glass-surface backdrop-blur-2xl rounded-3xl shadow-[0_24px_60px_-12px_rgba(2,132,199,0.25),0_0_0_1px_rgba(255,255,255,0.9)_inset] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] border border-white/80 dark:border-white/10 overflow-hidden my-auto max-h-[90vh] flex flex-col transform transition-all duration-300 animate-in zoom-in-95 text-left focus:outline-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="callback-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-600/90 via-sky-700/90 to-emerald-700/90 backdrop-blur-md px-5 sm:px-6 py-4 sm:py-5 pr-12 text-white relative shrink-0 border-b border-white/20 shadow-xs">
          <button 
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 rounded-2xl text-white/90 hover:text-white bg-white/15 hover:bg-white/25 backdrop-blur-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-sky-100 text-xs font-semibold uppercase tracking-wider">
            <Phone className="w-4 h-4 text-emerald-300" />
            Fresh Breeze Dispatch
          </div>
          <h2 id="callback-modal-title" className="text-lg sm:text-xl font-bold mt-1 text-white font-display">
            Request a Callback
          </h2>
          <p className="text-sky-100 text-xs mt-1">
            Leave your contact details and our team will call you back promptly.
          </p>
        </div>

        <div className="p-5 sm:p-7 space-y-4 sm:space-y-5 overflow-y-auto bg-transparent">
          {successMessage ? (
            /* Success confirmation */
            <div className="p-6 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/60 backdrop-blur-md border border-emerald-300/80 dark:border-emerald-700 text-center space-y-4 animate-in fade-in duration-200">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-xs border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-100 font-display">
                  Callback Request Submitted!
                </h3>
                <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 mt-2 font-medium leading-relaxed">
                  {successMessage}
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-gradient-primary w-full sm:w-auto px-5 py-2.5 rounded-2xl text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  Close Window
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="glass-pill w-full sm:w-auto px-4 py-2.5 rounded-2xl text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            /* The Callback Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              {appliedPromo && (
                isAppliedPromoExpired ? (
                  <div className="p-3 rounded-2xl bg-rose-50/90 dark:bg-rose-950/70 backdrop-blur-md border border-rose-300 dark:border-rose-700 flex items-center justify-between gap-2.5 text-xs text-rose-800 dark:text-rose-300 animate-in fade-in shadow-xs">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span className="font-medium">{EXPIRED_MESSAGE}</span>
                    </div>
                    {onClearPromo && (
                      <button
                        type="button"
                        onClick={onClearPromo}
                        className="text-rose-700 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100 p-0.5 text-xs font-bold cursor-pointer"
                        title="Dismiss"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-linear-to-r from-emerald-50/90 via-emerald-100/80 to-sky-50/90 dark:from-emerald-950/70 dark:via-emerald-900/60 dark:to-sky-950/70 backdrop-blur-md border border-emerald-400/80 dark:border-emerald-700 flex items-center justify-between gap-2 text-xs text-emerald-950 dark:text-emerald-100 animate-in fade-in shadow-xs min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-extrabold text-[11px] uppercase tracking-wider shadow-xs shrink-0">
                        40% OFF
                      </span>
                      <span className="font-bold break-words">
                        {appliedPromo} Applied!
                      </span>
                    </div>
                    {onClearPromo && (
                      <button
                        type="button"
                        onClick={onClearPromo}
                        className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white p-0.5 text-xs font-bold cursor-pointer shrink-0"
                        title="Remove promotion"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )
              )}

              {errorMessage && (
                <div className="p-3.5 rounded-2xl bg-red-50/90 dark:bg-red-950/70 backdrop-blur-md border border-red-300 dark:border-red-700 text-red-800 dark:text-red-300 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label htmlFor="callback-fullName" className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Full Name *
                </label>
                <input 
                  id="callback-fullName"
                  name="fullName"
                  type="text"
                  required
                  placeholder="e.g. John Miller"
                  value={formData.fullName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                  className="w-full px-4 py-3 rounded-2xl border border-white/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-sky-400/30 focus:border-sky-500 shadow-2xs transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Phone Number */}
                <div>
                  <label htmlFor="callback-phone" className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Phone Number *
                  </label>
                  <input 
                    id="callback-phone"
                    name="phone"
                    type="tel"
                    required
                    placeholder="(555) 123-4567"
                    value={formData.phone}
                    onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-4 py-3 rounded-2xl border border-white/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-sky-400/30 focus:border-sky-500 shadow-2xs transition-all"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="callback-email" className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Email Address *
                  </label>
                  <input 
                    id="callback-email"
                    name="email"
                    type="email"
                    required
                    placeholder="john@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-3 rounded-2xl border border-white/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-sky-400/30 focus:border-sky-500 shadow-2xs transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Service Needed Dropdown */}
                <div>
                  <label htmlFor="callback-serviceNeeded" className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Service Needed *
                  </label>
                  <select
                    id="callback-serviceNeeded"
                    name="serviceNeeded"
                    aria-label="Service Needed"
                    value={formData.serviceNeeded}
                    onChange={(e) => setFormData((prev) => ({ ...prev, serviceNeeded: e.target.value }))}
                    className="w-full px-4 py-3 rounded-2xl border border-white/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-400/30 focus:border-sky-500 font-medium text-slate-800 dark:text-slate-100 shadow-2xs transition-all"
                  >
                    <option value="Air Duct Cleaning">Air Duct Cleaning</option>
                    <option value="Dryer Vent Cleaning">Dryer Vent Cleaning</option>
                    <option value="HVAC Cleaning">HVAC Cleaning</option>
                    <option value="Chimney Cleaning">Chimney Cleaning</option>
                  </select>
                </div>

                {/* Preferred Callback Time */}
                <div>
                  <label htmlFor="callback-preferredTime" className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Preferred Callback Time *
                  </label>
                  <select
                    id="callback-preferredTime"
                    name="preferredTime"
                    aria-label="Preferred Callback Time"
                    value={formData.preferredTime}
                    onChange={(e) => setFormData((prev) => ({ ...prev, preferredTime: e.target.value }))}
                    className="w-full px-4 py-3 rounded-2xl border border-white/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-400/30 focus:border-sky-500 font-medium text-slate-800 dark:text-slate-100 shadow-2xs transition-all"
                  >
                    <option value="As Soon As Possible">As Soon As Possible</option>
                    <option value="Morning (8:00 AM - 12:00 PM)">Morning (8:00 AM - 12:00 PM)</option>
                    <option value="Afternoon (12:00 PM - 4:00 PM)">Afternoon (12:00 PM - 4:00 PM)</option>
                    <option value="Evening (4:00 PM - 7:00 PM)">Evening (4:00 PM - 7:00 PM)</option>
                  </select>
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="callback-message" className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  Message
                </label>
                <textarea 
                  id="callback-message"
                  name="message"
                  rows={2}
                  placeholder="Optional details about your home or question..."
                  value={formData.message}
                  onChange={(e) => setFormData((prev) => ({ ...prev, message: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-2xl border border-white/90 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-sky-400/30 focus:border-sky-500 shadow-2xs transition-all"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-gradient-primary w-full py-4 rounded-2xl text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Sending Callback Request...</span>
                  </span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>REQUEST A CALLBACK</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Trust points */}
          <div className="glass-surface p-3.5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 border border-white/80 dark:border-white/10 shadow-2xs">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="font-medium">Prompt Callback</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-medium">Free, Transparent Quotes</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
