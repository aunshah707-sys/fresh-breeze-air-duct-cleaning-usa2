import React, { useEffect } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  Phone, 
  CheckCircle2, 
  ShieldAlert, 
  HelpCircle, 
  Tag, 
  Sparkles, 
  ChevronRight,
  Wind,
  Flame,
  Cpu,
  MessageSquare
} from 'lucide-react';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { updateDocumentSEO, setPageStructuredData, CANONICAL_DOMAIN } from '../utils/seo';
import { SERVICES_DATA, ServiceDetail, getServiceSrcSet } from './ServiceDetailModal';
import { EquipmentSection } from './EquipmentSection';
import { getServiceRegularPrice } from '../../lib/pricing';
import { useSeasonalPromo } from '../utils/useSeasonalPromo';
import { SMS_URL, SMS_PHONE_FORMATTED } from '../utils/constants';

export interface ServiceSEOInfo {
  slug: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  heroSummary: string;
  faqs: { question: string; answer: string }[];
}

export const SERVICE_SEO_MAP: Record<string, ServiceSEOInfo> = {
  'air-duct-cleaning': {
    slug: 'air-duct-cleaning',
    metaTitle: 'Air Duct Cleaning Services | Fresh Breeze',
    metaDescription: 'Professional air duct cleaning services to remove dust, allergens, and debris from home supply and return vents. Improve indoor airflow with a free quote today.',
    h1: 'Professional Air Duct Cleaning Services',
    heroSummary: 'Comprehensive residential and commercial air duct cleaning across all supply vents and return vents to clear dust, debris, and allergens while restoring healthy indoor airflow and HVAC efficiency.',
    faqs: [
      {
        question: 'How do technicians clean residential air ducts?',
        answer: 'Technicians inspect all accessible registers, use mechanical rotary brushes to dislodge settled dust inside duct walls, and collect all loose debris directly into negative-air HEPA collection equipment so dust never blows into your home.',
      },
      {
        question: 'How often is residential air duct cleaning recommended?',
        answer: 'Most single-family homes benefit from professional air duct cleaning every 3 to 5 years, or sooner if you have indoor pets, family members with dust sensitivity, or recently completed home remodeling.',
      },
      {
        question: 'Does air duct cleaning reduce dust on household furniture?',
        answer: 'Yes. Removing accumulated debris and pet dander from the supply and return lines stops that settled dust from recirculating through your registers every time the HVAC fan starts up.',
      }
    ],
  },
  'dryer-vent-cleaning': {
    slug: 'dryer-vent-cleaning',
    metaTitle: 'Dryer Vent Cleaning Services | Fresh Breeze',
    metaDescription: 'Professional dryer vent cleaning services to clear clogged lint, restore airflow, improve drying times, and reduce fire hazards. Request a free quote today.',
    h1: 'Professional Dryer Vent Cleaning Services',
    heroSummary: 'Full-length mechanical lint removal from behind your clothes dryer through the entire exhaust vent run to the outdoor termination hood, eliminating blockages and dryer fire hazards.',
    faqs: [
      {
        question: 'Why does the dryer exhaust line need professional cleaning if there is a lint screen?',
        answer: 'Lint screens capture large fibers, but fine combustible lint passes through the mesh and adheres to the interior walls of your vent tubing, gradually narrowing the exhaust line over time.',
      },
      {
        question: 'How do I know my dryer vent line is obstructed?',
        answer: 'Common indicators include clothing taking multiple cycles to dry, the dryer exterior becoming noticeably hot to the touch, or minimal air coming from the exterior exhaust termination hood.',
      },
      {
        question: 'How often should residential dryer vent cleaning be scheduled?',
        answer: 'Annual dryer vent cleaning is recommended for most residential homes to preserve appliance efficiency and minimize lint fire hazards.',
      }
    ],
  },
  'hvac-cleaning': {
    slug: 'hvac-cleaning',
    metaTitle: 'HVAC Cleaning Services | Fresh Breeze',
    metaDescription: 'Comprehensive HVAC cleaning services for air handlers, blower wheels, and system coils to improve airflow and efficiency. Get your free estimate today.',
    h1: 'Professional HVAC Cleaning Services',
    heroSummary: 'Targeted cleaning of central heating and cooling equipment components, including the blower motor wheel, air handler cabinet, and evaporator coil surfaces for optimal airflow and efficiency.',
    faqs: [
      {
        question: 'What parts of my heating and cooling unit are cleaned?',
        answer: 'Our HVAC cleaning services focus on key internal components that accumulate grime, including the blower motor and fan wheel, accessible evaporator coil surfaces, air handler interior, and primary return drop.',
      },
      {
        question: 'How does cleaning the HVAC unit help airflow?',
        answer: 'Grime and lint sticking to blower fins reduce fan propulsion, while clogged coil fins restrict airflow across heat-exchange surfaces. Cleaning restores design airflow specifications.',
      },
      {
        question: 'Is HVAC component cleaning different from duct cleaning?',
        answer: 'Yes. Air duct cleaning focuses on the distribution channels (ductwork and registers), while HVAC cleaning focuses on the mechanical air handler unit and blower assembly that pushes the air.',
      }
    ],
  },
  'chimney-cleaning': {
    slug: 'chimney-cleaning',
    metaTitle: 'Chimney Cleaning Services | Fresh Breeze',
    metaDescription: 'Professional chimney cleaning and fireplace flue sweep services to remove soot and creosote buildup for safer indoor heating. Request a free quote today.',
    h1: 'Professional Chimney Cleaning Services',
    heroSummary: 'Thorough fireplace and chimney flue sweeps to remove combustible creosote, soot deposits, and drafting blockages for safe, dependable fireplace maintenance.',
    faqs: [
      {
        question: 'What is creosote and why must it be swept from chimneys?',
        answer: 'Creosote is a highly flammable byproduct of wood and solid fuel burning that condenses along flue liner walls. If left uncleaned, high heat can ignite creosote and cause dangerous chimney fires.',
      },
      {
        question: 'Will chimney sweeping create a mess inside my living room?',
        answer: 'No. Our technicians use heavy-duty hearth drop cloths, sealed flue vacuums, and negative containment equipment to ensure all loosened soot and ash are contained immediately at the fireplace opening.',
      },
      {
        question: 'How frequently should residential chimneys be cleaned?',
        answer: 'Annual inspections and sweeps are standard for fireplaces burned seasonally, or after burning roughly one full cord of wood.',
      }
    ],
  },
};

