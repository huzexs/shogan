import { Calendar, Check, CheckCircle2, Copy, Download, MessageCircle, Minus, Phone, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { OCCASION_OPTIONS, RESTAURANT_INFO, SEATING_ZONES } from '../data/shogunData';
import { ReservationRecord, SeatingZone } from '../types';
import {
  buildReservationIcs,
  buildReservationWhatsAppMessage,
  buildWhatsAppUrl,
  generateCode,
  getAvailableTimeSlots,
  getTodayIsoDate,
  isValidEmail,
  isValidPhone,
} from '../utils/restaurantLogic';

interface ReservationsSectionProps {
  reservations: ReservationRecord[];
  onCreateReservation: (payload: {
    confirmationCode: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    date: string;
    timeSlot: string;
    partySize: number;
    seatingZone: SeatingZone;
    occasion: string;
    dietaryNotes: string;
  }) => Promise<ReservationRecord>;
  onCancelReservation: (record: ReservationRecord) => Promise<void>;
  onOpenPortal: () => void;
}

export function ReservationsSection({
  reservations,
  onCreateReservation,
  onCancelReservation,
  onOpenPortal,
}: ReservationsSectionProps) {
  const [date, setDate] = useState(getTodayIsoDate());
  const availableSlots = useMemo(() => getAvailableTimeSlots(date), [date]);
  const [timeSlot, setTimeSlot] = useState(() =>
    availableSlots.includes('19:30') ? '19:30' : availableSlots[0] ?? '19:00'
  );
  const [partySize, setPartySize] = useState(2);
  const [seatingZone, setSeatingZone] = useState<SeatingZone>('main');
  const [occasion, setOccasion] = useState('None');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [latestBooking, setLatestBooking] = useState<ReservationRecord | null>(null);
  const [copiedDetails, setCopiedDetails] = useState(false);

  async function copyBookingDetails(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDetails(true);
      setTimeout(() => setCopiedDetails(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  const effectiveSlot = availableSlots.includes(timeSlot)
    ? timeSlot
    : availableSlots[0] ?? '19:00';

  function downloadIcs(record: ReservationRecord) {
    const zoneName =
      SEATING_ZONES.find((z) => z.id === record.seatingZone)?.name ?? 'Main Dining Room';
    const content = buildReservationIcs({
      confirmationCode: record.confirmationCode,
      guestName: record.guestName,
      date: record.date,
      timeSlot: record.timeSlot,
      partySize: record.partySize,
      zoneName,
    });
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shogan-${record.confirmationCode.toLowerCase()}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (guestName.trim().length < 2) {
      setError('Please enter the primary guest name.');
      return;
    }
    if (!isValidEmail(guestEmail)) {
      setError('Please enter a valid email address for your confirmation.');
      return;
    }
    if (!isValidPhone(guestPhone)) {
      setError('Please enter a valid telephone number.');
      return;
    }

    setSubmitting(true);
    try {
      const record = await onCreateReservation({
        confirmationCode: generateCode('SHG'),
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        date,
        timeSlot: effectiveSlot,
        partySize,
        seatingZone,
        occasion: occasion === 'None' ? '' : occasion,
        dietaryNotes: dietaryNotes.trim(),
      });
      setLatestBooking(record);
      setGuestName('');
      setGuestEmail('');
      setGuestPhone('');
      setDietaryNotes('');
      setOccasion('None');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const activeBookings = reservations.filter((r) => r.status === 'confirmed').slice(0, 3);

  return (
    <section id="reservations" className="scroll-mt-16 py-20 md:py-24 bg-smoked border-b hairline">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="max-w-2xl mb-12">
          <p className="text-[12px] tracking-[0.06em] text-bronze mb-3">
            Table Reservations
          </p>
          <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-normal text-ivory text-balance mb-3">
            Reserve Your Evening at Shogan
          </h2>
          <p className="text-[15px] text-stone leading-relaxed">
            Open daily from 11:00 AM – 11:00 PM Sunday through Thursday, and until 12:00 AM
            on Fridays and Saturdays at 55 Lake Chad Crescent, Maitama.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left column: Seating Zones */}
          <div className="lg:col-span-5 space-y-4">
            <h3 className="text-xs tracking-[0.06em] text-stone font-medium mb-3">
              Select Seating Atmosphere
            </h3>
            <div className="space-y-3">
              {SEATING_ZONES.map((zone) => {
                const active = seatingZone === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSeatingZone(zone.id)}
                    className={`w-full text-left p-5 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-charcoal border-bronze'
                        : 'bg-obsidian/60 border-[rgba(242,236,225,0.1)] hover:border-bronze/45'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="font-display text-[22px] text-ivory">{zone.name}</span>
                      <span className="text-xs text-bronze tabular-nums shrink-0">
                        {zone.capacityLabel}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-stone mb-2">
                      {zone.description}
                    </p>
                    <p className="text-[12px] text-stone/80">
                      {zone.leadTimeNote}
                      <span className="mx-1.5 text-stone/40">·</span>
                      {zone.dressCode}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeBookings.length > 0 && (
              <div className="pt-6 mt-6 border-t hairline space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs tracking-[0.05em] text-stone">
                    Your Upcoming Bookings
                  </h4>
                  <button
                    type="button"
                    onClick={onOpenPortal}
                    className="text-xs text-bronze hover:underline cursor-pointer"
                  >
                    Manage all ({reservations.length})
                  </button>
                </div>
                {activeBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="p-4 bg-obsidian border hairline flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-ivory font-medium tabular-nums truncate">
                        {booking.date} at {booking.timeSlot} · {booking.partySize} guests
                      </p>
                      <p className="text-xs text-stone mt-0.5 font-mono">
                        {booking.confirmationCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCancelReservation(booking)}
                      className="text-xs text-stone hover:text-vermilion transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right column: Reservation Form or Confirmation */}
          <div className="lg:col-span-7 bg-obsidian border hairline p-6 md:p-8">
            {latestBooking ? (() => {
              const zoneName =
                SEATING_ZONES.find((z) => z.id === latestBooking.seatingZone)?.name ??
                'Main Dining Room';
              const waMessage = buildReservationWhatsAppMessage({
                confirmationCode: latestBooking.confirmationCode,
                guestName: latestBooking.guestName,
                guestPhone: latestBooking.guestPhone,
                guestEmail: latestBooking.guestEmail,
                date: latestBooking.date,
                timeSlot: latestBooking.timeSlot,
                partySize: latestBooking.partySize,
                zoneName,
                occasion: latestBooking.occasion,
                dietaryNotes: latestBooking.dietaryNotes,
              });
              const waUrl = buildWhatsAppUrl(RESTAURANT_INFO.whatsappDigits, waMessage);
              return (
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-bronze shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-bronze tracking-[0.05em]">
                        One Final Step — Send to Host
                      </p>
                      <h3 className="font-display text-3xl text-ivory mt-1">
                        Reservation request ready, {latestBooking.guestName}
                      </h3>
                      <p className="text-sm text-stone mt-2 leading-relaxed">
                        Reference{' '}
                        <span className="font-mono text-ivory">{latestBooking.confirmationCode}</span>
                        . Send it to Shogan on WhatsApp below so our host receives and confirms your
                        table.
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y hairline text-sm">
                    <div>
                      <dt className="text-xs text-stone mb-1">Date</dt>
                      <dd className="text-ivory tabular-nums">{latestBooking.date}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-stone mb-1">Seating</dt>
                      <dd className="text-ivory tabular-nums">{latestBooking.timeSlot}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-stone mb-1">Party</dt>
                      <dd className="text-ivory tabular-nums">{latestBooking.partySize} Guests</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-stone mb-1">Area</dt>
                      <dd className="text-ivory">{zoneName}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Send on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => copyBookingDetails(waMessage)}
                      className="inline-flex items-center gap-2 px-4 py-3 border hairline text-sm text-ivory hover:border-bronze transition-colors cursor-pointer"
                    >
                      {copiedDetails ? <Check className="w-4 h-4 text-jade" /> : <Copy className="w-4 h-4" />}
                      {copiedDetails ? 'Copied' : 'Copy Details'}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadIcs(latestBooking)}
                      className="inline-flex items-center gap-2 px-4 py-3 border hairline text-sm text-ivory hover:border-bronze transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Calendar (.ics)
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t hairline text-xs text-stone">
                    <a
                      href={RESTAURANT_INFO.phoneHref}
                      className="inline-flex items-center gap-1.5 text-ivory hover:text-bronze transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-bronze" />
                      Prefer to call? {RESTAURANT_INFO.phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => setLatestBooking(null)}
                      className="text-stone hover:text-ivory underline underline-offset-4 cursor-pointer"
                    >
                      Book Another Table
                    </button>
                  </div>
                </div>
              );
            })() : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="res-date" className="block text-xs text-stone mb-2">
                      Preferred Date
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-stone absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="res-date"
                        type="date"
                        min={getTodayIsoDate()}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-smoked border hairline pl-10 pr-3.5 py-2.5 text-sm text-ivory tabular-nums focus:outline-none focus:border-bronze"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs text-stone mb-2">Party Size</span>
                    <div className="flex items-center justify-between bg-smoked border hairline px-2 h-[42px]">
                      <button
                        type="button"
                        aria-label="Decrease party size"
                        onClick={() => setPartySize((n) => Math.max(1, n - 1))}
                        className="w-9 h-8 flex items-center justify-center text-ivory hover:text-bronze cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-medium text-ivory tabular-nums">
                        {partySize} {partySize === 1 ? 'Guest' : 'Guests'}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase party size"
                        onClick={() => setPartySize((n) => Math.min(12, n + 1))}
                        className="w-9 h-8 flex items-center justify-center text-ivory hover:text-bronze cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Time slots */}
                <div>
                  <span className="block text-xs text-stone mb-2.5">
                    Available Seating Times ({availableSlots.length} open)
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {availableSlots.map((slot) => {
                      const active = effectiveSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTimeSlot(slot)}
                          className={`py-2 text-xs font-medium tabular-nums border transition-colors cursor-pointer ${
                            active
                              ? 'bg-bronze text-obsidian border-bronze'
                              : 'bg-smoked text-ivory border-[rgba(242,236,225,0.12)] hover:border-bronze/55'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="res-name" className="block text-xs text-stone mb-1.5">
                      Guest Full Name
                    </label>
                    <input
                      id="res-name"
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g., Tunde Adeyemi"
                      className="w-full bg-smoked border hairline px-3.5 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="res-phone" className="block text-xs text-stone mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="res-phone"
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full bg-smoked border hairline px-3.5 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="res-email" className="block text-xs text-stone mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="res-email"
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full bg-smoked border hairline px-3.5 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="res-occasion" className="block text-xs text-stone mb-1.5">
                      Special Occasion
                    </label>
                    <select
                      id="res-occasion"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full bg-smoked border hairline px-3.5 py-2.5 text-sm text-ivory focus:outline-none focus:border-bronze"
                    >
                      {OCCASION_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="res-notes" className="block text-xs text-stone mb-1.5">
                    Dietary Requirements or Seating Preferences (optional)
                  </label>
                  <textarea
                    id="res-notes"
                    rows={2}
                    maxLength={300}
                    value={dietaryNotes}
                    onChange={(e) => setDietaryNotes(e.target.value)}
                    placeholder="Allergies, quiet booth request, high chair, birthday dessert note"
                    className="w-full bg-smoked border hairline px-3.5 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze resize-none"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-vermilion bg-vermilion/10 border border-vermilion/30 px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t hairline">
                  <p className="text-xs text-stone">
                    Held for 15 minutes past seating time. Complimentary valet included.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-7 py-3 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {submitting ? 'Confirming...' : 'Confirm Reservation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
