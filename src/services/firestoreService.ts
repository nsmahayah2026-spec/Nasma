import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  AppPublicConfig,
  Assessment,
  AuditLogEntry,
  CampaignEventRecord,
  CampaignEventType,
  Checkin,
  ContentCategory,
  ContentItem,
  InnerSafetySummary,
  LaunchReadinessChecklist,
  LaunchStage,
  Note,
  ReviewStatus,
  StaffRoleRecord,
  StaffRoleType,
  SupportMessage,
  SupportRequest,
  SupportStatus,
  UserData,
  UserPreferences,
} from '../types/nesma';
import {
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  isFirestoreUnavailableError,
  OperationType,
} from '../firebase';
import { getLocalDateKey } from '../utils/moodHelpers';

export function toSafeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').replace(/^_+|_+$/g, '');
  const base = cleaned || `${fallbackPrefix}_${Date.now()}`;
  return base.slice(0, 128);
}

function clampStr(val: string | undefined, maxLen: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.slice(0, maxLen);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.trim()) {
    return val;
  }
  return new Date().toISOString();
}

export async function resolveEffectiveStaffRole(user: User): Promise<StaffRoleType> {
  if (!user.emailVerified) {
    return 'user';
  }
  if (user.email?.toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return 'super_admin';
  }
  const path = `staff_roles/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'staff_roles', user.uid));
    if (snap.exists()) {
      const data = snap.data() as Partial<StaffRoleRecord>;
      if (data.active && data.role) {
        return data.role;
      }
    }
    return 'user';
  } catch (error) {
    // Non-staff users are allowed to read their own doc (returns !exists),
    // so only escalate genuine unexpected errors via handleFirestoreError.
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return 'user';
  }
}

export async function syncUserAccountRecords(
  user: User,
  localData: UserData
): Promise<void> {
  const uid = user.uid;
  const userDocRef = doc(db, 'users', uid);
  const privateDocRef = doc(db, 'users', uid, 'private', 'info');
  const prefsDocRef = doc(db, 'users', uid, 'preferences', 'default');

  const displayName = clampStr(
    user.displayName || localData.user.name || 'مستخدم نسمة الحياة',
    100,
    'مستخدم نسمة الحياة'
  );
  const consentVersion = clampStr(localData.user.consentVersion || 'v1.0', 32, 'v1.0');

  try {
    const existingUser = await getDoc(userDocRef);
    if (!existingUser.exists()) {
      await setDoc(userDocRef, {
        uid,
        name: displayName,
        consentVersion,
        accountStatus: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userDocRef, {
        name: displayName,
        consentVersion,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  try {
    const emailOrPhone = clampStr(
      user.email || localData.user.emailOrPhone || uid,
      160,
      uid
    );
    const existingPrivate = await getDoc(privateDocRef);
    if (!existingPrivate.exists()) {
      await setDoc(privateDocRef, {
        uid,
        emailOrPhone,
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateDocRef, {
        emailOrPhone,
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
  }

  try {
    const existingPrefs = await getDoc(prefsDocRef);
    if (!existingPrefs.exists()) {
      await savePreferencesCloud(uid, localData.preferences);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/preferences/default`);
  }
}

