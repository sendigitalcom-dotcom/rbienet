import React, { useEffect, useMemo, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n';
import {
  ABOUT_TEAM_IMAGE_URL,
  DEMO_PROVIDERS,
  DEMO_SERVICES,
  HERO_IMAGE_URL,
  resolveServiceImage,
} from '../data/demoData';
import {
  fetchPublishedServices,
  fetchValidatedProviders,
  submitContactInquiry,
} from '../lib/firestoreService';
import { triggerButtonRipple } from '../lib/buttonRipple';
import { SERVICE_CATEGORIES, type ProviderProfile, type ServiceItem } from '../types/domain';
import { FloatingWhatsApp } from './FloatingWhatsApp';
import { ResilientImage } from './ResilientImage';
import { SocialLinksBar } from './SocialIcons';

interface PublicSiteProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onEnterWorkspace: (initialTab?: 'services' | 'request' | 'appointment') => void;
  onSelectServiceForRequest: (service: ServiceItem) => void;
}

export function PublicSite({
  onOpenAuth,
  onEnterWorkspace,
  onSelectServiceForRequest,
}: PublicSiteProps) {
  const { t } = useI18n();
  const { firebaseUser, userAccount } = useAuth();

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [providers, setProviders] = useState<ProviderProfile[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('Toutes');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadPublic = async () => {
      try {
        const [srvList, provList] = await Promise.all([
          fetchPublishedServices(),
          fetchValidatedProviders(),
        ]);
        if (!active) return;
        setServices(
          srvList.length > 0
            ? srvList
            : DEMO_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null }))
        );
        setProviders(
          provList.length > 0
            ? provList
            : DEMO_PROVIDERS.map((p) => ({ ...p, createdAt: null, updatedAt: null }))
        );
      } catch {
        if (!active) return;
        setServices(DEMO_SERVICES.map((s) => ({ ...s, createdAt: null, updatedAt: null })));
        setProviders(DEMO_PROVIDERS.map((p) => ({ ...p, createdAt: null, updatedAt: null })));
      } finally {
        if (active) setLoadingPublic(false);
      }
    };
    void loadPublic();
    return () => {
      active = false;
    };
  }, []);

  const filteredServices = useMemo(() => {
    if (activeCategory === 'Toutes') return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const handleServiceAction = (service: ServiceItem) => {
    if (firebaseUser && firebaseUser.emailVerified && userAccount) {
      onSelectServiceForRequest(service);
    } else {
      onOpenAuth('register');
    }
  };

  const handleBookAction = () => {
    if (firebaseUser && firebaseUser.emailVerified && userAccount) {
      onEnterWorkspace('appointment');
    } else {
      onOpenAuth('login');
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSuccess(false);

    if (contactName.trim().length < 2) {
      setContactError('Veuillez saisir votre nom complet.');
      return;
    }
    if (!contactEmail.includes('@')) {
      setContactError('Veuillez saisir une adresse email valide.');
      return;
    }
    if (contactSubject.trim().length < 3) {
      setContactError('Veuillez préciser l’objet de votre demande.');
      return;
    }
    if (contactMessage.trim().length < 10) {
      setContactError('Veuillez décrire votre besoin (10 caractères minimum).');
      return;
    }

    setContactSending(true);
    try {
      await submitContactInquiry({
        fullName: contactName,
        email: contactEmail,
        phone: contactPhone,
        organization: contactOrg,
        subject: contactSubject,
        message: contactMessage,
      });
      setContactSuccess(true);
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactOrg('');
      setContactSubject('');
      setContactMessage('');
    } catch {
      setContactError('Impossible d’envoyer le message pour le moment. Veuillez réessayer.');
    } finally {
      setContactSending(false);
    }
  };

  const isSignedAndReady = Boolean(firebaseUser && firebaseUser.emailVerified && userAccount);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  return (
    <div className="min-h-screen bg-white text-[#123447] flex flex-col">
      {/* Top Navigation Bar — Strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#accueil"
            className="font-display text-lg font-bold tracking-tight text-[#123447] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#services"
              className="hover:text-[#159A91] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.services}
            </a>
            <a
              href="#apropos"
              className="hover:text-[#159A91] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.about}
            </a>
            <a
              href="#prestataires"
              className="hover:text-[#159A91] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.providers}
            </a>
            <a
              href="#contact"
              className="hover:text-[#159A91] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.contact}
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                triggerButtonRipple(e, 'light');
                if (isSignedAndReady) {
                  onEnterWorkspace();
                } else {
                  onOpenAuth('login');
                }
              }}
              className="btn-dynamic px-4 py-2 rounded-lg bg-[#123447] text-white text-xs sm:text-sm font-medium hover:bg-[#0D2736] whitespace-nowrap shrink-0 cursor-pointer shadow-xs hover:shadow-md"
            >
              {isSignedAndReady ? t.nav.workspace : t.nav.login}
            </button>
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-[#123447] hover:bg-[#F1F6F5] transition-colors cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Scroll progress bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress, transformOrigin: '0% 50%' }}
          className="h-[2px] w-full bg-[#159A91]"
        />

        {mobileNavOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            {[
              { href: '#services', label: t.nav.services },
              { href: '#apropos', label: t.nav.about },
              { href: '#prestataires', label: t.nav.providers },
              { href: '#contact', label: t.nav.contact },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="block py-2 text-sm font-medium text-[#123447] hover:text-[#159A91]"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section id="accueil" className="border-b border-[#80B9A0]/30 bg-[#F1F6F5]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs sm:text-sm font-semibold text-[#159A91] mb-3">
                  {t.hero.kicker}
                </p>
                <h1 className="text-[clamp(2rem,3.6vw,3.25rem)] font-bold tracking-tight text-[#123447] leading-[1.12] text-balance mb-5">
                  {t.hero.headline}
                </h1>
                <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
                  {t.hero.subheadline}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#services"
                    onClick={(e) => triggerButtonRipple(e, 'light')}
                    className="btn-dynamic group inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] shadow-xs hover:shadow-md whitespace-nowrap shrink-0"
                  >
                    <span>{t.hero.ctaPrimary}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </a>
                  <button
                    type="button"
                    onClick={(e) => {
                      triggerButtonRipple(e, 'dark');
                      handleBookAction();
                    }}
                    className="btn-dynamic group inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#80B9A0] bg-white text-[#123447] text-sm font-medium hover:border-[#159A91] shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-[#159A91] transition-transform duration-200 group-hover:scale-110" />
                    <span>{t.hero.ctaSecondary}</span>
                  </button>
                  {!isSignedAndReady && (
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerButtonRipple(e, 'dark');
                        onOpenAuth('register');
                      }}
                      className="btn-dynamic inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-[#159A91] hover:bg-white/70 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{t.hero.ctaCreateAccount}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <ResilientImage
                    src={HERO_IMAGE_URL}
                    alt="Équipe WELLINK Com à Dakar collaborant avec des professionnels de santé"
                    fallbackTitle="WELLINK Com — Dakar, Sénégal"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* 5 Expertise Domains Strip below hero */}
            <div className="mt-12 pt-8 border-t border-[#80B9A0]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {SERVICE_CATEGORIES.map((cat, idx) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left group cursor-pointer"
                >
                  <div className="font-mono-tabular text-xs font-semibold text-[#159A91] mb-1">
                    0{idx + 1}.
                  </div>
                  <div className="text-sm font-semibold text-[#123447] group-hover:text-[#159A91] transition-colors leading-snug">
                    {cat}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Services & Catalog Section */}
        <section id="services" className="py-16 lg:py-24 bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-semibold text-[#159A91] mb-2">
                  Catalogue des expertises
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#123447] tracking-tight text-balance">
                  Cinq pôles de services dédiés à la santé et au bien-être
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    triggerButtonRipple(e, 'dark');
                    handleBookAction();
                  }}
                  className="btn-dynamic group inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#80B9A0] text-[#123447] text-xs sm:text-sm font-medium hover:bg-[#F1F6F5] hover:border-[#159A91] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#159A91] transition-transform duration-200 group-hover:scale-110" />
                  Prendre rendez-vous
                </button>
              </div>
            </div>

            {/* Category filter tabs with animated active indicator */}
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F1F6F5] rounded-xl mb-10">
              {['Toutes', ...SERVICE_CATEGORIES].map((cat) => {
                const isActive = activeCategory === cat;
                const label = cat === 'Toutes' ? 'Toutes les catégories' : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={(e) => {
                      triggerButtonRipple(e, isActive ? 'light' : 'dark');
                      setActiveCategory(cat);
                    }}
                    className={`relative px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isActive ? 'text-white' : 'text-[#123447]/80 hover:text-[#123447]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeServiceCategoryPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#123447] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            {loadingPublic ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="h-80 rounded-2xl border border-slate-200 bg-[#F1F6F5] animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map((service) => (
                  <motion.article
                    key={service.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="card-lift group rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col hover:border-[#159A91]/70 hover:shadow-md"
                  >
                    <div className="aspect-[4/3] bg-[#F1F6F5] overflow-hidden">
                      <ResilientImage
                        src={resolveServiceImage(service)}
                        alt={service.title}
                        fallbackTitle={service.category}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="text-xs text-slate-500 mb-2">
                        <span>{service.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#159A91] font-semibold">
                          {service.indicativePrice}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#123447] mb-2 leading-snug">
                        {service.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-6">
                        {service.description}
                      </p>
                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            triggerButtonRipple(e, 'dark');
                            handleServiceAction(service);
                          }}
                          className="btn-dynamic group/cta inline-flex items-center gap-1.5 px-3 py-1.5 -ml-3 rounded-lg text-sm font-semibold text-[#123447] hover:text-[#159A91] hover:bg-[#F1F6F5] cursor-pointer whitespace-nowrap"
                        >
                          <span>Demander ce service</span>
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/cta:translate-x-1" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* À propos Section */}
        <section id="apropos" className="py-16 lg:py-24 bg-[#F1F6F5] border-b border-[#80B9A0]/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-5">
                <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-white">
                  <ResilientImage
                    src={ABOUT_TEAM_IMAGE_URL}
                    alt="Équipe de spécialistes WELLINK Com à Dakar"
                    fallbackTitle="Équipe WELLINK Com"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-xs font-semibold text-[#159A91] mb-2">
                  À propos de WELLINK Com
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#123447] tracking-tight text-balance mb-4">
                  {t.about.title}
                </h2>
                <p className="text-base font-medium text-[#123447] leading-relaxed mb-4">
                  {t.about.lead}
                </p>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4">
                  {t.about.p1}
                </p>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
                  {t.about.p2}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-[#80B9A0]/40">
                  <div>
                    <div className="font-mono-tabular text-lg font-bold text-[#123447]">Dakar</div>
                    <div className="text-xs text-slate-600">Implantation commerciale initiale</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-lg font-bold text-[#159A91]">5 pôles</div>
                    <div className="text-xs text-slate-600">Expertises santé & digital</div>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-lg font-bold text-[#123447]">Sénégal</div>
                    <div className="text-xs text-slate-600">Déploiement progressif national</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pourquoi choisir WELLINK Com & Comment ça marche */}
        <section className="py-16 lg:py-24 bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-20">
            <div>
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-semibold text-[#159A91] mb-2">
                  Valeur ajoutée
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#123447] tracking-tight mb-3">
                  {t.whyUs.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-600">{t.whyUs.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {t.whyUs.items.map((item) => (
                  <div
                    key={item.index}
                    className="card-lift p-6 rounded-2xl border border-[#80B9A0]/40 bg-[#F1F6F5]/60 hover:border-[#159A91]/60 hover:shadow-sm"
                  >
                    <div className="font-mono-tabular text-xs font-semibold text-[#159A91] mb-2">
                      {item.index}.
                    </div>
                    <h3 className="text-base font-semibold text-[#123447] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-12 border-t border-slate-200">
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-semibold text-[#159A91] mb-2">
                  Parcours plateforme
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#123447] tracking-tight mb-3">
                  {t.howItWorks.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-600">{t.howItWorks.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {t.howItWorks.steps.map((step) => (
                  <div
                    key={step.num}
                    className="card-lift p-6 rounded-2xl border border-slate-200 bg-white flex flex-col hover:border-[#159A91]/60 hover:shadow-sm"
                  >
                    <div className="font-mono-tabular text-sm font-bold text-[#159A91] mb-3">
                      {step.num}
                    </div>
                    <h3 className="text-base font-semibold text-[#123447] mb-2">
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Prestataires & Expertises Validés */}
        <section id="prestataires" className="py-16 lg:py-24 bg-[#F1F6F5] border-b border-[#80B9A0]/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#159A91] mb-2">
                  Réseau d’expertise validé
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#123447] tracking-tight mb-2">
                  Prestataires et pôles de compétences
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Seuls les profils vérifiés et validés par l’administration WELLINK Com sont présentés publiquement.
                </p>
              </div>
              {!isSignedAndReady && (
                <button
                  type="button"
                  onClick={(e) => {
                    triggerButtonRipple(e, 'dark');
                    onOpenAuth('register');
                  }}
                  className="btn-dynamic px-4 py-2.5 rounded-lg border border-[#80B9A0] bg-white text-[#123447] text-xs sm:text-sm font-medium hover:border-[#159A91] shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Rejoindre en tant que prestataire
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {providers.map((prov) => (
                <div
                  key={prov.userId}
                  className="card-lift p-6 rounded-2xl border border-slate-200 bg-white flex flex-col hover:border-[#159A91]/60 hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-3">
                    <span>{prov.city}</span>
                    <span className="inline-flex items-center gap-1 text-[#159A91] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Profil validé
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#123447] mb-1">
                    {prov.professionalName}
                  </h3>
                  <p className="text-xs font-medium text-[#159A91] mb-3">{prov.specialty}</p>
                  <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-4">
                    {prov.description}
                  </p>
                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                    <div>
                      <span className="font-medium text-[#123447]">Compétences : </span>
                      <span>{prov.skills.join(' · ')}</span>
                    </div>
                    <div>
                      <span className="font-medium text-[#123447]">Disponibilités : </span>
                      <span>{prov.availabilities.join(' · ')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact & Lead Capture */}
        <section id="contact" className="py-16 lg:py-24 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-[#159A91] mb-2">
                  Demande de renseignements
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#123447] tracking-tight mb-4">
                  {t.contact.title}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
                  {t.contact.subtitle}
                </p>

                <div className="space-y-4 pt-6 border-t border-slate-200 text-sm text-slate-700">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#159A91] mt-1 shrink-0" />
                    <div>
                      <div className="font-semibold text-[#123447]">Zone d’intervention</div>
                      <div className="text-slate-600">
                        Dakar, Sénégal (implantation commerciale initiale) · Déploiement progressif dans les autres régions du Sénégal
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#159A91] mt-1 shrink-0" />
                    <div>
                      <div className="font-semibold text-[#123447]">Espace personnalisé</div>
                      <div className="text-slate-600">
                        Créez un compte client pour suivre vos demandes, réserver un rendez-vous et consulter votre historique.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-5 rounded-xl bg-[#F1F6F5] border border-[#80B9A0]/40 space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-sm font-semibold text-[#123447]">
                      {isSignedAndReady ? 'Suivez WELLINK Com' : 'Accès aux services personnalisés'}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {isSignedAndReady
                        ? 'Retrouvez nos actualités, conseils santé et réalisations sur nos réseaux sociaux ou via le bouton WhatsApp en bas à droite.'
                        : 'Les visiteurs peuvent consulter librement les services et envoyer une demande ci-contre. Pour déposer une demande de prestation ou réserver un rendez-vous, créez votre espace personnel.'}
                    </p>
                  </div>
                  {!isSignedAndReady && (
                    <button
                      type="button"
                      onClick={(e) => {
                        triggerButtonRipple(e, 'light');
                        onOpenAuth('register');
                      }}
                      className="btn-dynamic px-4 py-2 rounded-lg bg-[#123447] text-white text-xs font-medium hover:bg-[#0D2736] shadow-xs cursor-pointer"
                    >
                      Créer un compte gratuitement
                    </button>
                  )}
                  <div className="pt-3 border-t border-[#80B9A0]/30 space-y-2">
                    <div className="text-[11px] font-semibold text-[#123447]">
                      Nos réseaux sociaux
                    </div>
                    <SocialLinksBar />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleContactSubmit}
                  className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-[#F1F6F5]/70 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#123447] mb-1">
                        Nom et prénom *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Votre nom complet"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#123447] mb-1">
                        Email professionnel *
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="nom@structure.sn"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#123447] mb-1">
                        Téléphone (optionnel)
                      </label>
                      <input
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+221 ..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#123447] mb-1">
                        Organisation / Cabinet
                      </label>
                      <input
                        type="text"
                        value={contactOrg}
                        onChange={(e) => setContactOrg(e.target.value)}
                        placeholder="Nom de votre structure"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#123447] mb-1">
                      Objet de la demande *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Ex. Communication digitale, site web clinique, atelier bien-être..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#123447] mb-1">
                      Message *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Décrivez votre besoin et vos objectifs..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                    />
                  </div>

                  {contactError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                      {contactError}
                    </div>
                  )}
                  {contactSuccess && (
                    <div className="p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#159A91]" />
                      <span>
                        Votre demande de renseignements a bien été enregistrée. L’équipe WELLINK Com vous répondra prochainement.
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={contactSending}
                    onClick={(e) => triggerButtonRipple(e, 'light')}
                    className="btn-dynamic w-full sm:w-auto px-6 py-3 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] shadow-xs hover:shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {contactSending ? 'Envoi en cours...' : 'Envoyer ma demande'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#80B9A0]/40 bg-[#F1F6F5] py-10 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="font-display text-base font-bold text-[#123447] mb-1">
                {t.brand}
              </div>
              <p className="text-xs text-slate-600">{t.footer.location}</p>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs text-[#123447]">
              <a href="#services" className="hover:text-[#159A91] transition-colors">
                {t.nav.services}
              </a>
              <a href="#apropos" className="hover:text-[#159A91] transition-colors">
                {t.nav.about}
              </a>
              <a href="#contact" className="hover:text-[#159A91] transition-colors">
                {t.nav.contact}
              </a>
              <button
                type="button"
                onClick={() => setLegalOpen(true)}
                className="hover:text-[#159A91] transition-colors cursor-pointer"
              >
                {t.footer.legal}
              </button>
            </div>
            <SocialLinksBar variant="compact" />
          </div>
          <div className="pt-5 border-t border-[#80B9A0]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>{t.footer.rights}</span>
            <span>Suivez nos actualités et écrivez-nous sur WhatsApp.</span>
          </div>
        </div>
      </footer>

      <FloatingWhatsApp />

      {legalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 sm:p-8 relative">
            <button
              type="button"
              onClick={() => setLegalOpen(false)}
              aria-label="Fermer"
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              Mentions légales & protection des données
            </h3>
            <div className="text-sm text-slate-600 space-y-3 leading-relaxed">
              <p>
                <strong>WELLINK Com</strong> est une plateforme de communication santé, solutions digitales, coordination bien-être, formation professionnelle et accompagnement basée à Dakar, Sénégal.
              </p>
              <p>
                Conformément au périmètre de la plateforme, aucune donnée médicale sensible de patients ni aucun dossier médical électronique n’est collecté ou stocké. Les informations personnelles de compte sont strictement cloisonnées et accessibles uniquement à leur titulaire et à l’administration habilitée.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
