/**
 * iOS Safari-safe reference-counted body scroll lock utility.
 * Prevents background page scrolling when modals or the mobile drawer open,
 * and restores the exact previous scroll position on close.
 */

let lockCount = 0;
let savedScrollY = 0;

export function lockBodyScroll(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  if (lockCount === 0) {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    const body = document.body;
    body.style.position = 'fixed';
    body.style.top = `-${savedScrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';
  }

  lockCount += 1;
}

export function unlockBodyScroll(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (lockCount <= 0) return;

  lockCount -= 1;

  if (lockCount === 0) {
    const body = document.body;
    const scrollYToRestore = savedScrollY;
    body.style.position = '';
    body.style.top = '';
    body.style.left = '';
    body.style.right = '';
    body.style.width = '';
    body.style.overflow = '';
    window.scrollTo({ top: scrollYToRestore, behavior: 'instant' as ScrollBehavior });
  }
}
