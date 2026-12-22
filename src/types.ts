export type MenuCategory =
  | 'All'
  | 'Sushi & Sashimi'
  | 'Hot Plates'
  | 'Robatayaki & Grill'
  | 'Soups & Salads'
  | 'Cocktails & Sake';

export type DietaryTag = 'Signature' | 'Vegetarian' | 'Spicy' | 'Shellfish-Free';

export interface MenuItem {
  id: string;
  name: string;
  japaneseName?: string;
  category: Exclude<MenuCategory, 'All'>;
  description: string;
  price: number; // in NGN
  image?: string;
  dietary: DietaryTag[];
  allergens: string[];
  spiceLevel: 0 | 1 | 2 | 3;
  servingNote: string;
  pairing?: string;
}

export type SeatingZone = 'main' | 'omakase' | 'lounge' | 'terrace';

export interface SeatingZoneInfo {
  id: SeatingZone;
  name: string;
  capacityLabel: string;
  description: string;
  leadTimeNote: string;
  dressCode: string;
  defaultWaitBase: number;
}

export interface ReservationRecord {
  id: string;
  userId?: string;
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
  status: 'confirmed' | 'seated' | 'completed' | 'cancelled';
  createdAtMs: number;
  source: 'cloud' | 'local';
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  specialInstructions: string;
}

export type OrderType = 'pickup' | 'dine-in' | 'delivery';

export interface OrderRecord {
  id: string;
  userId?: string;
  orderCode: string;
  orderType: OrderType;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  scheduledTime: string;
  notes: string;
  itemsSummary: string;
  itemCount: number;
  subtotal: number;
  serviceFee: number;
  total: number;
  status: 'received' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  createdAtMs: number;
  source: 'cloud' | 'local';
}

export interface QueueEntry {
  id: string;
  userId?: string;
  ticketCode: string;
  displayName: string;
  partySize: number;
  seatingZone: SeatingZone;
  estimatedWaitMinutes: number;
  status: 'waiting' | 'notified' | 'seated' | 'cancelled';
  createdAtMs: number;
  source: 'seed' | 'cloud' | 'local';
}

export type ReviewVisitType =
  | 'Dinner'
  | 'Lunch'
  | 'Drinks & Lounge'
  | 'Takeaway'
  | 'Private Event';

export interface ReviewRecord {
  id: string;
  userId?: string;
  authorName: string;
  rating: number;
  dishTried: string;
  visitType: ReviewVisitType;
  comment: string;
  createdAtMs: number;
  dateLabel: string;
  source: 'seed' | 'cloud' | 'local';
}

export interface HourScheduleRow {
  dayRange: string;
  dayIndices: number[]; // 0 = Sunday
  lunch: string;
  dinner: string;
  note: string;
}
