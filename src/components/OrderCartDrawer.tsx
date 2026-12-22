import { Check, CheckCircle2, Copy, MessageCircle, Minus, Phone, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RESTAURANT_INFO } from '../data/shogunData';
import { CartItem, OrderRecord, OrderType } from '../types';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  calculateOrderTotals,
  formatCurrency,
  generateCode,
  isValidPhone,
} from '../utils/restaurantLogic';

interface OrderCartDrawerProps {
  open: boolean;
  items: CartItem[];
  lastConfirmedOrder: OrderRecord | null;
  onClose: () => void;
  onUpdateQty: (menuItemId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onPlaceOrder: (payload: {
    orderCode: string;
    orderType: OrderType;
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    scheduledTime: string;
    notes: string;
    items: CartItem[];
    itemCount: number;
    subtotal: number;
    serviceFee: number;
    total: number;
  }) => Promise<OrderRecord>;
  onResetReceipt: () => void;
}

const ORDER_TYPES: { id: OrderType; label: string }[] = [
  { id: 'pickup', label: 'Pickup' },
  { id: 'dine-in', label: 'Dine-In Pre-Order' },
  { id: 'delivery', label: 'Delivery' },
];

export function OrderCartDrawer({
  open,
  items,
  lastConfirmedOrder,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onResetReceipt,
}: OrderCartDrawerProps) {
  const [orderType, setOrderType] = useState<OrderType>('pickup');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [scheduledTime, setScheduledTime] = useState('ASAP (30–40 min)');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedOrder, setCopiedOrder] = useState(false);

  async function copyOrderText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  const totals = calculateOrderTotals(items, orderType);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (items.length === 0) {
      setError('Add at least one dish before placing your order.');
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(customerPhone)) {
      setError('Please provide a valid phone number so our team can confirm.');
      return;
    }
    if (orderType === 'delivery' && deliveryAddress.trim().length < 6) {
      setError('Please enter a delivery address in Abuja.');
      return;
    }

