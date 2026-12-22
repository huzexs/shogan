import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  CartItem,
  OrderRecord,
  OrderType,
  QueueEntry,
  ReservationRecord,
  ReviewRecord,
  ReviewVisitType,
  SeatingZone,
} from '../types';
import { anonymizeGuestName, buildItemsSummary } from '../utils/restaurantLogic';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  return Date.now();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function formatRelativeDate(ms: number): string {
  const diffDays = Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} wk ago`;
  return `${Math.floor(diffDays / 30)} mo ago`;
}

export async function createCloudReservation(input: {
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
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required for cloud reservation.');
  const id = makeDocId('res');
  const path = `reservations/${id}`;
  const payload = {
    userId: uid,
    confirmationCode: input.confirmationCode,
    guestName: input.guestName.trim().slice(0, 80),
    guestEmail: input.guestEmail.trim().slice(0, 120),
    guestPhone: input.guestPhone.trim().slice(0, 30),
    date: input.date,
    timeSlot: input.timeSlot,
    partySize: Math.max(1, Math.min(12, Math.round(input.partySize))),
    seatingZone: input.seatingZone,
    occasion: input.occasion.trim().slice(0, 40),
    dietaryNotes: input.dietaryNotes.trim().slice(0, 300),
    status: 'confirmed' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reservations', id), payload);
    return {
      id,
      userId: uid,
      ...input,
      status: 'confirmed',
      createdAtMs: Date.now(),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudReservationStatus(
  id: string,
  status: ReservationRecord['status']
): Promise<void> {
  const path = `reservations/${id}`;
  try {
    await updateDoc(doc(db, 'reservations', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeReservations(
  uid: string,
  isAdminUser: boolean,
  onData: (rows: ReservationRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'reservations';
  const q = isAdminUser
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: ReservationRecord[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          userId: String(d.userId ?? ''),
          confirmationCode: String(d.confirmationCode ?? ''),
          guestName: String(d.guestName ?? ''),
          guestEmail: String(d.guestEmail ?? ''),
          guestPhone: String(d.guestPhone ?? ''),
          date: String(d.date ?? ''),
          timeSlot: String(d.timeSlot ?? ''),
          partySize: Number(d.partySize ?? 2),
          seatingZone: (d.seatingZone as SeatingZone) ?? 'main',
          occasion: String(d.occasion ?? ''),
          dietaryNotes: String(d.dietaryNotes ?? ''),
          status: (d.status as ReservationRecord['status']) ?? 'confirmed',
          createdAtMs: toMillis(d.createdAt),
          source: 'cloud',
        };
      });
      rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createCloudOrder(input: {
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
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required for cloud order.');
  const id = makeDocId('ord');
  const path = `orders/${id}`;
  const itemsSummary = buildItemsSummary(input.items);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', id), {
      userId: uid,
      orderCode: input.orderCode,
      orderType: input.orderType,
      customerName: input.customerName.trim().slice(0, 80),
      customerPhone: input.customerPhone.trim().slice(0, 30),
      deliveryAddress: input.deliveryAddress.trim().slice(0, 200),
      scheduledTime: input.scheduledTime.trim().slice(0, 30),
      notes: input.notes.trim().slice(0, 300),
      itemsSummary,
      itemCount: Math.max(1, Math.min(50, Math.round(input.itemCount))),
      subtotal: input.subtotal,
      serviceFee: input.serviceFee,
      total: input.total,
      status: 'received',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    input.items.forEach((entry, idx) => {
      const itemId = `item_${idx + 1}_${entry.menuItem.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      batch.set(doc(db, 'orders', id, 'items', itemId), {
        orderId: id,
        menuItemId: entry.menuItem.id,
        name: entry.menuItem.name.slice(0, 100),
        unitPrice: entry.menuItem.price,
        quantity: Math.max(1, Math.min(25, Math.round(entry.quantity))),
        specialInstructions: entry.specialInstructions.trim().slice(0, 200),
      });
    });

    await batch.commit();
    return {
      id,
      userId: uid,
      orderCode: input.orderCode,
      orderType: input.orderType,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      deliveryAddress: input.deliveryAddress,
      scheduledTime: input.scheduledTime,
      notes: input.notes,
      itemsSummary,
      itemCount: input.itemCount,
      subtotal: input.subtotal,
      serviceFee: input.serviceFee,
      total: input.total,
      status: 'received',
      createdAtMs: Date.now(),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudOrderStatus(
  id: string,
  status: OrderRecord['status']
): Promise<void> {
  const path = `orders/${id}`;
  try {
    await updateDoc(doc(db, 'orders', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeOrders(
  uid: string,
  isAdminUser: boolean,
  onData: (rows: OrderRecord[]) => void
): Unsubscribe {
  const path = 'orders';
  const q = isAdminUser
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: OrderRecord[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          userId: String(d.userId ?? ''),
          orderCode: String(d.orderCode ?? ''),
          orderType: (d.orderType as OrderType) ?? 'pickup',
          customerName: String(d.customerName ?? ''),
          customerPhone: String(d.customerPhone ?? ''),
          deliveryAddress: String(d.deliveryAddress ?? ''),
          scheduledTime: String(d.scheduledTime ?? ''),
          notes: String(d.notes ?? ''),
          itemsSummary: String(d.itemsSummary ?? ''),
          itemCount: Number(d.itemCount ?? 1),
          subtotal: Number(d.subtotal ?? 0),
          serviceFee: Number(d.serviceFee ?? 0),
          total: Number(d.total ?? 0),
          status: (d.status as OrderRecord['status']) ?? 'received',
          createdAtMs: toMillis(d.createdAt),
          source: 'cloud',
        };
      });
      rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createCloudQueueTicket(input: {
  ticketCode: string;
  guestName: string;
  guestPhone: string;
  notes: string;
  partySize: number;
  seatingZone: SeatingZone;
  estimatedWaitMinutes: number;
}): Promise<QueueEntry> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required for cloud queue sync.');
  const id = makeDocId('q');
  const displayName = anonymizeGuestName(input.guestName).slice(0, 32);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'queuePublic', id), {
      userId: uid,
      ticketCode: input.ticketCode,
      displayName,
      partySize: Math.max(1, Math.min(12, Math.round(input.partySize))),
      seatingZone: input.seatingZone,
      estimatedWaitMinutes: Math.max(0, Math.min(240, Math.round(input.estimatedWaitMinutes))),
      status: 'waiting',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'queuePrivate', id), {
      userId: uid,
      guestName: input.guestName.trim().slice(0, 80),
      guestPhone: input.guestPhone.trim().slice(0, 30),
      notes: input.notes.trim().slice(0, 200),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      id,
      userId: uid,
      ticketCode: input.ticketCode,
      displayName,
      partySize: input.partySize,
      seatingZone: input.seatingZone,
      estimatedWaitMinutes: input.estimatedWaitMinutes,
      status: 'waiting',
      createdAtMs: Date.now(),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `queuePublic/${id}`);
  }
}

export async function updateCloudQueueStatus(
  id: string,
  status: QueueEntry['status']
): Promise<void> {
  const path = `queuePublic/${id}`;
  try {
    await updateDoc(doc(db, 'queuePublic', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribePublicQueue(onData: (rows: QueueEntry[]) => void): Unsubscribe {
  const path = 'queuePublic';
  const q = query(
    collection(db, path),
    where('status', 'in', ['waiting', 'notified']),
    limit(40)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: QueueEntry[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          userId: String(d.userId ?? ''),
          ticketCode: String(d.ticketCode ?? ''),
          displayName: String(d.displayName ?? ''),
          partySize: Number(d.partySize ?? 2),
          seatingZone: (d.seatingZone as SeatingZone) ?? 'main',
          estimatedWaitMinutes: Number(d.estimatedWaitMinutes ?? 15),
          status: (d.status as QueueEntry['status']) ?? 'waiting',
          createdAtMs: toMillis(d.createdAt),
          source: 'cloud',
        };
      });
      rows.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createCloudReview(input: {
  authorName: string;
  rating: number;
  dishTried: string;
  visitType: ReviewVisitType;
  comment: string;
}): Promise<ReviewRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in required for cloud review.');
  const id = makeDocId('rev');
  const path = `reviews/${id}`;
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));

  try {
    await setDoc(doc(db, 'reviews', id), {
      userId: uid,
      authorName: input.authorName.trim().slice(0, 60),
      rating,
      dishTried: input.dishTried.trim().slice(0, 80),
      visitType: input.visitType,
      comment: input.comment.trim().slice(0, 600),
      createdAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id,
      userId: uid,
      authorName: input.authorName.trim(),
      rating,
      dishTried: input.dishTried.trim(),
      visitType: input.visitType,
      comment: input.comment.trim(),
      createdAtMs: now,
      dateLabel: 'Today',
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribePublicReviews(onData: (rows: ReviewRecord[]) => void): Unsubscribe {
  const path = 'reviews';
  const q = query(
    collection(db, path),
    where('rating', '>=', 1),
    where('rating', '<=', 5),
    limit(40)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: ReviewRecord[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        const ms = toMillis(d.createdAt);
        return {
          id: snap.id,
          userId: String(d.userId ?? ''),
          authorName: String(d.authorName ?? ''),
          rating: Number(d.rating ?? 5),
          dishTried: String(d.dishTried ?? ''),
          visitType: (d.visitType as ReviewVisitType) ?? 'Dinner',
          comment: String(d.comment ?? ''),
          createdAtMs: ms,
          dateLabel: formatRelativeDate(ms),
          source: 'cloud',
        };
      });
      rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
