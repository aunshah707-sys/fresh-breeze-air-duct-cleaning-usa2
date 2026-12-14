/**
 * Fresh Breeze Official Business & Contact Constants
 */
export const BUSINESS_NAME = 'Fresh Breeze Air Duct Cleaning USA';
export const BUSINESS_EMAIL = 'freshbreezeairductcleaningusa@gmail.com';
export const SMS_PHONE = '+17372821351';
export const SMS_PHONE_FORMATTED = '(737) 282-1351';
export const SMS_URL = 'sms:+17372821351';

export const WHATSAPP_NUMBER = '+1 (737) 282-1351';
export const WHATSAPP_URL = 'https://wa.me/17372821351';

export const INSTAGRAM_URL = 'https://www.instagram.com/fresh_breezeairductcleaning';
export const INSTAGRAM_DM_URL = 'https://ig.me/m/fresh_breezeairductcleaning';
export const FACEBOOK_URL = 'https://www.facebook.com/share/1CqUZB1LqU/?mibextid=wwXIfr';

export const EMAIL_SUBJECT = 'Free Quote Request - Fresh Breeze';

export const EMAIL_BODY = `Hello Fresh Breeze,

I would like to request a free quote.

Service Needed:
Preferred Date:
City / State:
Phone:

Thank you.`;

export const MAILTO_URL = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(EMAIL_SUBJECT)}&body=${encodeURIComponent(EMAIL_BODY)}`;

import { SNOWFALL_EXPIRY_MS } from '../../lib/pricing';

/**
 * Seasonal Christmas Snowfall Configuration
 * Set SNOWFALL_ENABLED to false to manually disable snowfall at any time.
 * Snowfall stays active through January 5, 2027 America/New_York and then disables automatically.
 */
export const SNOWFALL_ENABLED = true;
export const SNOWFALL_END_DATE = new Date(SNOWFALL_EXPIRY_MS);