    setSubmitting(true);
    try {
      await onPlaceOrder({
        orderCode: generateCode('ORD'),
        orderType,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : '',
        scheduledTime: scheduledTime.trim(),
        notes: notes.trim(),
        items,
        ...totals,
      });
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order bag and checkout"
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-lg bg-smoked border-l hairline h-full flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b hairline flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-ivory">Your Shogan Order</h2>
            <p className="text-xs text-stone mt-0.5">
              {lastConfirmedOrder
                ? 'Ready to send via WhatsApp'
                : `${totals.itemCount} item${totals.itemCount === 1 ? '' : 's'} selected`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="w-9 h-9 flex items-center justify-center border hairline text-ivory hover:border-bronze hover:text-bronze transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {lastConfirmedOrder ? (() => {
            const waMessage = buildOrderWhatsAppMessage({
              orderCode: lastConfirmedOrder.orderCode,
              orderType: lastConfirmedOrder.orderType,
              customerName: lastConfirmedOrder.customerName,
              customerPhone: lastConfirmedOrder.customerPhone,
              deliveryAddress: lastConfirmedOrder.deliveryAddress,
              scheduledTime: lastConfirmedOrder.scheduledTime,
              notes: lastConfirmedOrder.notes,
              itemsSummary: lastConfirmedOrder.itemsSummary,
              subtotal: lastConfirmedOrder.subtotal,
              serviceFee: lastConfirmedOrder.serviceFee,
              total: lastConfirmedOrder.total,
            });
            const waUrl = buildWhatsAppUrl(RESTAURANT_INFO.whatsappDigits, waMessage);
            return (
              <div className="space-y-5">
                <div className="border hairline-strong bg-charcoal p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-bronze shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-bronze tracking-[0.04em]">
                        One Final Step — Send to Kitchen
                      </p>
                      <h3 className="font-display text-2xl text-ivory mt-0.5">
                        Order {lastConfirmedOrder.orderCode} ready
                      </h3>
                      <p className="text-xs text-stone mt-1.5 leading-relaxed">
                        Send this order to Shogan on WhatsApp below so our kitchen receives it and
                        confirms your total and ready time.
                      </p>
                    </div>
                  </div>

                  <div className="border-t hairline pt-4 text-sm space-y-2">
                    <p className="text-ivory/90 leading-relaxed">
                      {lastConfirmedOrder.itemsSummary}
                    </p>
                    <div className="flex justify-between text-stone pt-2">
                      <span>Order type</span>
                      <span className="text-ivory">
                        {lastConfirmedOrder.orderType === 'pickup'
                          ? 'Pickup (55 Lake Chad Crescent)'
                          : lastConfirmedOrder.orderType === 'delivery'
                            ? 'Delivery'
                            : 'Dine-In Pre-Order'}
                      </span>
                    </div>
                    <div className="flex justify-between text-stone">
                      <span>Timing</span>
                      <span className="text-ivory">{lastConfirmedOrder.scheduledTime}</span>
                    </div>
                    <div className="flex justify-between text-stone">
                      <span>Total due</span>
                      <span className="text-ivory font-medium tabular-nums">
                        {formatCurrency(lastConfirmedOrder.total)}
                      </span>
                    </div>
                  </div>
                </div>

                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Order on WhatsApp
                </a>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => copyOrderText(waMessage)}
                    className="py-2.5 border hairline text-xs text-ivory hover:border-bronze transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedOrder ? <Check className="w-3.5 h-3.5 text-jade" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedOrder ? 'Copied' : 'Copy Order'}
                  </button>
                  <a
                    href={RESTAURANT_INFO.phoneHref}
                    className="py-2.5 border hairline text-xs text-ivory hover:border-bronze transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-bronze" />
                    Call Kitchen
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onResetReceipt();
                    onClose();
                  }}
                  className="w-full py-2.5 text-xs text-stone hover:text-ivory underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Continue Exploring Menu
                </button>
              </div>
            );
          })() : items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <p className="font-display text-2xl text-ivory">Your bag is currently empty</p>
              <p className="text-sm text-stone max-w-xs mx-auto">
                Add sushi platters, crispy duck spring rolls, robatayaki skewers, or cocktails to
                place a direct kitchen order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover transition-colors cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Line items */}
              <ul className="divide-y divide-[rgba(242,236,225,0.09)] border-b hairline pb-4">
                {items.map((entry) => (
                  <li key={entry.menuItem.id} className="py-4 first:pt-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-ivory text-sm leading-snug">
                          {entry.menuItem.name}
                        </p>
                        <p className="text-xs text-stone mt-0.5 tabular-nums">
                          {formatCurrency(entry.menuItem.price)} each
                        </p>
                        {entry.specialInstructions && (
                          <p className="text-xs text-bronze/90 mt-1 italic">
                            Note: {entry.specialInstructions}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-medium text-ivory tabular-nums shrink-0">
                        {formatCurrency(entry.menuItem.price * entry.quantity)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center border hairline bg-obsidian">
                        <button
                          type="button"
                          aria-label={`Remove one ${entry.menuItem.name}`}
                          onClick={() => onUpdateQty(entry.menuItem.id, -1)}
                          className="w-8 h-8 flex items-center justify-center text-ivory hover:text-bronze cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs text-ivory tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add one more ${entry.menuItem.name}`}
                          onClick={() => onUpdateQty(entry.menuItem.id, 1)}
                          className="w-8 h-8 flex items-center justify-center text-ivory hover:text-bronze cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        aria-label={`Delete ${entry.menuItem.name} from order`}
                        onClick={() => onRemoveItem(entry.menuItem.id)}
                        className="inline-flex items-center gap-1 text-xs text-stone hover:text-vermilion transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Checkout form */}
              <form id="order-checkout-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <span className="block text-xs text-stone mb-2">Fulfillment Method</span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-obsidian border hairline">
                    {ORDER_TYPES.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => setOrderType(type.id)}
                        className={`py-2 px-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          orderType === type.id
                            ? 'bg-bronze text-obsidian'
                            : 'text-stone hover:text-ivory'
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="order-name" className="block text-xs text-stone mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Amina Bello"
                      className="w-full bg-obsidian border hairline px-3 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="order-phone" className="block text-xs text-stone mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full bg-obsidian border hairline px-3 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                      required
                    />
                  </div>
                </div>

                {orderType === 'delivery' && (
                  <div>
                    <label htmlFor="order-address" className="block text-xs text-stone mb-1.5">
                      Delivery Address (Maitama / Wuse II / Asokoro / Garki)
                    </label>
                    <input
                      id="order-address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House number, street, landmark"
                      className="w-full bg-obsidian border hairline px-3 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                      required
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="order-time" className="block text-xs text-stone mb-1.5">
                    Target Time
                  </label>
                  <select
                    id="order-time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full bg-obsidian border hairline px-3 py-2.5 text-sm text-ivory focus:outline-none focus:border-bronze"
                  >
                    <option value="ASAP (30–40 min)">ASAP (30–40 min)</option>
                    <option value="Today · 1:00 PM">Today · 1:00 PM</option>
                    <option value="Today · 2:00 PM">Today · 2:00 PM</option>
                    <option value="Today · 7:30 PM">Today · 7:30 PM</option>
                    <option value="Today · 8:30 PM">Today · 8:30 PM</option>
                    <option value="Today · 9:30 PM">Today · 9:30 PM</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="order-notes" className="block text-xs text-stone mb-1.5">
                    Allergies or Packaging Notes (optional)
                  </label>
                  <input
                    id="order-notes"
                    type="text"
                    maxLength={300}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra chopsticks, low-sodium soy, gate instructions"
                    className="w-full bg-obsidian border hairline px-3 py-2.5 text-sm text-ivory placeholder:text-stone/60 focus:outline-none focus:border-bronze"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-vermilion bg-vermilion/10 border border-vermilion/30 px-3 py-2">
                    {error}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Sticky summary footer */}
        {!lastConfirmedOrder && items.length > 0 && (
          <div className="px-6 py-5 border-t hairline bg-charcoal space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-stone">
                <span>Subtotal</span>
                <span className="tabular-nums text-ivory">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone">
                <span>
                  {orderType === 'delivery'
                    ? 'Packaging (5%) & Concierge Delivery'
                    : 'Packaging & Hospitality (5%)'}
                </span>
                <span className="tabular-nums text-ivory">{formatCurrency(totals.serviceFee)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t hairline text-base font-medium text-ivory">
                <span>Total (Pay on Collection / Delivery)</span>
                <span className="tabular-nums text-bronze">{formatCurrency(totals.total)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="order-checkout-form"
              disabled={submitting}
              className="w-full py-3.5 bg-bronze text-obsidian text-sm font-semibold hover:bg-bronze-hover disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting Order...' : `Place Order · ${formatCurrency(totals.total)}`}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
