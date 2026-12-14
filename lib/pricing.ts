/**
 * Centralized Seasonal Promotion & Service Pricing Configuration
 *
 * Christmas Promotion Schedule (America/New_York):
 * - Active Coupon: CHRISTMAS40 (40% OFF)
 * - Expires: December 26, 2026 at 12:00 AM America/New_York (EST, UTC-5)
 * - After expiration: CHRISTMAS40 deactivates automatically and FRESH40 is restored.
 *
 * Snowfall Schedule:
 * - Active through January 5, 2027 America/New_York, then automatically disabled.
 */

export const CHRISTMAS_EXPIRY_ISO = '2026-12-26T00:00:00-05:00';
export const CHRISTMAS_EXPIRY_MS = 1798261200000; // Dec 26, 2026 00:00:00 America/New_York

export const SNOWFALL_EXPIRY_ISO = '2027-01-06T00:00:00-05:00';
export const SNOWFALL_EXPIRY_MS = 1799211600000; // Immediately after Jan 5, 2027 America/New_York

export const CHRISTMAS_COUPON_CODE = 'CHRISTMAS40';
export const DEFAULT_COUPON_CODE = 'FRESH40';
export const PROMO_DISCOUNT_PERCENT = 40;
export const EXPIRED_MESSAGE = 'Christmas offer has expired.';

// Compatibility export for legacy references
export const PROMO_COUPON_CODE = DEFAULT_COUPON_CODE;
export const PROMO_EXPIRY_MS = CHRISTMAS_EXPIRY_MS;

// Standard Regular Service Prices (do not change other service prices)
export const SERVICE_REGULAR_PRICES: Record<string, number> = {
  'Air Duct Cleaning': 359.0,
  'Dryer Vent Cleaning': 249.0,
  'Chimney Cleaning': 279.0,
  'HVAC Cleaning': 249.0,
  Other: 249.0,
};

export interface SeasonalPromoState {
  isChristmasActive: boolean;
  isSnowfallActive: boolean;
  activeCouponCode: typeof CHRISTMAS_COUPON_CODE | typeof DEFAULT_COUPON_CODE;
  discountPercent: number;
  airDuctRegularPrice: number;
  airDuctFinalPrice: number;
  christmasExpiryMs: number;
  snowfallExpiryMs: number;
}

export function isChristmasOfferActive(currentTimeMs: number = Date.now()): boolean {
  return currentTimeMs < CHRISTMAS_EXPIRY_MS;
}

export function isSnowfallPeriodActive(currentTimeMs: number = Date.now()): boolean {
  return currentTimeMs < SNOWFALL_EXPIRY_MS;
}

export function getSeasonalPromoState(currentTimeMs: number = Date.now()): SeasonalPromoState {
  const christmasActive = isChristmasOfferActive(currentTimeMs);
  const regular = SERVICE_REGULAR_PRICES['Air Duct Cleaning'];
  const discountAmount = Math.round(regular * (PROMO_DISCOUNT_PERCENT / 100) * 100) / 100;
  const finalPrice = Math.round((regular - discountAmount) * 100) / 100;

  return {
    isChristmasActive: christmasActive,
    isSnowfallActive: isSnowfallPeriodActive(currentTimeMs),
    activeCouponCode: christmasActive ? CHRISTMAS_COUPON_CODE : DEFAULT_COUPON_CODE,
    discountPercent: PROMO_DISCOUNT_PERCENT,
    airDuctRegularPrice: regular,
    airDuctFinalPrice: finalPrice, // $215.40
    christmasExpiryMs: CHRISTMAS_EXPIRY_MS,
    snowfallExpiryMs: SNOWFALL_EXPIRY_MS,
  };
}

export function getActiveCouponCode(currentTimeMs: number = Date.now()): string {
  return isChristmasOfferActive(currentTimeMs) ? CHRISTMAS_COUPON_CODE : DEFAULT_COUPON_CODE;
}

export function getServiceRegularPrice(serviceName: string): number {
  if (!serviceName) return 359.0;
  const lower = serviceName.toLowerCase().trim();
  if (lower.includes('chimney')) return 279.0;
  if (lower.includes('dryer')) return 249.0;
  if (lower.includes('duct')) return 359.0;
  if (lower.includes('hvac')) return 249.0;
  return 249.0;
}

