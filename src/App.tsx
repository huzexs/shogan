import { useCallback, useEffect, useMemo, useState } from 'react';
import { DishDetailModal } from './components/DishDetailModal';
import { GuestPortalModal } from './components/GuestPortalModal';
import { HeroSection } from './components/HeroSection';
import { LocationFooter } from './components/LocationFooter';
import { MenuSection } from './components/MenuSection';
import { Navbar } from './components/Navbar';
import { OrderCartDrawer } from './components/OrderCartDrawer';
import { ReservationsSection } from './components/ReservationsSection';
import { ReviewsSection } from './components/ReviewsSection';
import { RESTAURANT_INFO, SEED_REVIEWS } from './data/shogunData';
import { testFirestoreConnection } from './lib/firebase';
import { subscribePublicReviews } from './lib/firestoreService';
import {
  CartItem,
  MenuItem,
  OrderRecord,
  OrderType,
  ReservationRecord,
  ReviewRecord,
  ReviewVisitType,
  SeatingZone,
} from './types';
import {
  buildItemsSummary,
  calculateOrderTotals,
} from './utils/restaurantLogic';

const STORAGE_KEYS = {
  cart: 'shogun_cart_v1',
  reservations: 'shogun_guest_reservations_v1',
  orders: 'shogun_guest_orders_v1',
  reviews: 'shogun_guest_reviews_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(() => readJson(STORAGE_KEYS.cart, []));
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [lastConfirmedOrder, setLastConfirmedOrder] = useState<OrderRecord | null>(null);

  const [localReservations, setLocalReservations] = useState<ReservationRecord[]>(() =>
    readJson(STORAGE_KEYS.reservations, [])
  );

  const [localOrders, setLocalOrders] = useState<OrderRecord[]>(() =>
    readJson(STORAGE_KEYS.orders, [])
  );

  const [localReviews, setLocalReviews] = useState<ReviewRecord[]>(() =>
    readJson(STORAGE_KEYS.reviews, [])
  );
  const [cloudReviews, setCloudReviews] = useState<ReviewRecord[]>([]);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  // Save guest state to browser storage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reservations, JSON.stringify(localReservations));
    } catch {
      // ignore
    }
  }, [localReservations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(localOrders));
    } catch {
      // ignore
    }
  }, [localOrders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(localReviews));
    } catch {
      // ignore
    }
  }, [localReviews]);

  // Public Firestore live sync (reviews — zero PII, no sign-in required)
  useEffect(() => {
    testFirestoreConnection();
    let unsubReviews: (() => void) | undefined;
    try {
      unsubReviews = subscribePublicReviews(setCloudReviews);
    } catch {
      // keep seed & local state available
    }
    return () => {
      unsubReviews?.();
    };
  }, []);

  // Merged views
  const allReservations = useMemo(() => {
    return [...localReservations].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [localReservations]);

  const allOrders = useMemo(() => {
    return [...localOrders].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [localOrders]);

  const allReviews = useMemo(() => {
    const map = new Map<string, ReviewRecord>();
    [...SEED_REVIEWS, ...localReviews, ...cloudReviews].forEach((rev) => map.set(rev.id, rev));
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [cloudReviews, localReviews]);

  const cartTotals = useMemo(() => calculateOrderTotals(cart, 'pickup'), [cart]);
  const itemQuantities = useMemo(() => {
    const counts: Record<string, number> = {};
    cart.forEach((entry) => {
      counts[entry.menuItem.id] = entry.quantity;
    });
    return counts;
  }, [cart]);

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleAddToCart(item: MenuItem, quantity = 1, specialInstructions = '') {
    setLastConfirmedOrder(null);
    setCart((prev) => {
      const existing = prev.find((entry) => entry.menuItem.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.menuItem.id === item.id
            ? {
                ...entry,
                quantity: Math.min(25, entry.quantity + quantity),
                specialInstructions: specialInstructions || entry.specialInstructions,
              }
            : entry
        );
      }
      return [...prev, { menuItem: item, quantity, specialInstructions }];
    });
    showToast(`Added ${item.name} to order bag`);
  }

  function handleUpdateCartQty(menuItemId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.menuItem.id === menuItemId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }

  function handleRemoveCartItem(menuItemId: string) {
    setCart((prev) => prev.filter((entry) => entry.menuItem.id !== menuItemId));
  }

  async function handlePlaceOrder(payload: {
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
  }): Promise<OrderRecord> {
    const record: OrderRecord = {
      id: `local_ord_${Date.now()}`,
      orderCode: payload.orderCode,
      orderType: payload.orderType,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress,
      scheduledTime: payload.scheduledTime,
      notes: payload.notes,
      itemsSummary: buildItemsSummary(payload.items),
      itemCount: payload.itemCount,
      subtotal: payload.subtotal,
      serviceFee: payload.serviceFee,
      total: payload.total,
      status: 'received',
      createdAtMs: Date.now(),
      source: 'local',
    };
    setLocalOrders((prev) => [record, ...prev]);
    setCart([]);
    setLastConfirmedOrder(record);
    showToast(`Order ${record.orderCode} ready — tap Send on WhatsApp`);
    return record;
  }

  async function handleCreateReservation(payload: {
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
  }): Promise<ReservationRecord> {
    const record: ReservationRecord = {
      id: `local_res_${Date.now()}`,
      ...payload,
      status: 'confirmed',
      createdAtMs: Date.now(),
      source: 'local',
    };
    setLocalReservations((prev) => [record, ...prev]);
    showToast(`Reservation ${record.confirmationCode} ready — tap Send on WhatsApp`);
    return record;
  }

  async function handleUpdateReservationStatus(
    record: ReservationRecord,
    status: ReservationRecord['status']
  ) {
    setLocalReservations((prev) =>
      prev.map((item) => (item.id === record.id ? { ...item, status } : item))
    );
    showToast(`Reservation ${record.confirmationCode} marked ${status}`);
  }

  async function handleUpdateOrderStatus(
    order: OrderRecord,
    status: OrderRecord['status']
  ) {
    setLocalOrders((prev) =>
      prev.map((item) => (item.id === order.id ? { ...item, status } : item))
    );
    showToast(`Order ${order.orderCode} marked ${status}`);
  }

  async function handleSubmitReview(payload: {
    authorName: string;
    rating: number;
    dishTried: string;
    visitType: ReviewVisitType;
    comment: string;
  }): Promise<ReviewRecord> {
    const review: ReviewRecord = {
      id: `local_rev_${Date.now()}`,
      authorName: payload.authorName,
      rating: payload.rating,
      dishTried: payload.dishTried,
      visitType: payload.visitType,
      comment: payload.comment,
      createdAtMs: Date.now(),
      dateLabel: 'Today',
      source: 'local',
    };
    setLocalReviews((prev) => [review, ...prev]);
    showToast('Thank you for sharing your review');
    return review;
  }

  return (
    <div className="min-h-screen bg-obsidian text-ivory flex flex-col">
      <Navbar onReserveClick={() => scrollToSection('reservations')} />

      <main className="flex-1">
        <HeroSection
          reviewAverage={RESTAURANT_INFO.ratingAverage}
          totalReviewCount={
            RESTAURANT_INFO.reviewCountBase + Math.max(0, allReviews.length - SEED_REVIEWS.length)
          }
          onReserveClick={() => scrollToSection('reservations')}
          onOrderClick={() => scrollToSection('menu')}
        />

        <MenuSection
          cartItemCount={cartTotals.itemCount}
          cartSubtotal={cartTotals.subtotal}
          itemQuantities={itemQuantities}
          onOpenCart={() => setCartOpen(true)}
          onQuickAdd={(item) => handleAddToCart(item, 1, '')}
          onSelectDish={setSelectedDish}
        />

        <ReservationsSection
          reservations={allReservations}
          onCreateReservation={handleCreateReservation}
          onCancelReservation={(res) => handleUpdateReservationStatus(res, 'cancelled')}
          onOpenPortal={() => setPortalOpen(true)}
        />

        <ReviewsSection
          reviews={allReviews}
          onSubmitReview={handleSubmitReview}
        />

        <LocationFooter onOpenPortal={() => setPortalOpen(true)} />
      </main>

      <DishDetailModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAdd={handleAddToCart}
      />

      <OrderCartDrawer
        open={cartOpen}
        items={cart}
        lastConfirmedOrder={lastConfirmedOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onResetReceipt={() => setLastConfirmedOrder(null)}
      />

      <GuestPortalModal
        open={portalOpen}
        reservations={allReservations}
        orders={allOrders}
        onClose={() => setPortalOpen(false)}
        onUpdateReservationStatus={handleUpdateReservationStatus}
        onUpdateOrderStatus={handleUpdateOrderStatus}
      />

      {/* Quiet transient toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-charcoal border hairline-strong text-xs text-ivory shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
