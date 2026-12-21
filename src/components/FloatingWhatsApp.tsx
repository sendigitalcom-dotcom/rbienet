import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, Send, X } from 'lucide-react';
import { WhatsAppIcon } from './SocialIcons';
import { triggerButtonRipple } from '../lib/buttonRipple';

const QUICK_MESSAGES = [
  {
    id: 'info',
    label: 'Demande d’information',
    text: 'Bonjour WELLINK Com, je souhaite obtenir des informations sur vos services à Dakar.',
  },
  {
    id: 'service',
    label: 'Demander un service',
    text: 'Bonjour WELLINK Com, j’aimerais échanger autour d’un besoin en communication santé, digital ou bien-être.',
  },
  {
    id: 'rdv',
    label: 'Prendre rendez-vous',
    text: 'Bonjour WELLINK Com, je souhaite convenir d’un rendez-vous pour présenter mon projet.',
  },
];

export function FloatingWhatsApp() {
  const [open, setOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>('info');
  const [message, setMessage] = useState(QUICK_MESSAGES[0].text);
  const [recipientPhone, setRecipientPhone] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShowTop(y > 360);
      setScrolled(y > 80);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const sanitizedPhone = useMemo(() => recipientPhone.replace(/[^\d]/g, ''), [recipientPhone]);

  const whatsappHref = useMemo(() => {
    const base = sanitizedPhone ? `https://wa.me/${sanitizedPhone}` : 'https://wa.me/';
    const trimmed = message.trim();
    return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
  }, [sanitizedPhone, message]);

  const handlePresetClick = (presetId: string, presetText: string) => {
    setSelectedPreset(presetId);
    setMessage(presetText);
  };

  const handleScrollTop = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerButtonRipple(e, 'dark');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.94 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Ouvrir WhatsApp"
            className="w-[min(20.5rem,calc(100vw-2.5rem))] rounded-2xl border border-[#80B9A0]/60 bg-white shadow-xl overflow-hidden"
          >
            <div className="bg-[#123447] text-white px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#159A91] flex items-center justify-center shrink-0">
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold leading-tight truncate">
                    WhatsApp WELLINK Com
                  </div>
                  <div className="text-[11px] text-[#F1F6F5]/80 leading-tight">
                    Préparez votre message
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer la fenêtre WhatsApp"
                className="p-1.5 rounded-lg text-[#F1F6F5]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 bg-[#F1F6F5]/60">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MESSAGES.map((preset) => {
                  const active = selectedPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={(e) => {
                        triggerButtonRipple(e, active ? 'light' : 'dark');
                        handlePresetClick(preset.id, preset.text);
                      }}
                      className={`btn-dynamic px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                        active
                          ? 'bg-[#159A91] text-white border-[#159A91]'
                          : 'bg-white text-[#123447] border-[#80B9A0]/50 hover:border-[#159A91]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="wa-message"
                  className="block text-[11px] font-semibold text-[#123447] mb-1"
                >
                  Message
                </label>
                <textarea
                  id="wa-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#123447] focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                />
              </div>

              <div>
                <label
                  htmlFor="wa-phone"
                  className="block text-[11px] font-semibold text-[#123447] mb-1"
                >
                  Numéro WhatsApp destinataire (optionnel)
                </label>
                <input
                  id="wa-phone"
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="Indicatif pays et numéro (sans +)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#123447] focus:outline-none focus:ring-2 focus:ring-[#159A91]/25 focus:border-[#159A91]"
                />
              </div>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  triggerButtonRipple(e, 'light');
                  window.setTimeout(() => setOpen(false), 180);
                }}
                className="btn-dynamic w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#159A91] hover:bg-[#117A73] text-white text-xs font-semibold shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ouvrir dans WhatsApp</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        <AnimatePresence>
          {showTop && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.7, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.7, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={handleScrollTop}
              aria-label="Remonter en haut de la page"
              title="Haut de page"
              className="btn-dynamic w-10 h-10 rounded-full border border-[#80B9A0]/70 bg-white/95 text-[#123447] shadow-md flex items-center justify-center hover:bg-[#123447] hover:text-white hover:border-[#123447] cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>

        <div className="relative">
          {!open && (
            <span
              aria-hidden="true"
              className="wa-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-[#159A91]"
            />
          )}
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            onClick={(e) => {
              triggerButtonRipple(e, 'light');
              setOpen((prev) => !prev);
            }}
            aria-expanded={open}
            aria-label="Discuter sur WhatsApp"
            className="btn-dynamic relative flex items-center justify-center gap-2 h-12 rounded-full bg-[#159A91] hover:bg-[#117A73] text-white shadow-lg cursor-pointer px-3.5 sm:px-4"
          >
            {open ? (
              <X className="w-5 h-5 shrink-0" />
            ) : (
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
            )}
            <AnimatePresence initial={false}>
              {!open && !scrolled && (
                <motion.span
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 'auto', opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="hidden sm:inline text-xs font-semibold whitespace-nowrap overflow-hidden"
                >
                  WhatsApp
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
