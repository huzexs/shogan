import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { HERO_IMAGE, RESTAURANT_INFO } from '../data/shogunData';
import { getOpenStatusLabel } from '../utils/restaurantLogic';

interface HeroSectionProps {
  reviewAverage: number;
  totalReviewCount: number;
  onReserveClick: () => void;
  onOrderClick: () => void;
}

export function HeroSection({
  reviewAverage,
  totalReviewCount,
  onReserveClick,
  onOrderClick,
}: HeroSectionProps) {
  const [heroError, setHeroError] = useState(false);
  const openStatus = getOpenStatusLabel();

  return (
    <section id="top" className="relative bg-obsidian border-b hairline">
      {/* Main hero visual canvas */}
      <div className="relative min-h-[600px] lg:min-h-[680px] flex items-end overflow-hidden">
        {!heroError ? (
          <img
            src={HERO_IMAGE}
            alt="Shogan Restaurant dark smoked-oak dining room and glowing sushi counter in Maitama, Abuja"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1B1712] via-[#0F0E0C] to-[#080807]" />
        )}

        {/* Measured directional scrim ensuring >4.5:1 contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/65 to-obsidian/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/85 via-obsidian/45 to-transparent" />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-10 pt-28 pb-16 md:pb-20">
          <div className="max-w-2xl">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] tracking-[0.06em] text-bronze mb-5 font-medium">
              <span>Maitama, Abuja</span>
              <span className="text-stone/60" aria-hidden="true">·</span>
              <span>Japanese &amp; Asian-Fusion Dining</span>
            </p>

            <h1 className="font-display text-[clamp(2.75rem,5.4vw,4.5rem)] leading-[1.04] font-normal text-ivory text-balance mb-6">
              Refined fire, cold steel, and unhurried evenings.
            </h1>

            <p className="text-[15px] md:text-[16px] leading-[1.65] text-ivory/82 max-w-xl mb-9">
              Situated at 55 Lake Chad Crescent in Maitama, Shogan pairs an intimate sushi
              counter and sizzling Asian-fusion kitchen with signature cocktails, online
              ordering, and table reservations.
            </p>

            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onReserveClick}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-bronze text-obsidian text-sm font-semibold tracking-[0.01em] hover:bg-bronze-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bronze"
              >
                Reserve a Table
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOrderClick}
                className="text-sm font-medium text-ivory border-b border-ivory/40 hover:border-bronze hover:text-bronze pb-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Order Pickup &amp; Delivery
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clean full-width 3-column hospitality strip below the hero */}
      <div className="bg-smoked border-t hairline">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-6 grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-5">
          <div className="space-y-1">
            <p className="text-[12px] text-stone tracking-[0.03em]">Guest Rating</p>
            <p className="text-xl font-display text-ivory tabular-nums">
              {reviewAverage.toFixed(1)} / 5
              <span className="font-sans text-[12px] text-stone ml-2">
                · {totalReviewCount.toLocaleString()} reviews
              </span>
            </p>
          </div>

          <div className="space-y-1 sm:border-l sm:hairline sm:pl-8">
            <p className="text-[12px] text-stone tracking-[0.03em]">Service Hours</p>
            <p className="text-[15px] font-medium text-ivory">{openStatus.label}</p>
            <p className="text-[12px] text-stone">{openStatus.detail}</p>
          </div>

          <div className="space-y-1 sm:border-l sm:hairline sm:pl-8">
            <p className="text-[12px] text-stone tracking-[0.03em]">Concierge Line</p>
            <a
              href={RESTAURANT_INFO.phoneHref}
              className="block text-[15px] font-medium text-ivory hover:text-bronze transition-colors tabular-nums"
            >
              {RESTAURANT_INFO.phone}
            </a>
            <p className="text-[12px] text-stone">{RESTAURANT_INFO.addressLine}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
