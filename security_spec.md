# Security Specification — نسمة الحياة (Nesmat Al Hayat)

## 1. Core Data Invariants
1. **Default-Deny Safety Net**: Every path defaults to deny (`allow read, write: if false`).
2. **Verified Email Requirement**: Standard authenticated operations and RBAC checks require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: Contact details (`emailOrPhone`) live strictly in `/users/{userId}/private/{docId}` readable/writable only by the owner (`request.auth.uid == userId`) or an active `super_admin`.
4. **No Self-Assigned Roles**: Users cannot assign or escalate their own RBAC role. Roles live in `/staff_roles/{uid}` and are writable only by `super_admin` (bootstrapped via verified `s.samah.ees@gmail.com`).
5. **Content Publication Gate**: Unauthenticated visitors and standard users can ONLY read `/content_items/{contentId}` where `resource.data.reviewStatus == 'published'`. Workflow transitions (`draft -> review -> approved -> published -> archived`) are enforced by role (`content_manager`, `reviewer`, `super_admin`).
6. **Support Isolation & Terminal Locking**: Users can read/list only their own `/support_requests/{requestId}` (`resource.data.userId == request.auth.uid`). Messages in `/support_requests/{requestId}/messages/{messageId}` use the parent request Master Gate (`get()`). Closed support requests (`status == 'closed'`) cannot be mutated by regular users.
7. **Immutable Append-Only Audit Logs**: `/audit_logs/{logId}` blocks all `update` and `delete` operations unconditionally.
8. **Temporal Integrity**: `createdAt` and `updatedAt` are server-validated against `request.time`, and `createdAt` is immutable on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Role Escalation**: Non-admin creates `/staff_roles/{ownUid}` with `role: 'super_admin'`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on User Account**: User writes `isAdmin: true` or `role: 'super_admin'` into `/users/{uid}`. Expected: `PERMISSION_DENIED` (`hasOnly` rejects).
3. **Email Spoofing Without Verification**: Unverified token (`email_verified: false`) claims `s.samah.ees@gmail.com`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated user A reads `/users/{userB}/private/info`. Expected: `PERMISSION_DENIED`.
5. **Unpublished Draft Scraping**: Regular user lists or gets `/content_items/{id}` where `reviewStatus == 'draft'`. Expected: `PERMISSION_DENIED`.
6. **Unauthorized Content Publish**: `reviewer` attempts to change `reviewStatus` directly to `'published'` without `content_manager` / `super_admin` role, or non-staff edits content. Expected: `PERMISSION_DENIED`.
7. **Support Request Spoofing**: User A creates `/support_requests/{reqId}` with `userId: userB`. Expected: `PERMISSION_DENIED`.
8. **Blanket Support List Query**: User A lists `/support_requests` without filtering `userId == request.auth.uid`. Expected: `PERMISSION_DENIED`.
9. **Closed Request Tampering**: User updates a `support_request` whose existing `status == 'closed'`. Expected: `PERMISSION_DENIED`.
10. **Audit Log Deletion / Tampering**: Even a `super_admin` sends `updateDoc` or `deleteDoc` to `/audit_logs/{logId}`. Expected: `PERMISSION_DENIED`.
11. **ID Poisoning / Oversized Payload**: Document ID > 128 chars or contains `/../` or `text` > 3000 chars. Expected: `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Payload passes `createdAt: new Date(0)` instead of `serverTimestamp()` (`request.time`). Expected: `PERMISSION_DENIED`.
