# Shogun Restaurant — Security Specification (Phase 0)

## 1. Data Invariants
1. Every reservation (`reservations/{reservationId}`), order (`orders/{orderId}`), queue entry (`queuePublic/{ticketId}` & `queuePrivate/{ticketId}`), and review (`reviews/{reviewId}`) must carry a `userId` matching `request.auth.uid`.
2. PII (`guestEmail`, `guestPhone`, `deliveryAddress`, full `guestName` on waitlist) is never publicly readable. `queuePublic` contains only anonymized display names (e.g., `"Ama O."`) with zero contact details.
3. Order line items (`orders/{orderId}/items/{itemId}`) are Master-Gated by checking parent order ownership via `get()`.
4. `createdAt` and `updatedAt` timestamps must strictly equal `request.time` (no client clock spoofing).
5. Terminal statuses (`completed`, `cancelled`, `seated` for queue) lock records from non-admin mutation.
6. Admin privilege requires verified email (`request.auth.token.email_verified == true`) matching the bootstrapped owner email OR membership in `/admins/{uid}`.
7. Document IDs are validated via `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars) on single-doc operations.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Reservation Create**: Setting `userId` to another user's UID -> DENIED.
2. **Shadow Field Injection on Order Create**: Adding `isPaid: true` or `discountPercent: 100` -> DENIED via `keys().hasOnly(...)`.
3. **Unverified Admin Email Spoofing**: Authenticated with `abubakarkhuzaifa001@gmail.com` where `email_verified: false` -> DENIED.
4. **PII Blanket Read on Reservations**: Non-owner calling `get` or unfiltered `list` on `/reservations` -> DENIED.
5. **PII Leak on Queue Private**: Non-owner calling `get` on `/queuePrivate/{ticketId}` -> DENIED.
6. **Negative Order Total**: Submitting `total: -50` or `itemCount: 0` -> DENIED.
7. **Timestamp Forgery**: Passing `createdAt` in the past instead of `request.time` -> DENIED.
8. **State Shortcutting on Reservation Update**: Guest jumping status from `confirmed` directly to `seated` or `completed` -> DENIED.
9. **Terminal State Resurrection**: Guest changing a `cancelled` reservation back to `confirmed` -> DENIED.
10. **ID Poisoning**: Document ID of 500 chars or containing invalid symbols -> DENIED via `isValidId`.
11. **Value Poisoning on Review**: Updating `rating: 99` or injecting a 5KB `comment` -> DENIED.
12. **Orphaned Queue Private Write**: Creating `queuePrivate/{ticketId}` without atomically creating matching `queuePublic/{ticketId}` (`existsAfter`) -> DENIED.
