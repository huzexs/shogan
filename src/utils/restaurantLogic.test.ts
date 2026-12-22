import test from 'node:test';
import assert from 'node:assert/strict';
import {
  anonymizeGuestName,
  buildOrderWhatsAppMessage,
  buildQueueWhatsAppMessage,
  buildReservationIcs,
  buildReservationWhatsAppMessage,
  buildWhatsAppUrl,
  calculateOrderTotals,
  estimateQueueWaitMinutes,
  filterMenuItems,
  generateQueueTicketCode,
  getAvailableTimeSlots,
  getOpenStatusLabel,
  isValidEmail,
  isValidPhone,
} from './restaurantLogic';
import { MENU_ITEMS, SEED_QUEUE_ENTRIES } from '../data/shogunData';

test('filterMenuItems filters by category, dietary tag, and search query', () => {
  const sushi = filterMenuItems(MENU_ITEMS, {
    category: 'Sushi & Sashimi',
    query: '',
    dietary: [],
  });
  assert.ok(sushi.length >= 4);
  assert.ok(sushi.every((item) => item.category === 'Sushi & Sashimi'));

  const spicy = filterMenuItems(MENU_ITEMS, {
    category: 'All',
    query: 'dynamite',
    dietary: ['Spicy'],
  });
  assert.equal(spicy.length, 2);
  assert.ok(spicy.some((item) => item.id === 'dynamite-roll'));
});

test('calculateOrderTotals computes NGN subtotal, 5% hospitality fee, and delivery surcharge', () => {
  const duck = MENU_ITEMS.find((i) => i.id === 'duck-spring-rolls')!; // 17,400
  const dynamite = MENU_ITEMS.find((i) => i.id === 'dynamite-roll')!; // 24,100

  const pickup = calculateOrderTotals(
    [
      { menuItem: duck, quantity: 2, specialInstructions: '' },
      { menuItem: dynamite, quantity: 1, specialInstructions: '' },
    ],
    'pickup'
  );
  assert.equal(pickup.itemCount, 3);
  assert.equal(pickup.subtotal, 58900);
  assert.equal(pickup.serviceFee, 2945);
  assert.equal(pickup.total, 61845);

  const delivery = calculateOrderTotals(
    [{ menuItem: duck, quantity: 1, specialInstructions: '' }],
    'delivery'
  );
  assert.equal(delivery.subtotal, 17400);
  assert.equal(delivery.serviceFee, 4370); // 870 + 3500
  assert.equal(delivery.total, 21770);

  const empty = calculateOrderTotals([], 'pickup');
  assert.equal(empty.total, 0);
});

test('getAvailableTimeSlots matches continuous Abuja weekday and extended weekend hours', () => {
  // Wednesday 2026-12-23
  const weekday = getAvailableTimeSlots('2026-12-23');
  assert.ok(weekday.includes('11:00'));
  assert.ok(weekday.includes('16:00'));
  assert.ok(weekday.includes('22:00'));
  assert.ok(!weekday.includes('23:00'));

  // Saturday 2026-12-26
  const saturday = getAvailableTimeSlots('2026-12-26');
  assert.ok(saturday.includes('11:00'));
  assert.ok(saturday.includes('23:00'));
});

test('getOpenStatusLabel reflects Abuja WAT (UTC+1) daily hours', () => {
  // Tuesday 09:30 UTC -> 10:30 WAT (before 11:00 AM open)
  const beforeOpen = getOpenStatusLabel(new Date('2026-12-22T09:30:00Z'));
  assert.equal(beforeOpen.isOpen, false);

  // Tuesday 15:00 UTC -> 16:00 WAT (open all day)
  const afternoon = getOpenStatusLabel(new Date('2026-12-22T15:00:00Z'));
  assert.equal(afternoon.isOpen, true);
  assert.equal(afternoon.detail, 'Until 11:00 PM WAT');

  // Friday 22:30 UTC -> 23:30 WAT (open until midnight)
  const friLate = getOpenStatusLabel(new Date('2026-12-25T22:30:00Z'));
  assert.equal(friLate.isOpen, true);
  assert.equal(friLate.detail, 'Until 12:00 AM WAT');
});