export async function savePreferencesCloud(
  uid: string,
  prefs: UserPreferences
): Promise<void> {
  const path = `users/${uid}/preferences/default`;
  try {
    await setDoc(doc(db, 'users', uid, 'preferences', 'default'), {
      userId: uid,
      onboardingChoices: (prefs.onboardingChoices || []).slice(0, 10).map((s) => clampStr(s, 120)),
      contentPreferences: (prefs.contentPreferences || []).slice(0, 12).map((s) => clampStr(s, 80)),
      dailyReminder: Boolean(prefs.notificationPreferences?.dailyReminder),
      newContent: Boolean(prefs.notificationPreferences?.newContent),
      preferredTime: clampStr(prefs.notificationPreferences?.preferredTime || '20:00', 10, '20:00'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCheckinCloud(uid: string, checkin: Checkin): Promise<void> {
  const safeId = toSafeFirestoreId(checkin.id, 'dc');
  const path = `users/${uid}/checkins/${safeId}`;
  const allowedMoods = ['exhausted', 'not_good', 'fair', 'unsure', 'good', 'calm'];
  const moodValue = allowedMoods.includes(checkin.moodValue) ? checkin.moodValue : 'unsure';
  const payload: Record<string, unknown> = {
    id: safeId,
    userId: uid,
    moodValue,
    date: clampStr(checkin.date, 20, getLocalDateKey()),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (checkin.optionalNote && checkin.optionalNote.trim()) {
    payload.optionalNote = clampStr(checkin.optionalNote, 600);
  }
  if (typeof checkin.sleepHours === 'number' && !Number.isNaN(checkin.sleepHours)) {
    payload.sleepHours = Math.max(0, Math.min(24, Number(checkin.sleepHours)));
  }
  if (Array.isArray(checkin.triggers) && checkin.triggers.length > 0) {
    payload.triggers = checkin.triggers
      .map((t) => clampStr(t, 60))
      .filter(Boolean)
      .slice(0, 6);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'checkins', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCheckinCloud(uid: string, checkinId: string): Promise<void> {
  const safeId = toSafeFirestoreId(checkinId, 'dc');
  const path = `users/${uid}/checkins/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'checkins', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveNoteCloud(uid: string, note: Note): Promise<void> {
  const safeId = toSafeFirestoreId(note.id, 'note');
  const path = `users/${uid}/notes/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    userId: uid,
    text: clampStr(note.text, 3000, 'ملاحظة'),
    date: clampStr(note.date, 20, getLocalDateKey()),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (note.moodTag && note.moodTag.trim()) {
    payload.moodTag = clampStr(note.moodTag, 60);
  }
  try {
    await setDoc(doc(db, 'users', uid, 'notes', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNoteCloud(uid: string, noteId: string): Promise<void> {
  const safeId = toSafeFirestoreId(noteId, 'note');
  const path = `users/${uid}/notes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAssessmentCloud(uid: string, assessment: Assessment): Promise<void> {
  const safeId = toSafeFirestoreId(assessment.id, 'as');
  const path = `users/${uid}/assessments/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    userId: uid,
    assessmentType: clampStr(assessment.assessmentType, 80, 'initial_check'),
    assessmentTitle: clampStr(assessment.assessmentTitle, 180, 'فحص أولي'),
    instrumentVersion: clampStr(assessment.instrumentVersion, 40, 'v1.0'),
    answers: assessment.answers || {},
    score: Math.max(0, Math.min(100, Number(assessment.score) || 0)),
    maxScore: Math.max(1, Math.min(100, Number(assessment.maxScore) || 27)),
    resultTitle: clampStr(assessment.resultTitle, 180, 'نتيجة'),
    resultText: clampStr(assessment.resultText, 1500, 'وصف'),
    recommendation: clampStr(assessment.recommendation, 1000, 'نصيحة'),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof assessment.safetyFlagTriggered === 'boolean') {
    payload.safetyFlagTriggered = assessment.safetyFlagTriggered;
  }
  try {
    await setDoc(doc(db, 'users', uid, 'assessments', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setFavoriteCloud(
  uid: string,
  contentId: string,
  isFavorite: boolean
): Promise<void> {
  const safeId = toSafeFirestoreId(contentId, 'fav');
  const path = `users/${uid}/favorites/${safeId}`;
  try {
    if (isFavorite) {
      await setDoc(doc(db, 'users', uid, 'favorites', safeId), {
        userId: uid,
        contentId: safeId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'users', uid, 'favorites', safeId));
    }
  } catch (error) {
    handleFirestoreError(error, isFavorite ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function saveSafetyPlanCloud(
  uid: string,
  plan: InnerSafetySummary
): Promise<void> {
  const safeId = toSafeFirestoreId(plan.id, 'plan');
  const path = `users/${uid}/safety_plans/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    userId: uid,
    title: clampStr(plan.title, 160, 'خطتي الخاصة'),
    triggers: (plan.triggers || []).slice(0, 10).map((t) => clampStr(t, 160)),
    calmingActions: (plan.calmingActions || []).slice(0, 10).map((a) => clampStr(a, 160)),
    trustedContact: clampStr(plan.trustedContact, 200),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (plan.environmentSafety && plan.environmentSafety.trim()) {
    payload.environmentSafety = clampStr(plan.environmentSafety, 300);
  }
  if (plan.safePlaces && plan.safePlaces.length > 0) {
    payload.safePlaces = plan.safePlaces.slice(0, 10).map((p) => clampStr(p, 160));
  }
  if (plan.reasonsForLiving && plan.reasonsForLiving.length > 0) {
    payload.reasonsForLiving = plan.reasonsForLiving.slice(0, 10).map((r) => clampStr(r, 160));
  }
  try {
    await setDoc(doc(db, 'users', uid, 'safety_plans', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createSupportRequestCloud(
  uid: string,
  req: SupportRequest
): Promise<void> {
  const safeId = toSafeFirestoreId(req.id, 'req');
  const path = `support_requests/${safeId}`;
  try {
    await setDoc(doc(db, 'support_requests', safeId), {
      id: safeId,
      userId: uid,
      userName: clampStr(req.userName, 120, 'مستخدم'),
      userContact: clampStr(req.userContact, 160, uid),
      requestType: clampStr(req.requestType, 120, 'حد يسمعني'),
      selectedNeeds: (req.selectedNeeds || ['حد يسمعني'])
        .slice(0, 6)
        .map((n) => clampStr(n, 80)),
      message: clampStr(req.message, 4000, 'طلب مساعدة'),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupportRequestStatusCloud(
  requestId: string,
  status: SupportStatus,
  assignedToUid?: string,
  assignedToName?: string
): Promise<void> {
  const safeId = toSafeFirestoreId(requestId, 'req');
  const path = `support_requests/${safeId}`;
  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (status === 'closed') {
    patch.closedAt = new Date().toISOString();
  }
  if (assignedToUid) {
    patch.assignedToUid = toSafeFirestoreId(assignedToUid, 'staff');
  }
  if (assignedToName) {
    patch.assignedToName = clampStr(assignedToName, 120);
  }
  try {
    await updateDoc(doc(db, 'support_requests', safeId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendSupportMessageCloud(
  requestId: string,
  senderUid: string,
  senderName: string,
  senderRole: string,
  message: string
): Promise<void> {
  const safeReqId = toSafeFirestoreId(requestId, 'req');
  const safeMsgId = `msg_${Date.now()}`;
  const path = `support_requests/${safeReqId}/messages/${safeMsgId}`;
  try {
    await setDoc(doc(db, 'support_requests', safeReqId, 'messages', safeMsgId), {
      id: safeMsgId,
      requestId: safeReqId,
      senderId: senderUid,
      senderName: clampStr(senderName, 120, 'مستخدم'),
      senderRole: clampStr(senderRole, 60, 'user'),
      message: clampStr(message, 2000, '...'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedLocalDataToCloudIfEmpty(
  uid: string,
  localData: UserData
): Promise<boolean> {
  try {
    const checkinsSnap = await getDocs(
      query(collection(db, 'users', uid, 'checkins'), limit(1))
    );
    if (!checkinsSnap.empty) {
      return false;
    }

    for (const c of localData.checkins.slice(0, 30)) {
      await saveCheckinCloud(uid, c);
    }
    for (const n of localData.notes.slice(0, 30)) {
      await saveNoteCloud(uid, n);
    }
    for (const a of localData.assessments.slice(0, 15)) {
      await saveAssessmentCloud(uid, a);
    }
    for (const favId of localData.favorites.slice(0, 30)) {
      await setFavoriteCloud(uid, favId, true);
    }
    for (const plan of (localData.innerSafetySummaries || []).slice(0, 10)) {
      await saveSafetyPlanCloud(uid, plan);
    }
    await savePreferencesCloud(uid, localData.preferences);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export function subscribeUserCloudData(
  uid: string,
  onPatch: (patch: Partial<UserData>) => void
): () => void {
  const unsubs: (() => void)[] = [];

  const checkinsPath = `users/${uid}/checkins`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'checkins'), orderBy('date', 'desc'), limit(120)),
      (snap) => {
        const items: Checkin[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: String(raw.id || d.id),
            userId: String(raw.userId || uid),
            moodValue: String(raw.moodValue || 'unsure'),
            date: String(raw.date || ''),
            optionalNote: raw.optionalNote ? String(raw.optionalNote) : undefined,
            sleepHours: typeof raw.sleepHours === 'number' ? raw.sleepHours : undefined,
            triggers: Array.isArray(raw.triggers) ? raw.triggers.map(String) : undefined,
            timestamp: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        onPatch({ checkins: items });
      },
      (err) => {
        if (isFirestoreUnavailableError(err)) {
          console.warn('Firestore temporarily unavailable for checkins.');
          return;
        }
        handleFirestoreError(err, OperationType.LIST, checkinsPath);
      }
    )
  );

  const notesPath = `users/${uid}/notes`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), orderBy('createdAt', 'desc'), limit(150)),
      (snap) => {
        const items: Note[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: String(raw.id || d.id),
            userId: String(raw.userId || uid),
            text: String(raw.text || ''),
            date: String(raw.date || ''),
            moodTag: raw.moodTag ? String(raw.moodTag) : undefined,
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        onPatch({ notes: items });
      },
      (err) => {
        if (isFirestoreUnavailableError(err)) {
          console.warn('Firestore temporarily unavailable for notes.');
          return;
        }
        handleFirestoreError(err, OperationType.LIST, notesPath);
      }
    )
  );

  const assessmentsPath = `users/${uid}/assessments`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'assessments'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        const items: Assessment[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: String(raw.id || d.id),
            userId: String(raw.userId || uid),
            assessmentType: String(raw.assessmentType || 'initial_check'),
            assessmentTitle: String(raw.assessmentTitle || ''),
            instrumentVersion: String(raw.instrumentVersion || 'v1.0'),
            answers: (raw.answers as Record<string, number>) || {},
            score: Number(raw.score || 0),
            maxScore: Number(raw.maxScore || 27),
            resultTitle: String(raw.resultTitle || ''),
            resultText: String(raw.resultText || ''),
            recommendation: String(raw.recommendation || ''),
            safetyFlagTriggered: Boolean(raw.safetyFlagTriggered),
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        onPatch({ assessments: items });
      },
      (err) => {
        if (isFirestoreUnavailableError(err)) {
          console.warn('Firestore temporarily unavailable for assessments.');
          return;
        }
        handleFirestoreError(err, OperationType.LIST, assessmentsPath);
      }
    )
  );

  const favPath = `users/${uid}/favorites`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'favorites'), limit(100)),
      (snap) => {
        const favIds = snap.docs.map((d) => String(d.data().contentId || d.id));
        onPatch({ favorites: favIds });
      },
      (err) => {
        if (isFirestoreUnavailableError(err)) {
          console.warn('Firestore temporarily unavailable for favorites.');
          return;
        }
        handleFirestoreError(err, OperationType.LIST, favPath);
      }
    )
  );

  const safetyPath = `users/${uid}/safety_plans`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'safety_plans'), orderBy('updatedAt', 'desc'), limit(20)),
      (snap) => {
        const plans: InnerSafetySummary[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: String(raw.id || d.id),
            title: String(raw.title || ''),
            triggers: Array.isArray(raw.triggers) ? raw.triggers.map(String) : [],
            calmingActions: Array.isArray(raw.calmingActions)
              ? raw.calmingActions.map(String)
              : [],
            trustedContact: String(raw.trustedContact || ''),
            environmentSafety: raw.environmentSafety ? String(raw.environmentSafety) : undefined,
            safePlaces: Array.isArray(raw.safePlaces) ? raw.safePlaces.map(String) : undefined,
            reasonsForLiving: Array.isArray(raw.reasonsForLiving)
              ? raw.reasonsForLiving.map(String)
              : undefined,
            updatedAt: toIsoString(raw.updatedAt),
          };
        });
        onPatch({ innerSafetySummaries: plans });
      },
      (err) => {
        if (isFirestoreUnavailableError(err)) {
          console.warn('Firestore temporarily unavailable for safety plans.');
          return;
        }
        handleFirestoreError(err, OperationType.LIST, safetyPath);
      }
    )
  );

  const reqPath = 'support_requests';
  unsubs.push(
    onSnapshot(
      query(collection(db, 'support_requests'), where('userId', '==', uid), limit(30)),
      async (snap) => {
        const reqs: SupportRequest[] = await Promise.all(
          snap.docs.map(async (d) => {
            const raw = d.data();
            let msgs: SupportMessage[] = [];
            try {
              const msgSnap = await getDocs(
                query(
                  collection(db, 'support_requests', d.id, 'messages'),
                  orderBy('createdAt', 'asc'),
                  limit(100)
                )
              );
              msgs = msgSnap.docs.map((m) => {
                const mr = m.data();
                return {
                  id: String(mr.id || m.id),
                  requestId: String(mr.requestId || d.id),
                  senderId: String(mr.senderId || ''),
                  senderName: String(mr.senderName || ''),
                  senderRole: String(mr.senderRole || 'user'),
                  message: String(mr.message || ''),
                  createdAt: toIsoString(mr.createdAt),
                };
              });
            } catch (err) {
              if (!isFirestoreUnavailableError(err)) {
                handleFirestoreError(
                  err,
                  OperationType.LIST,
                  `support_requests/${d.id}/messages`
                );
              }
            }
            return {
              id: String(raw.id || d.id),
              userId: String(raw.userId || uid),
              userName: String(raw.userName || ''),
              userContact: String(raw.userContact || ''),
              requestType: String(raw.requestType || ''),
              selectedNeeds: Array.isArray(raw.selectedNeeds)
                ? raw.selectedNeeds.map(String)
                : [],
              message: String(raw.message || ''),
              status: String(raw.status || 'new'),
              assignedTo: raw.assignedToName ? String(raw.assignedToName) : undefined,
              assignedToUid: raw.assignedToUid ? String(raw.assignedToUid) : undefined,
              assignedToName: raw.assignedToName ? String(raw.assignedToName) : undefined,
              createdAt: toIsoString(raw.createdAt),
              updatedAt: toIsoString(raw.updatedAt),
              closedAt: raw.closedAt ? String(raw.closedAt) : undefined,
              messages: msgs,
            };
          })
        );
        reqs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        onPatch({ supportRequests: reqs });
      },
      (err) => {
        if (isFirestoreUnavailableError(err)) {
          console.warn('Firestore temporarily unavailable for support requests.');
          return;
        }
        handleFirestoreError(err, OperationType.LIST, reqPath);
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

// ==================== CONTENT WORKFLOW & ADMIN OPERATIONS ====================

function mapContentDoc(id: string, raw: Record<string, unknown>): ContentItem {
  return {
    id: String(raw.id || id),
    title: String(raw.title || ''),
    description: String(raw.description || ''),
    body: Array.isArray(raw.body) ? raw.body.map(String) : [],
    categoryId: String(raw.categoryId || 'know_myself') as ContentItem['categoryId'],
    categoryLabel: String(raw.categoryLabel || ''),
    subtopic: String(raw.subtopic || ''),
    contentType: String(raw.contentType || 'Article') as ContentItem['contentType'],
    duration: String(raw.duration || '5 دقائق'),
    author: String(raw.author || ''),
    reviewer: String(raw.reviewer || ''),
    reviewStatus: String(raw.reviewStatus || 'draft') as ReviewStatus,
    reviewNotes: raw.reviewNotes ? String(raw.reviewNotes) : undefined,
    createdByUid: raw.createdByUid ? String(raw.createdByUid) : undefined,
    reviewedByUid: raw.reviewedByUid ? String(raw.reviewedByUid) : undefined,
    publishedAt: raw.publishedAt ? String(raw.publishedAt) : '',
    youtubeId:
      typeof raw.youtubeId === 'string' && /^[a-zA-Z0-9_-]{6,20}$/.test(raw.youtubeId.trim())
        ? raw.youtubeId.trim()
        : undefined,
    updatedAt: toIsoString(raw.updatedAt),
    exerciseSteps: Array.isArray(raw.exerciseSteps)
      ? raw.exerciseSteps.map(String)
      : undefined,
    recommendedToolNote: raw.recommendedToolNote
      ? String(raw.recommendedToolNote)
      : undefined,
  };
}

export function subscribePublishedContent(
  onItems: (items: ContentItem[]) => void
): () => void {
  const path = 'content_items';
  return onSnapshot(
    query(
      collection(db, 'content_items'),
      where('reviewStatus', '==', 'published'),
      limit(100)
    ),
    (snap) => {
      const items = snap.docs.map((d) => mapContentDoc(d.id, d.data()));
      onItems(items);
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for public content; using baseline catalog.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAllContentForStaff(
  onItems: (items: ContentItem[]) => void
): () => void {
  const path = 'content_items';
  return onSnapshot(
    query(collection(db, 'content_items'), orderBy('updatedAt', 'desc'), limit(100)),
    (snap) => {
      const items = snap.docs.map((d) => mapContentDoc(d.id, d.data()));
      onItems(items);
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for staff content.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createContentItemCloud(
  actorUid: string,
  item: Omit<ContentItem, 'createdByUid' | 'updatedAt'>
): Promise<void> {
  const safeId = toSafeFirestoreId(item.id, 'cnt');
  const path = `content_items/${safeId}`;
  const payload: Record<string, unknown> = {
    id: safeId,
    title: clampStr(item.title, 200, 'عنوان جديد'),
    description: clampStr(item.description, 600, 'وصف توعوي'),
    body: (item.body.length > 0 ? item.body : ['محتوى قيد الإعداد'])
      .slice(0, 25)
      .map((p) => clampStr(p, 1500)),
    categoryId: clampStr(item.categoryId, 80, 'know_myself'),
    categoryLabel: clampStr(item.categoryLabel, 120, 'أفهم نفسي'),
    subtopic: clampStr(item.subtopic, 120, 'عام'),
    contentType: item.contentType || 'Article',
    duration: clampStr(item.duration, 60, '5 دقائق قراءة'),
    author: clampStr(item.author, 120, 'فريق نسمة الحياة'),
    reviewer: clampStr(item.reviewer, 120, 'قيد المراجعة'),
    reviewStatus: item.reviewStatus === 'review' ? 'review' : 'draft',
    createdByUid: actorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (item.youtubeId && /^[a-zA-Z0-9_-]{6,20}$/.test(item.youtubeId.trim())) {
    payload.youtubeId = item.youtubeId.trim();
  }
  if (item.exerciseSteps && item.exerciseSteps.length > 0) {
    payload.exerciseSteps = item.exerciseSteps.slice(0, 15).map((s) => clampStr(s, 300));
  }
  if (item.recommendedToolNote?.trim()) {
    payload.recommendedToolNote = clampStr(item.recommendedToolNote, 400);
  }
  try {
    await setDoc(doc(db, 'content_items', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function transitionContentStatusCloud(
  contentId: string,
  nextStatus: ReviewStatus,
  actorUid: string,
  actorName: string,
  reviewNotes?: string
): Promise<void> {
  const safeId = toSafeFirestoreId(contentId, 'cnt');
  const path = `content_items/${safeId}`;
  const patch: Record<string, unknown> = {
    reviewStatus: nextStatus,
    updatedAt: serverTimestamp(),
  };
  if (nextStatus === 'published') {
    patch.publishedAt = new Date().toISOString().split('T')[0];
  }
  if (nextStatus === 'approved' || (nextStatus === 'draft' && reviewNotes)) {
    patch.reviewedByUid = actorUid;
    patch.reviewer = clampStr(actorName, 120, 'مراجع مختص');
    if (reviewNotes !== undefined) {
      patch.reviewNotes = clampStr(reviewNotes, 1000);
    }
  }
  try {
    await updateDoc(doc(db, 'content_items', safeId), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedBaselineCatalogToFirestore(
  actorUid: string,
  categories: ContentCategory[],
  items: ContentItem[]
): Promise<void> {
  for (const cat of categories) {
    const safeCatId = toSafeFirestoreId(cat.id, 'cat');
    try {
      await setDoc(doc(db, 'content_categories', safeCatId), {
        id: safeCatId,
        name: clampStr(cat.name, 120),
        subtopics: cat.subtopics.slice(0, 20).map((s) => clampStr(s, 120)),
        order: cat.order,
        active: cat.active,
        isOptional: Boolean(cat.isOptional),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `content_categories/${safeCatId}`);
    }
  }

  for (const item of items) {
    const safeId = toSafeFirestoreId(item.id, 'cnt');
    const docRef = doc(db, 'content_items', safeId);
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) continue;
      // Create as draft first, then super_admin can update directly to published per rules
      const payload: Record<string, unknown> = {
        id: safeId,
        title: clampStr(item.title, 200),
        description: clampStr(item.description, 600),
        body: item.body.slice(0, 25).map((p) => clampStr(p, 1500)),
        categoryId: item.categoryId,
        categoryLabel: clampStr(item.categoryLabel, 120),
        subtopic: clampStr(item.subtopic, 120),
        contentType: item.contentType,
        duration: clampStr(item.duration, 60),
        author: clampStr(item.author, 120),
        reviewer: clampStr(item.reviewer, 120),
        reviewStatus: 'draft',
        createdByUid: actorUid,
        publishedAt: item.publishedAt || new Date().toISOString().split('T')[0],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (item.youtubeId && /^[a-zA-Z0-9_-]{6,20}$/.test(item.youtubeId.trim())) {
        payload.youtubeId = item.youtubeId.trim();
      }
      if (item.exerciseSteps && item.exerciseSteps.length > 0) {
        payload.exerciseSteps = item.exerciseSteps.slice(0, 15).map((s) => clampStr(s, 300));
      }
      if (item.recommendedToolNote) {
        payload.recommendedToolNote = clampStr(item.recommendedToolNote, 400);
      }
      await setDoc(docRef, payload);
      await updateDoc(docRef, {
        reviewStatus: item.reviewStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `content_items/${safeId}`);
    }
  }
}

export function subscribeAllSupportRequestsForStaff(
  onRequests: (requests: SupportRequest[]) => void
): () => void {
  const path = 'support_requests';
  return onSnapshot(
    query(collection(db, 'support_requests'), orderBy('updatedAt', 'desc'), limit(80)),
    async (snap) => {
      const list: SupportRequest[] = await Promise.all(
        snap.docs.map(async (d) => {
          const raw = d.data();
          let msgs: SupportMessage[] = [];
          try {
            const msgSnap = await getDocs(
              query(
                collection(db, 'support_requests', d.id, 'messages'),
                orderBy('createdAt', 'asc'),
                limit(100)
              )
            );
            msgs = msgSnap.docs.map((m) => {
              const mr = m.data();
              return {
                id: String(mr.id || m.id),
                requestId: String(mr.requestId || d.id),
                senderId: String(mr.senderId || ''),
                senderName: String(mr.senderName || ''),
                senderRole: String(mr.senderRole || 'user'),
                message: String(mr.message || ''),
                createdAt: toIsoString(mr.createdAt),
              };
            });
          } catch (err) {
            if (!isFirestoreUnavailableError(err)) {
              handleFirestoreError(err, OperationType.LIST, `support_requests/${d.id}/messages`);
            }
          }
          return {
            id: String(raw.id || d.id),
            userId: String(raw.userId || ''),
            userName: String(raw.userName || ''),
            userContact: String(raw.userContact || ''),
            requestType: String(raw.requestType || ''),
            selectedNeeds: Array.isArray(raw.selectedNeeds) ? raw.selectedNeeds.map(String) : [],
            message: String(raw.message || ''),
            status: String(raw.status || 'new'),
            assignedTo: raw.assignedToName ? String(raw.assignedToName) : undefined,
            assignedToUid: raw.assignedToUid ? String(raw.assignedToUid) : undefined,
            assignedToName: raw.assignedToName ? String(raw.assignedToName) : undefined,
            createdAt: toIsoString(raw.createdAt),
            updatedAt: toIsoString(raw.updatedAt),
            closedAt: raw.closedAt ? String(raw.closedAt) : undefined,
            messages: msgs,
          };
        })
      );
      onRequests(list);
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for staff support requests.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeStaffRoles(
  onRoles: (roles: StaffRoleRecord[]) => void
): () => void {
  const path = 'staff_roles';
  return onSnapshot(
    query(collection(db, 'staff_roles'), orderBy('updatedAt', 'desc'), limit(100)),
    (snap) => {
      const roles: StaffRoleRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          uid: String(raw.uid || d.id),
          email: String(raw.email || ''),
          displayName: String(raw.displayName || ''),
          role: String(raw.role || 'support_member') as StaffRoleRecord['role'],
          active: Boolean(raw.active),
          assignedBy: String(raw.assignedBy || ''),
          createdAt: toIsoString(raw.createdAt),
          updatedAt: toIsoString(raw.updatedAt),
        };
      });
      onRoles(roles);
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for staff roles.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function upsertStaffRoleCloud(
  actorUid: string,
  record: {
    uid: string;
    email: string;
    displayName: string;
    role: StaffRoleRecord['role'];
    active: boolean;
  }
): Promise<void> {
  const safeUid = toSafeFirestoreId(record.uid, 'staff');
  const path = `staff_roles/${safeUid}`;
  try {
    const existing = await getDoc(doc(db, 'staff_roles', safeUid));
    if (!existing.exists()) {
      await setDoc(doc(db, 'staff_roles', safeUid), {
        uid: safeUid,
        email: clampStr(record.email, 160),
        displayName: clampStr(record.displayName, 120),
        role: record.role,
        active: Boolean(record.active),
        assignedBy: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'staff_roles', safeUid), {
        email: clampStr(record.email, 160),
        displayName: clampStr(record.displayName, 120),
        role: record.role,
        active: Boolean(record.active),
        assignedBy: actorUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffRoleCloud(uid: string): Promise<void> {
  const safeUid = toSafeFirestoreId(uid, 'staff');
  const path = `staff_roles/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'staff_roles', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function writeAuditLogCloud(params: {
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  targetId: string;
  details: string;
}): Promise<void> {
  const logId = `log_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const path = `audit_logs/${logId}`;
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      id: logId,
      actorUid: params.actorUid,
      actorName: clampStr(params.actorName, 120, 'مشرف'),
      actorRole: clampStr(params.actorRole, 60, 'super_admin'),
      action: clampStr(params.action, 120),
      targetCollection: clampStr(params.targetCollection, 80),
      targetId: toSafeFirestoreId(params.targetId, 'target'),
      details: clampStr(params.details, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAuditLogs(
  onLogs: (logs: AuditLogEntry[]) => void
): () => void {
  const path = 'audit_logs';
  return onSnapshot(
    query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(80)),
    (snap) => {
      const logs: AuditLogEntry[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          actorUid: String(raw.actorUid || ''),
          actorName: String(raw.actorName || ''),
          actorRole: String(raw.actorRole || ''),
          action: String(raw.action || ''),
          targetCollection: String(raw.targetCollection || ''),
          targetId: String(raw.targetId || ''),
          details: String(raw.details || ''),
          createdAt: toIsoString(raw.createdAt),
        };
      });
      onLogs(logs);
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for audit logs.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ==================== APP PUBLIC CONFIG & LAUNCH READINESS ====================

export const DEFAULT_PUBLIC_CONFIG: AppPublicConfig = {
  id: 'public',
  launchStage: 'public',
  dpoEmail: 'privacy@nesmatalhayat.org',
  supportAvailabilityNote:
    'يتم التعامل مع طلبات «محتاج أتكلم» وفق آلية الدعم المتاحة وساعات عمل الفريق؛ والتطبيق لا يمثل خدمة طوارئ فورية.',
  emergencyCountryLabel: 'الخط الساخن للأمانة العامة للصحة النفسية في مصر',
  emergencyHotline: '16328',
  publicShareUrl: 'https://ais-pre-5dpz6lvm4ogfgaoqm6jbvl-392884896819.europe-west2.run.app',
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_LAUNCH_READINESS: LaunchReadinessChecklist = {
  id: 'readiness',
  catalogSeeded: false,
  supportTeamStaffed: false,
  dpoEmailVerified: false,
  hotlineVerified: false,
  legalPolicyReviewed: false,
  customDomainAuthorized: false,
  updatedBy: 'system',
  updatedAt: new Date().toISOString(),
};

export function subscribePublicAppConfig(
  onConfig: (config: AppPublicConfig) => void
): () => void {
  const path = 'app_config/public';
  return onSnapshot(
    doc(db, 'app_config', 'public'),
    (snap) => {
      if (!snap.exists()) {
        onConfig(DEFAULT_PUBLIC_CONFIG);
        return;
      }
      const raw = snap.data();
      onConfig({
        id: 'public',
        launchStage: (raw.launchStage === 'public' ? 'public' : 'beta') as LaunchStage,
        dpoEmail: String(raw.dpoEmail || DEFAULT_PUBLIC_CONFIG.dpoEmail),
        supportAvailabilityNote: String(
          raw.supportAvailabilityNote || DEFAULT_PUBLIC_CONFIG.supportAvailabilityNote
        ),
        emergencyCountryLabel: String(
          raw.emergencyCountryLabel || DEFAULT_PUBLIC_CONFIG.emergencyCountryLabel
        ),
        emergencyHotline: String(
          raw.emergencyHotline || DEFAULT_PUBLIC_CONFIG.emergencyHotline
        ),
        publicShareUrl: String(
          raw.publicShareUrl || DEFAULT_PUBLIC_CONFIG.publicShareUrl
        ),
        updatedAt: toIsoString(raw.updatedAt),
      });
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for public config; using defaults.');
        onConfig(DEFAULT_PUBLIC_CONFIG);
        return;
      }
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export async function savePublicAppConfigCloud(
  config: Omit<AppPublicConfig, 'id' | 'updatedAt'>
): Promise<void> {
  const path = 'app_config/public';
  try {
    await setDoc(doc(db, 'app_config', 'public'), {
      id: 'public',
      launchStage: config.launchStage === 'public' ? 'public' : 'beta',
      dpoEmail: clampStr(config.dpoEmail, 160, DEFAULT_PUBLIC_CONFIG.dpoEmail),
      supportAvailabilityNote: clampStr(
        config.supportAvailabilityNote,
        500,
        DEFAULT_PUBLIC_CONFIG.supportAvailabilityNote
      ),
      emergencyCountryLabel: clampStr(
        config.emergencyCountryLabel,
        140,
        DEFAULT_PUBLIC_CONFIG.emergencyCountryLabel
      ),
      emergencyHotline: clampStr(
        config.emergencyHotline,
        40,
        DEFAULT_PUBLIC_CONFIG.emergencyHotline
      ),
      publicShareUrl: clampStr(
        config.publicShareUrl,
        300,
        DEFAULT_PUBLIC_CONFIG.publicShareUrl
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeLaunchReadiness(
  onReadiness: (checklist: LaunchReadinessChecklist) => void
): () => void {
  const path = 'app_config/readiness';
  return onSnapshot(
    doc(db, 'app_config', 'readiness'),
    (snap) => {
      if (!snap.exists()) {
        onReadiness(DEFAULT_LAUNCH_READINESS);
        return;
      }
      const raw = snap.data();
      onReadiness({
        id: 'readiness',
        catalogSeeded: Boolean(raw.catalogSeeded),
        supportTeamStaffed: Boolean(raw.supportTeamStaffed),
        dpoEmailVerified: Boolean(raw.dpoEmailVerified),
        hotlineVerified: Boolean(raw.hotlineVerified),
        legalPolicyReviewed: Boolean(raw.legalPolicyReviewed),
        customDomainAuthorized: Boolean(raw.customDomainAuthorized),
        updatedBy: String(raw.updatedBy || 'system'),
        updatedAt: toIsoString(raw.updatedAt),
      });
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for launch readiness.');
        return;
      }
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export async function saveLaunchReadinessCloud(
  actorUid: string,
  checklist: Omit<LaunchReadinessChecklist, 'id' | 'updatedBy' | 'updatedAt'>
): Promise<void> {
  const path = 'app_config/readiness';
  try {
    await setDoc(doc(db, 'app_config', 'readiness'), {
      id: 'readiness',
      catalogSeeded: Boolean(checklist.catalogSeeded),
      supportTeamStaffed: Boolean(checklist.supportTeamStaffed),
      dpoEmailVerified: Boolean(checklist.dpoEmailVerified),
      hotlineVerified: Boolean(checklist.hotlineVerified),
      legalPolicyReviewed: Boolean(checklist.legalPolicyReviewed),
      customDomainAuthorized: Boolean(checklist.customDomainAuthorized),
      updatedBy: toSafeFirestoreId(actorUid, 'admin'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== CAMPAIGN ATTRIBUTION & FUNNEL ANALYTICS ====================

export async function recordCampaignEventCloud(event: CampaignEventRecord): Promise<void> {
  const safeId = toSafeFirestoreId(event.id, 'ce');
  const safeSession = toSafeFirestoreId(event.sessionKey, 'sess').slice(0, 64);
  const path = `campaign_events/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      id: safeId,
      sessionKey: safeSession.length >= 6 ? safeSession : `sess_${Date.now()}`,
      eventType: event.eventType,
      utmSource: clampStr(event.utmSource, 60, 'direct'),
      utmMedium: clampStr(event.utmMedium, 60, 'organic'),
      utmCampaign: clampStr(event.utmCampaign, 80, 'organic_browse'),
      landingTarget: clampStr(event.landingTarget, 80, 'home'),
      referrerHost: clampStr(event.referrerHost, 100, 'direct'),
      createdAt: serverTimestamp(),
    };
    if (event.topicId && event.topicId.trim()) {
      payload.topicId = clampStr(event.topicId, 80);
    }
    await setDoc(doc(db, 'campaign_events', safeId), payload);
  } catch (error) {
    // Non-blocking telemetry: log warning if offline or temporarily unavailable
    console.warn('Campaign telemetry write skipped:', path, error);
  }
}

export function subscribeCampaignEventsForStaff(
  onEvents: (events: CampaignEventRecord[]) => void
): () => void {
  const path = 'campaign_events';
  return onSnapshot(
    query(collection(db, 'campaign_events'), orderBy('createdAt', 'desc'), limit(250)),
    (snap) => {
      const events: CampaignEventRecord[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: String(raw.id || d.id),
          sessionKey: String(raw.sessionKey || ''),
          eventType: String(raw.eventType || 'landing_visit') as CampaignEventType,
          utmSource: String(raw.utmSource || 'direct'),
          utmMedium: String(raw.utmMedium || 'organic'),
          utmCampaign: String(raw.utmCampaign || 'organic_browse'),
          landingTarget: String(raw.landingTarget || 'home'),
          topicId: raw.topicId ? String(raw.topicId) : undefined,
          referrerHost: String(raw.referrerHost || 'direct'),
          createdAt: toIsoString(raw.createdAt),
        };
      });
      onEvents(events);
    },
    (err) => {
      if (isFirestoreUnavailableError(err)) {
        console.warn('Firestore temporarily unavailable for campaign events.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}


