import { CartItem, MenuCategory, MenuItem, OrderType, QueueEntry, SeatingZone } from '../types';

export const SERVICE_FEE_RATE = 0.05; // 5% hospitality & packaging fee for orders
export const DELIVERY_FLAT_FEE = 3500; // NGN flat concierge delivery fee within Abuja

export function formatCurrency(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function filterMenuItems(
  items: MenuItem[],
  options: {
    category: MenuCategory;
    query: string;
    dietary: string[];
  }
): MenuItem[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  return items.filter((item) => {
    if (options.category !== 'All' && item.category !== options.category) {
      return false;
    }
    if (
      options.dietary.length > 0 &&
      !options.dietary.every((tag) => item.dietary.includes(tag as MenuItem['dietary'][number]))
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.name,
      item.japaneseName ?? '',
      item.description,
      item.category,
      ...item.dietary,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function calculateOrderTotals(
  items: CartItem[],
  orderType: OrderType
): {
  itemCount: number;
  subtotal: number;
  serviceFee: number;
  total: number;
} {
  const itemCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotal = Number(
    items.reduce((sum, entry) => sum + entry.menuItem.price * entry.quantity, 0).toFixed(2)
  );
  if (itemCount === 0) {
    return { itemCount: 0, subtotal: 0, serviceFee: 0, total: 0 };
  }
  const baseService = Number((subtotal * SERVICE_FEE_RATE).toFixed(2));
  const deliveryAdd = orderType === 'delivery' ? DELIVERY_FLAT_FEE : 0;
  const serviceFee = Number((baseService + deliveryAdd).toFixed(2));
  const total = Number((subtotal + serviceFee).toFixed(2));
  return { itemCount, subtotal, serviceFee, total };
}

export function buildItemsSummary(items: CartItem[]): string {
  const joined = items.map((entry) => `${entry.quantity}× ${entry.menuItem.name}`).join(', ');
  return joined.slice(0, 795);
}

/**
 * Generates valid seating time slots matching Shogan Abuja's daily service hours (WAT):
 * - Sun–Thu: Continuous (11:00–22:00)
 * - Fri–Sat: Continuous (11:00–23:00)
 */
export function getAvailableTimeSlots(dateStr: string): string[] {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? new Date(`${dateStr}T12:00:00Z`)
    : new Date();
  const day = parsed.getUTCDay(); // 0=Sun .. 6=Sat

  const slots: string[] = [];
  const lastHour = day === 5 || day === 6 ? 23 : 22;
  for (let h = 11; h <= lastHour; h++) {
    slots.push(`${String(h).padStart(2, '0')}:00`);
    if (h < lastHour) {
      slots.push(`${String(h).padStart(2, '0')}:30`);
    }
  }
  return slots;
}

export function getOpenStatusLabel(now: Date = new Date()): {
  isOpen: boolean;
  label: string;
  detail: string;
} {
  // Abuja uses West Africa Time (WAT, UTC+1) year-round
  const watMs = now.getTime() + 60 * 60 * 1000;
  const wat = new Date(watMs);
  const day = wat.getUTCDay();
  const minutes = wat.getUTCHours() * 60 + wat.getUTCMinutes();

  const openAt = 11 * 60;
  const closeAt = day === 5 || day === 6 ? 24 * 60 : 23 * 60;
  if (minutes >= openAt && minutes < closeAt) {
    return {
      isOpen: true,
      label: 'Open Now · All-Day Dining',
      detail: day === 5 || day === 6 ? 'Until 12:00 AM WAT' : 'Until 11:00 PM WAT',
    };
  }
  return {
    isOpen: false,
    label: 'Closed for Evening',
    detail: 'Opens daily at 11:00 AM WAT',
  };
}

export function estimateQueueWaitMinutes(
  activeEntries: QueueEntry[],
  partySize: number,
  seatingZone: SeatingZone
): number {
  const waitingInZone = activeEntries.filter(
    (entry) =>
      (entry.status === 'waiting' || entry.status === 'notified') &&
      entry.seatingZone === seatingZone
  ).length;

  const zoneBase =
    seatingZone === 'lounge'
      ? 8
      : seatingZone === 'main'
        ? 12
        : seatingZone === 'omakase'
          ? 18
          : 22;

  const partyFactor = partySize >= 6 ? 12 : partySize >= 4 ? 6 : 0;
  return Math.min(180, zoneBase + waitingInZone * 8 + partyFactor);
}

export function anonymizeGuestName(fullName: string): string {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Guest';
  const parts = cleaned.split(' ');
  const first = parts[0].slice(0, 20);
  if (parts.length < 2) return first;
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() ?? '';
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

export function generateCode(prefix: 'SHG' | 'ORD'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let body = '';
  for (let i = 0; i < 6; i++) {
    body += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${body}`;
}

export function generateQueueTicketCode(existingEntries: QueueEntry[]): string {
  const maxNum = existingEntries.reduce((max, entry) => {
    const match = entry.ticketCode.match(/^Q-(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 100;
    return Math.max(max, num);
  }, 103);
  return `Q-${maxNum + 1}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 6 && digits.length <= 16;
}

export function buildReservationIcs(params: {
  confirmationCode: string;
  guestName: string;
  date: string;
  timeSlot: string;
  partySize: number;
  zoneName: string;
}): string {
  const compactDate = params.date.replace(/-/g, '');
  const compactStart = `${params.timeSlot.replace(':', '')}00`;
  const [hStr, mStr] = params.timeSlot.split(':');
  const endHour = (parseInt(hStr, 10) + 2) % 24;
  const compactEnd = `${String(endHour).padStart(2, '0')}${mStr}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shogan Restaurant Abuja//Reservation//EN',
    'BEGIN:VEVENT',
    `UID:${params.confirmationCode}@shogan-abuja.local`,
    `DTSTART:${compactDate}T${compactStart}`,
    `DTEND:${compactDate}T${compactEnd}`,
    `SUMMARY:Shogan Restaurant — Table for ${params.partySize} (${params.zoneName})`,
    'LOCATION:55 Lake Chad Crescent, Maitama, Abuja 904101, FCT, Nigeria',
    `DESCRIPTION:Confirmation ${params.confirmationCode} for ${params.guestName}. Tel: +234 807 988 8886`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export function buildReservationWhatsAppMessage(params: {
  confirmationCode: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  date: string;
  timeSlot: string;
  partySize: number;
  zoneName: string;
  occasion?: string;
  dietaryNotes?: string;
}): string {
  const lines = [
    'Hello Shogan Restaurant Abuja, I would like to confirm a table reservation:',
    '',
    `Ref: ${params.confirmationCode}`,
    `Name: ${params.guestName}`,
    `Phone: ${params.guestPhone}`,
    `Email: ${params.guestEmail}`,
    `Date: ${params.date}`,
    `Time: ${params.timeSlot}`,
    `Guests: ${params.partySize}`,
    `Seating: ${params.zoneName}`,
  ];
  if (params.occasion && params.occasion !== 'None') {
    lines.push(`Occasion: ${params.occasion}`);
  }
  if (params.dietaryNotes && params.dietaryNotes.trim()) {
    lines.push(`Notes: ${params.dietaryNotes.trim()}`);
  }
  lines.push('', 'Please reply to confirm availability. Thank you!');
  return lines.join('\n');
}

export function buildOrderWhatsAppMessage(params: {
  orderCode: string;
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  scheduledTime: string;
  notes?: string;
  itemsSummary: string;
  subtotal: number;
  serviceFee: number;
  total: number;
}): string {
  const typeLabel =
    params.orderType === 'pickup'
      ? 'Pickup (55 Lake Chad Crescent)'
      : params.orderType === 'delivery'
        ? 'Delivery'
        : 'Dine-In Pre-Order';
  const lines = [
    'Hello Shogan Restaurant Abuja, I would like to place an order:',
    '',
    `Order Ref: ${params.orderCode}`,
    `Type: ${typeLabel}`,
    `Name: ${params.customerName}`,
    `Phone: ${params.customerPhone}`,
  ];
  if (params.orderType === 'delivery' && params.deliveryAddress?.trim()) {
    lines.push(`Address: ${params.deliveryAddress.trim()}`);
  }
  lines.push(
    `Timing: ${params.scheduledTime}`,
    '',
    `Items: ${params.itemsSummary}`,
    `Subtotal: ${formatCurrency(params.subtotal)}`,
    `${params.orderType === 'delivery' ? 'Fee & Delivery' : 'Hospitality Fee'}: ${formatCurrency(params.serviceFee)}`,
    `Total: ${formatCurrency(params.total)}`
  );
  if (params.notes && params.notes.trim()) {
    lines.push(`Notes: ${params.notes.trim()}`);
  }
  lines.push('', 'Please confirm receipt and preparation time. Thank you!');
  return lines.join('\n');
}

export function buildQueueWhatsAppMessage(params: {
  ticketCode: string;
  guestName: string;
  partySize: number;
  zoneName: string;
  estimatedWaitMinutes: number;
}): string {
  return [
    'Hello Shogan Restaurant Abuja, I am joining the walk-in waitlist:',
    '',
    `Ticket: ${params.ticketCode}`,
    `Name: ${params.guestName}`,
    `Party Size: ${params.partySize}`,
    `Preferred Area: ${params.zoneName}`,
    `Est. Wait Shown: ~${params.estimatedWaitMinutes} min`,
    '',
    'Please let me know when a table is ready. Thank you!',
  ].join('\n');
}