export interface PricingResult {
  service: string;
  regularPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
  couponCode?: string;
  couponValid: boolean;
  couponExpired: boolean;
  message?: string;
  serverTime: number;
  expiryTime: number;
}

export function isCouponExpired(_currentTimeMs: number = Date.now()): boolean {
  // Post-Christmas standard offer FRESH40 remains active after Dec 26
  return false;
}

/**
 * Validates a coupon and computes authoritative pricing from the regular price.
 * Guarantees discount is never applied more than once.
 */
export function calculatePricing(
  serviceName: string,
  couponCode?: string,
  currentTimeMs: number = Date.now()
): PricingResult {
  const regularPrice = getServiceRegularPrice(serviceName);
  const normalizedCode = (couponCode || '').trim().toUpperCase();
  const serverTime = currentTimeMs;
  const christmasActive = isChristmasOfferActive(serverTime);
  const expiryTime = CHRISTMAS_EXPIRY_MS;

  if (!normalizedCode) {
    return {
      service: serviceName,
      regularPrice,
      discountPercent: 0,
      discountAmount: 0,
      finalPrice: regularPrice,
      couponValid: false,
      couponExpired: false,
      serverTime,
      expiryTime,
    };
  }

  // CHRISTMAS40: Active ONLY before Dec 26, 2026 12:00 AM America/New_York
  if (normalizedCode === CHRISTMAS_COUPON_CODE) {
    if (!christmasActive) {
      return {
        service: serviceName,
        regularPrice,
        discountPercent: 0,
        discountAmount: 0,
        finalPrice: regularPrice,
        couponCode: CHRISTMAS_COUPON_CODE,
        couponValid: false,
        couponExpired: true,
        message: EXPIRED_MESSAGE,
        serverTime,
        expiryTime,
      };
    }

    const discountAmount = Math.round(regularPrice * (PROMO_DISCOUNT_PERCENT / 100) * 100) / 100;
    const finalPrice = Math.round((regularPrice - discountAmount) * 100) / 100;

    return {
      service: serviceName,
      regularPrice,
      discountPercent: PROMO_DISCOUNT_PERCENT,
      discountAmount,
      finalPrice,
      couponCode: CHRISTMAS_COUPON_CODE,
      couponValid: true,
      couponExpired: false,
      message: 'Christmas Special 40% OFF applied!',
      serverTime,
      expiryTime,
    };
  }

  // FRESH40: Temporarily replaced by CHRISTMAS40 during Christmas, restored automatically after Dec 26
  if (normalizedCode === DEFAULT_COUPON_CODE) {
    if (christmasActive) {
      return {
        service: serviceName,
        regularPrice,
        discountPercent: 0,
        discountAmount: 0,
        finalPrice: regularPrice,
        couponCode: DEFAULT_COUPON_CODE,
        couponValid: false,
        couponExpired: false,
        message: `Use ${CHRISTMAS_COUPON_CODE} for our active Christmas 40% OFF offer.`,
        serverTime,
        expiryTime,
      };
    }

    const discountAmount = Math.round(regularPrice * (PROMO_DISCOUNT_PERCENT / 100) * 100) / 100;
    const finalPrice = Math.round((regularPrice - discountAmount) * 100) / 100;

    return {
      service: serviceName,
      regularPrice,
      discountPercent: PROMO_DISCOUNT_PERCENT,
      discountAmount,
      finalPrice,
      couponCode: DEFAULT_COUPON_CODE,
      couponValid: true,
      couponExpired: false,
      message: '40% OFF applied!',
      serverTime,
      expiryTime,
    };
  }

  // Legacy expired promo codes
  if (normalizedCode === 'FRESHOCT' || normalizedCode === 'FRESH50') {
    return {
      service: serviceName,
      regularPrice,
      discountPercent: 0,
      discountAmount: 0,
      finalPrice: regularPrice,
      couponCode: normalizedCode,
      couponValid: false,
      couponExpired: true,
      message: 'Offer has expired.',
      serverTime,
      expiryTime,
    };
  }

  return {
    service: serviceName,
    regularPrice,
    discountPercent: 0,
    discountAmount: 0,
    finalPrice: regularPrice,
    couponCode: normalizedCode,
    couponValid: false,
    couponExpired: false,
    message: 'Invalid coupon code.',
    serverTime,
    expiryTime,
  };
}