test('queue wait estimation, anonymization, and ticket increment work accurately', () => {
  assert.equal(anonymizeGuestName('Chinedu Okafor'), 'Chinedu O.');
  assert.equal(anonymizeGuestName('Zainab'), 'Zainab');

  const nextTicket = generateQueueTicketCode(SEED_QUEUE_ENTRIES);
  assert.equal(nextTicket, 'Q-104');

  const smallWait = estimateQueueWaitMinutes(SEED_QUEUE_ENTRIES, 2, 'lounge');
  const bigWait = estimateQueueWaitMinutes(SEED_QUEUE_ENTRIES, 6, 'terrace');
  assert.ok(bigWait > smallWait);
});

test('validation helpers and ICS generator return Abuja details', () => {
  assert.equal(isValidEmail('guest@example.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidPhone('+234 807 988 8886'), true);
  assert.equal(isValidPhone('123'), false);

  const ics = buildReservationIcs({
    confirmationCode: 'SHG-AB12CD',
    guestName: 'Amina Bello',
    date: '2026-12-25',
    timeSlot: '19:30',
    partySize: 4,
    zoneName: 'Main Dining Room',
  });
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('SHG-AB12CD'));
  assert.ok(ics.includes('55 Lake Chad Crescent, Maitama, Abuja 904101, FCT, Nigeria'));
  assert.ok(ics.includes('+234 807 988 8886'));
});

test('WhatsApp message and URL builders encode Abuja booking, order, and queue details', () => {
  const resMsg = buildReservationWhatsAppMessage({
    confirmationCode: 'SHG-RES123',
    guestName: 'Tunde Adeyemi',
    guestPhone: '+234 803 111 2222',
    guestEmail: 'tunde@example.com',
    date: '2026-12-26',
    timeSlot: '20:00',
    partySize: 4,
    zoneName: 'Outdoor Terrace',
    occasion: 'Birthday',
    dietaryNotes: 'No shellfish',
  });
  assert.ok(resMsg.includes('Shogan Restaurant Abuja'));
  assert.ok(resMsg.includes('SHG-RES123'));
  assert.ok(resMsg.includes('Outdoor Terrace'));
  assert.ok(resMsg.includes('Birthday'));
  assert.ok(resMsg.includes('No shellfish'));

  const resUrl = buildWhatsAppUrl('2348079888886', resMsg);
  assert.ok(resUrl.startsWith('https://wa.me/2348079888886?text='));
  assert.ok(resUrl.includes('SHG-RES123'));

  const ordMsg = buildOrderWhatsAppMessage({
    orderCode: 'ORD-XY9876',
    orderType: 'delivery',
    customerName: 'Amina Bello',
    customerPhone: '+234 802 333 4444',
    deliveryAddress: '12 Adetokunbo Ademola Crescent, Wuse II',
    scheduledTime: 'ASAP (30–40 min)',
    notes: 'Extra ginger',
    itemsSummary: '2x Crispy Duck Spring Rolls',
    subtotal: 34800,
    serviceFee: 5240,
    total: 40040,
  });
  assert.ok(ordMsg.includes('ORD-XY9876'));
  assert.ok(ordMsg.includes('Wuse II'));
  assert.ok(ordMsg.includes('₦40,040'));
  assert.ok(ordMsg.includes('Extra ginger'));

  const qMsg = buildQueueWhatsAppMessage({
    ticketCode: 'Q-105',
    guestName: 'Chinedu O.',
    partySize: 2,
    zoneName: 'Sushi & Omakase Counter',
    estimatedWaitMinutes: 20,
  });
  assert.ok(qMsg.includes('Q-105'));
  assert.ok(qMsg.includes('Sushi & Omakase Counter'));
});

