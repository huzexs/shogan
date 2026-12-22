import { MessageCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RESTAURANT_INFO, SEATING_ZONES } from '../data/shogunData';
import { OrderRecord, ReservationRecord } from '../types';
import {
  buildOrderWhatsAppMessage,
  buildReservationWhatsAppMessage,
  buildWhatsAppUrl,
  formatCurrency,
} from '../utils/restaurantLogic';

interface GuestPortalModalProps {
  open: boolean;
  reservations: ReservationRecord[];
  orders: OrderRecord[];
  onClose: () => void;
  onUpdateReservationStatus: (record: ReservationRecord, status: ReservationRecord['status']) => Promise<void>;
  onUpdateOrderStatus: (order: OrderRecord, status: OrderRecord['status']) => Promise<void>;
}

export function GuestPortalModal({
  open,
  reservations,
  orders,
  onClose,
  onUpdateReservationStatus,
  onUpdateOrderStatus,
}: GuestPortalModalProps) {
  const [tab, setTab] = useState<'reservations' | 'orders'>('reservations');

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My bookings and orders"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-smoked border hairline max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b hairline flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-ivory">
              My Bookings &amp; Orders
            </h2>
            <p className="text-xs text-stone mt-0.5">
              View and manage your table reservations and online orders.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bookings modal"
            className="w-9 h-9 flex items-center justify-center border hairline text-ivory hover:border-bronze hover:text-bronze transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b hairline flex items-center gap-6">
          {[
            { id: 'reservations' as const, label: `Reservations (${reservations.length})` },
            { id: 'orders' as const, label: `Orders (${orders.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`py-3.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'text-ivory border-bronze'
                  : 'text-stone border-transparent hover:text-ivory'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {tab === 'reservations' &&
            (reservations.length === 0 ? (
              <p className="text-sm text-stone text-center py-10">No reservations found yet.</p>
            ) : (
              reservations.map((res) => (
                <div
                  key={res.id}
                  className="p-4 bg-obsidian border hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm text-ivory font-medium tabular-nums">
                      {res.guestName} · {res.date} at {res.timeSlot} ({res.partySize} guests)
                    </p>
                    <p className="text-xs text-stone">
                      {res.confirmationCode}
                      <span className="mx-1.5">·</span>
                      {SEATING_ZONES.find((z) => z.id === res.seatingZone)?.name ?? 'Main Dining'}
                      <span className="mx-1.5">·</span>
                      <span className="capitalize text-ivory/85">{res.status}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {res.status === 'confirmed' && (
                      <>
                        <a
                          href={buildWhatsAppUrl(
                            RESTAURANT_INFO.whatsappDigits,
                            buildReservationWhatsAppMessage({
                              confirmationCode: res.confirmationCode,
                              guestName: res.guestName,
                              guestPhone: res.guestPhone,
                              guestEmail: res.guestEmail,
                              date: res.date,
                              timeSlot: res.timeSlot,
                              partySize: res.partySize,
                              zoneName:
                                SEATING_ZONES.find((z) => z.id === res.seatingZone)?.name ??
                                'Main Dining Room',
                              occasion: res.occasion,
                              dietaryNotes: res.dietaryNotes,
                            })
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-bronze hover:underline"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => onUpdateReservationStatus(res, 'cancelled')}
                          className="text-xs text-stone hover:text-vermilion cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            ))}

          {tab === 'orders' &&
            (orders.length === 0 ? (
              <p className="text-sm text-stone text-center py-10">No orders placed yet.</p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 bg-obsidian border hairline space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ivory">
                      {ord.orderCode} · {ord.customerName} ({ord.orderType})
                    </p>
                    <p className="text-sm text-bronze tabular-nums">
                      {formatCurrency(ord.total)}
                    </p>
                  </div>
                  <p className="text-xs text-stone">{ord.itemsSummary}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t hairline text-xs">
                    <span className="capitalize text-ivory/85">Status: {ord.status}</span>
                    <div className="flex items-center gap-4">
                      {ord.status === 'received' && (
                        <>
                          <a
                            href={buildWhatsAppUrl(
                              RESTAURANT_INFO.whatsappDigits,
                              buildOrderWhatsAppMessage({
                                orderCode: ord.orderCode,
                                orderType: ord.orderType,
                                customerName: ord.customerName,
                                customerPhone: ord.customerPhone,
                                deliveryAddress: ord.deliveryAddress,
                                scheduledTime: ord.scheduledTime,
                                notes: ord.notes,
                                itemsSummary: ord.itemsSummary,
                                subtotal: ord.subtotal,
                                serviceFee: ord.serviceFee,
                                total: ord.total,
                              })
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-bronze hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(ord, 'cancelled')}
                            className="text-stone hover:text-vermilion cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ))}
        </div>
      </div>
    </div>
  );
}
