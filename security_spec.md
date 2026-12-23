# Security Specification — Catat Duit

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`wallets`, `transactions`, `shortcuts`, `goals`, `bills`, `debts`) is strictly owned by `userId`.
2. `ownerId` in every document must match both `request.auth.uid` and the path `{userId}`.
3. Write operations require `request.auth != null && request.auth.token.email_verified == true`.
4. All IDs (`userId`, `walletId`, `txId`, `shortcutId`, `goalId`, `billId`, `debtId`) must satisfy `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.
5. Server timestamps (`createdAt == request.time` on create, `updatedAt == request.time` on create & update) are strictly enforced, and `createdAt` + `ownerId` are immutable on update.
6. Every string has an explicit `.size()` bound and every write passes `hasAll` + `hasOnly` (on create) and `affectedKeys().hasOnly(...)` (on update) to prevent shadow fields.
7. Numeric fields (`amount`, `monthlyLimit`, `targetAmount`, `currentAmount`, `dueDay`, `initialBalance`) are type-checked and range-bounded.
8. Settled debts (`settled == true`) cannot transition back or be mutated arbitrarily (terminal state locking unless reopened explicitly only via allowed transition or deleted by owner). Actually, let's keep `settled` terminal once true for strict Pillar 4 compliance, or allow owner to toggle if needed? Wait: Pillar 4 Terminal State Locking says: "If an entity has a 'status' or 'outcome' field, implement a rule that prevents ANY subsequent updates once the status reaches a terminal value." So once a `DebtRecord` has `settled == true`, prevent further updates (owner can still delete if needed, or create a new record).

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read**: Anonymous client reads `/users/alice/transactions/tx1`.
2. **Cross-user read**: Authenticated user `bob` reads `/users/alice/transactions/tx1`.
3. **Unverified email write**: Authenticated user `alice` with `email_verified: false` creates `/users/alice/wallets/w1`.
4. **Identity spoofing**: User `bob` creates `/users/bob/transactions/tx1` with `ownerId: "alice"`.
5. **Path mismatch**: User `bob` writes `/users/alice/transactions/tx1` with `ownerId: "bob"`.
6. **Shadow field injection**: User `alice` creates `/users/alice` with `{ ownerId: "alice", ..., isAdmin: true }`.
7. **ID poisoning**: User `alice` creates `/users/alice/transactions/..%2Fadmin` or a 200-char ID.
8. **Type / size poisoning**: User `alice` sets `note` to a 5,000-char string or `amount: -500` on a transaction.
9. **Client-forged timestamp**: User `alice` sets `createdAt` to a past timestamp instead of `request.time`.
10. **Immutable field mutation**: User `alice` updates `createdAt` or `ownerId` on an existing `Transaction`.
11. **Terminal state mutation**: User `alice` attempts to update a `DebtRecord` where `existing().settled == true`.
12. **Blanket list query scraping**: User `bob` lists `/users/alice/transactions`.
