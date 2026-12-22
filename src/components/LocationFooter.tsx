import { Check, Copy, ExternalLink, MapPin, Phone } from 'lucide-react';
import { useState } from 'react';
import { OPERATING_HOURS, RESTAURANT_INFO } from '../data/shogunData';
import { getOpenStatusLabel } from '../utils/restaurantLogic';

interface LocationFooterProps {
  onOpenPortal: () => void;
}

export function LocationFooter({
  onOpenPortal,
}: LocationFooterProps) {
  const [copied, setCopied] = useState(false);
  const openStatus = getOpenStatusLabel();
  const todayIndex = new Date(Date.now() + 60 * 60 * 1000).getUTCDay();

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(
        `${RESTAURANT_INFO.addressLine}, ${RESTAURANT_INFO.cityCountry}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <section id="visit" className="scroll-mt-16 py-20 md:py-24 bg-obsidian border-b hairline">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            {/* Location Details & Hours */}
            <div className="lg:col-span-6 space-y-8 flex flex-col justify-between">
              <div className="space-y-4">
                <p className="text-[12px] tracking-[0.06em] text-bronze">
                  Location &amp; Hours
                </p>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-normal text-ivory text-balance">
                  Find Us in Maitama
                </h2>
                <p className="text-[15px] text-stone leading-relaxed">
                  {openStatus.label} — {openStatus.detail}. {RESTAURANT_INFO.parkingNote}.
                </p>
              </div>

              <div className="space-y-5 border-t hairline pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-stone">Address</p>
                    <p className="text-base text-ivory">{RESTAURANT_INFO.addressLine}</p>
                    <p className="text-sm text-stone">{RESTAURANT_INFO.cityCountry}</p>
                  </div>
                  <button
                    type="button"
                    onClick={copyAddress}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border hairline text-xs text-stone hover:text-ivory hover:border-bronze transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-jade" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Address'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <p className="text-xs text-stone mb-1">Reservations &amp; Concierge</p>
                    <a
                      href={RESTAURANT_INFO.phoneHref}
                      className="inline-flex items-center gap-2 text-sm text-ivory hover:text-bronze transition-colors tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5 text-bronze" />
                      {RESTAURANT_INFO.phone}
                    </a>
                  </div>
                  <div>
                    <p className="text-xs text-stone mb-1">Instagram</p>
                    <a
                      href={RESTAURANT_INFO.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm text-ivory hover:text-bronze transition-colors"
                    >
                      {RESTAURANT_INFO.instagram}
                      <ExternalLink className="w-3.5 h-3.5 text-stone" />
                    </a>
                  </div>
                </div>
              </div>

              {/* Operating Hours Table */}
              <div className="border-t hairline pt-6">
                <h3 className="text-xs tracking-[0.06em] text-stone mb-4">Hours of Operation</h3>
                <div className="divide-y divide-[rgba(242,236,225,0.08)]">
                  {OPERATING_HOURS.map((row) => {
                    const isToday = row.dayIndices.includes(todayIndex);
                    return (
                      <div
                        key={row.dayRange}
                        className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm ${
                          isToday ? 'text-ivory' : 'text-stone'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-medium">
                          <span>{row.dayRange}</span>
                          {isToday && <span className="text-[11px] text-bronze">(Today)</span>}
                        </div>
                        <div className="tabular-nums text-[13px] sm:text-right">
                          <span>
                            {row.lunch.split('–')[0].trim()} – {row.dinner.split('–')[1].trim()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-stone/80 mt-4">{RESTAURANT_INFO.dressCode}</p>
              </div>
            </div>

            {/* Stylized dark Maitama architectural location map card */}
            <div className="lg:col-span-6 flex flex-col bg-smoked border hairline overflow-hidden">
              <div className="relative flex-1 min-h-[340px] bg-[#100F0D] overflow-hidden p-8 flex flex-col justify-between">
                {/* Architectural grid streets (SVG, purely geometric local landmark diagram) */}
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full opacity-35"
                  viewBox="0 0 600 420"
                  fill="none"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <path d="M-20 90 L620 140" stroke="#C89B5B" strokeWidth="1" strokeOpacity="0.25" />
                  <path d="M-20 210 L620 195" stroke="#F2ECE1" strokeWidth="2.5" strokeOpacity="0.22" />
                  <path d="M-20 315 L620 290" stroke="#F2ECE1" strokeWidth="1" strokeOpacity="0.14" />
                  <path d="M120 -20 L165 440" stroke="#F2ECE1" strokeWidth="1" strokeOpacity="0.16" />
                  <path d="M310 -20 L295 440" stroke="#F2ECE1" strokeWidth="2" strokeOpacity="0.2" />
                  <path d="M475 -20 L495 440" stroke="#F2ECE1" strokeWidth="1" strokeOpacity="0.14" />
                  <circle cx="302" cy="202" r="24" stroke="#C89B5B" strokeWidth="1.5" strokeOpacity="0.45" />
                  <circle cx="302" cy="202" r="64" stroke="#C89B5B" strokeWidth="1" strokeDasharray="4 6" strokeOpacity="0.3" />
                  <circle cx="302" cy="202" r="118" stroke="#F2ECE1" strokeWidth="0.75" strokeOpacity="0.08" />
                </svg>

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="bg-obsidian/90 border hairline px-4 py-2.5">
                    <p className="text-[11px] tracking-[0.06em] text-bronze">Maitama District</p>
                    <p className="text-sm text-ivory mt-0.5">Abuja · WAT (UTC+1)</p>
                  </div>
                </div>

                {/* Centered Shogan Marker */}
                <div className="relative z-10 self-center flex flex-col items-center my-6">
                  <div className="w-11 h-11 bg-bronze text-obsidian flex items-center justify-center shadow-lg">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="mt-2.5 bg-obsidian/95 border hairline-strong px-4 py-1.5 text-center">
                    <p className="font-display text-lg text-ivory leading-none">Shogan</p>
                    <p className="text-[11px] text-stone mt-1">55 Lake Chad Crescent</p>
                  </div>
                </div>

                <div className="relative z-10 space-y-2 bg-obsidian/90 border hairline p-4">
                  {RESTAURANT_INFO.landmarks.map((note) => (
                    <p key={note} className="text-xs text-stone">
                      {note}
                    </p>
                  ))}
                </div>
              </div>

              <div className="p-5 bg-charcoal border-t hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-stone">
                  Private dining &amp; inquiries:{' '}
                  <a href={RESTAURANT_INFO.phoneHref} className="text-ivory hover:text-bronze">
                    {RESTAURANT_INFO.phone}
                  </a>
                </p>
                <a
                  href={RESTAURANT_INFO.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-bronze text-obsidian text-xs font-semibold hover:bg-bronze-hover transition-colors whitespace-nowrap shrink-0"
                >
                  Open in Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-smoked py-10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display text-2xl tracking-[0.06em] text-ivory">Shogan</p>
            <p className="text-xs text-stone">
              © {new Date().getFullYear()} Shogan Restaurant · 55 Lake Chad Crescent, Maitama, Abuja
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-stone">
            <a href="#menu" className="hover:text-ivory transition-colors">Menu</a>
            <a href="#reservations" className="hover:text-ivory transition-colors">Reservations</a>
            <a href="#reviews" className="hover:text-ivory transition-colors">Reviews</a>
            <button
              type="button"
              onClick={onOpenPortal}
              className="text-bronze hover:text-bronze-hover underline underline-offset-4 cursor-pointer"
            >
              My Bookings &amp; Orders
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