interface ServicePageProps {
  serviceId: string;
  onBackToHome: () => void;
  onOpenQuote: (serviceName?: string) => void;
  onOpenCallback: () => void;
  onNavigateToService: (serviceSlug: string) => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
}

export const ServicePage: React.FC<ServicePageProps> = ({
  serviceId,
  onBackToHome,
  onOpenQuote,
  onOpenCallback,
  onNavigateToService,
  onOpenPrivacyPolicy,
  onOpenTerms,
  theme,
  onToggleTheme,
}) => {
  const service = SERVICES_DATA.find((s) => s.id === serviceId) || SERVICES_DATA[0];
  const seo = SERVICE_SEO_MAP[service.id] || SERVICE_SEO_MAP['air-duct-cleaning'];
  const regularPrice = getServiceRegularPrice(service.title);
  const seasonal = useSeasonalPromo();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    updateDocumentSEO({
      title: seo.metaTitle,
      description: seo.metaDescription,
      canonicalPath: `/services/${seo.slug}`,
    });

    // Inject rich Schema.org structured data (Breadcrumbs, Service, and FAQPage)
    setPageStructuredData({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          '@id': `${CANONICAL_DOMAIN}/services/${seo.slug}#breadcrumb`,
          'itemListElement': [
            {
              '@type': 'ListItem',
              'position': 1,
              'name': 'Home',
              'item': `${CANONICAL_DOMAIN}/`,
            },
            {
              '@type': 'ListItem',
              'position': 2,
              'name': 'Services',
              'item': `${CANONICAL_DOMAIN}/#services`,
            },
            {
              '@type': 'ListItem',
              'position': 3,
              'name': service.title,
              'item': `${CANONICAL_DOMAIN}/services/${seo.slug}`,
            },
          ],
        },
        {
          '@type': 'Service',
          '@id': `${CANONICAL_DOMAIN}/services/${seo.slug}#service`,
          'name': `${service.title} Services`,
          'serviceType': service.title,
          'description': service.description,
          'provider': {
            '@type': 'HomeAndConstructionBusiness',
            '@id': `${CANONICAL_DOMAIN}/#business`,
            'name': 'Fresh Breeze Air Duct Cleaning USA',
          },
          'areaServed': {
            '@type': 'Country',
            'name': 'United States',
          },
          'offers': {
            '@type': 'Offer',
            'price': regularPrice,
            'priceCurrency': 'USD',
            'availability': 'https://schema.org/InStock',
          },
        },
        {
          '@type': 'FAQPage',
          '@id': `${CANONICAL_DOMAIN}/services/${seo.slug}#faq`,
          'mainEntity': seo.faqs.map((faq) => ({
            '@type': 'Question',
            'name': faq.question,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': faq.answer,
            },
          })),
        },
      ],
    });

    return () => {
      // Clean up dynamic structured data and revert to homepage SEO
      setPageStructuredData(null);
      updateDocumentSEO({
        title: 'Air Duct Cleaning USA | Fresh Breeze Air Duct Cleaning',
        description: 'Professional air duct cleaning services, dryer vent cleaning, HVAC cleaning, and chimney cleaning across the USA. Request your free upfront quote today.',
        canonicalPath: '/',
      });
    };
  }, [seo, service, regularPrice]);

  const otherServices = SERVICES_DATA.filter((s) => s.id !== service.id);

  const getIcon = () => {
    switch (service.iconName) {
      case 'Wind': return <Wind className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
      case 'Flame': return <Flame className="w-5 h-5 text-amber-500 dark:text-amber-400" />;
      case 'Cpu': return <Cpu className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
      default: return <Wind className="w-5 h-5 text-sky-600 dark:text-sky-400" />;
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-linear-to-b from-sky-50/40 via-white to-sky-50/40 dark:from-slate-950 dark:via-slate-900/60 dark:to-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200 flex flex-col">
      {/* Top Sticky Navigation */}
      <header className="sticky top-0 z-40 glass-surface border-b border-white/80 dark:border-white/10 backdrop-blur-xl w-full max-w-full shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              onClick={onBackToHome}
              className="glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-400 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Back</span>
            </button>
            <div className="hidden sm:block h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0" />
            <a href="/" onClick={(e) => { e.preventDefault(); onBackToHome(); }} className="shrink min-w-0">
              <Logo size="sm" />
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {theme && onToggleTheme && (
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            )}
            <a
              href={SMS_URL}
              className="glass-pill hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-white transition-all cursor-pointer shadow-2xs"
              aria-label="Text us at (737) 282-1351"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>TEXT US: {SMS_PHONE_FORMATTED}</span>
            </a>
            <button
              onClick={() => onOpenQuote(service.title)}
              className="btn-gradient-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-[11px] sm:text-xs font-bold text-white shadow-md hover:shadow-lg transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span>FREE QUOTE</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Service Content */}
      <main className="grow w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-8 sm:space-y-12 overflow-hidden">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <button onClick={onBackToHome} className="hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer">
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>Services</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">{service.title}</span>
        </nav>

        {/* Hero Section */}
        <section className="glass-surface rounded-3xl border border-white/80 dark:border-white/10 shadow-[0_20px_50px_rgba(2,132,199,0.08),0_0_0_1px_rgba(255,255,255,0.9)_inset] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-6 sm:p-10 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4 text-left">
              <div className="inline-flex items-center gap-2 glass-pill px-3.5 py-1.5 rounded-full text-sky-800 dark:text-sky-300 text-xs font-semibold shadow-2xs">
                {getIcon()}
                <span>Fresh Breeze Residential Cleaning</span>
              </div>

              {/* H1 Heading */}
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight font-display">
                {seo.h1}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {seo.heroSummary}
              </p>

              {/* Price & Promo Highlight */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <div className="px-3.5 py-1.5 rounded-2xl glass-surface border border-white/80 dark:border-white/10 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                  Regular Price: ${regularPrice}
                </div>
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/80 backdrop-blur-md border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-300 shadow-2xs">
                  <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>40% OFF with code {seasonal.activeCouponCode}</span>
                </div>
              </div>

              {/* CTA Action Buttons */}
              <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
                <button
                  onClick={() => onOpenQuote(service.title)}
                  className="btn-gradient-primary w-full sm:w-auto px-6 py-3.5 rounded-2xl text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>GET A FREE QUOTE ON THIS SERVICE</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={SMS_URL}
                  className="glass-pill w-full sm:w-auto px-5 py-3.5 rounded-2xl text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                  aria-label="Text us at (737) 282-1351"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>TEXT US: {SMS_PHONE_FORMATTED}</span>
                </a>
              </div>
            </div>

            {/* Visual Image */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl overflow-hidden shadow-md border-2 border-white dark:border-slate-800 aspect-4/3">
                <img
                  src={service.image}
                  srcSet={getServiceSrcSet(service)}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 640px"
                  alt={service.imageAlt}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  width={service.imageWidth}
                  height={service.imageHeight}
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Service Scope Section */}
        <section className="glass-surface rounded-3xl border border-white/80 dark:border-white/10 shadow-sm p-6 sm:p-10 space-y-6 text-left">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-display">
              What Our {service.title} Service Includes
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {service.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            {service.whatIncluded.map((item, idx) => (
              <div 
                key={idx} 
                className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/60 backdrop-blur-md border border-white/80 dark:border-white/10 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 shadow-2xs"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <span className="leading-relaxed">{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Warning Signs & Homeowner Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
          {/* Warning Signs */}
          <section className="glass-surface rounded-3xl border border-white/80 dark:border-white/10 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="w-5 h-5" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
                Signs It May Be Time for Cleaning
              </h2>
            </div>
            <div className="space-y-2.5">
              {service.warningSigns.map((sign, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 backdrop-blur-md border border-amber-200/80 dark:border-amber-900/40 text-xs sm:text-sm text-slate-800 dark:text-slate-200 flex items-start gap-2.5 shadow-2xs">
                  <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                  <span>{sign}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Benefits */}
          <section className="glass-surface rounded-3xl border border-white/80 dark:border-white/10 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
              <Sparkles className="w-5 h-5" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
                Key Homeowner Benefits
              </h2>
            </div>
            <div className="space-y-2.5">
              {service.homeownerBenefits.map((benefit, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 backdrop-blur-md border border-sky-200/80 dark:border-sky-900/40 text-xs sm:text-sm text-slate-800 dark:text-slate-200 flex items-start gap-2.5 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Service-Specific FAQ Section */}
        <section className="glass-surface rounded-3xl border border-white/80 dark:border-white/10 shadow-sm p-6 sm:p-10 space-y-6 text-left">
          <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
            <HelpCircle className="w-5 h-5" />
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-display">
              Frequently Asked Questions About {service.title}
            </h2>
          </div>

          <div className="space-y-4">
            {seo.faqs.map((faq, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-white/70 dark:bg-slate-800/60 backdrop-blur-md border border-white/80 dark:border-white/10 space-y-2 shadow-2xs">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {faq.question}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Equipment Explained Section (Air Duct & Dryer Vent) */}
        <EquipmentSection serviceId={service.id} />

        {/* Internal Linking: Explore Other Cleaning Services */}
        <section className="glass-surface rounded-3xl p-6 sm:p-8 space-y-4 text-left border border-white/80 dark:border-white/10 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-display">
            Explore Other Professional Cleaning Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {otherServices.map((other) => (
              <button
                key={other.id}
                onClick={() => onNavigateToService(other.id)}
                className="p-4 rounded-2xl bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-white/80 dark:border-white/10 hover:border-sky-300 dark:hover:border-sky-500 text-left transition-all group cursor-pointer shadow-2xs hover:shadow-xs"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 flex items-center justify-between">
                  <span>{other.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {other.tagline}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Bottom Conversion Banner */}
        <div className="p-8 sm:p-10 rounded-3xl bg-linear-to-r from-sky-600 via-sky-700 to-emerald-700 text-white text-center space-y-4 shadow-xl border border-white/20">
          <h2 className="text-2xl sm:text-3xl font-black font-display">
            Ready to Schedule Your {service.title}?
          </h2>
          <p className="text-xs sm:text-sm text-sky-100 max-w-xl mx-auto">
            Get an upfront, transparent estimate for your home with zero obligation.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => onOpenQuote(service.title)}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white text-sky-800 hover:bg-sky-50 font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              REQUEST A FREE QUOTE
            </button>
            <a
              href={SMS_URL}
              className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer backdrop-blur-md"
              aria-label="Text us at (737) 282-1351"
            >
              <MessageSquare className="w-4 h-4 text-emerald-300" />
              <span>TEXT US: {SMS_PHONE_FORMATTED}</span>
            </a>
          </div>
        </div>
      </main>

      {/* Simple Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} Fresh Breeze Air Duct Cleaning USA. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <button onClick={onBackToHome} className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer">
              Home
            </button>
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                if (onOpenPrivacyPolicy) {
                  onOpenPrivacyPolicy();
                } else {
                  window.location.pathname = '/privacy-policy';
                }
              }}
              className="hover:text-slate-800 dark:hover:text-slate-200"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                if (onOpenTerms) {
                  onOpenTerms();
                } else {
                  window.location.pathname = '/terms';
                }
              }}
              className="hover:text-slate-800 dark:hover:text-slate-200"
            >
              Terms &amp; Conditions
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
