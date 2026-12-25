import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import {
  Sprout,
  Compass,
  MessageSquare,
  ClipboardList,
  Wind,
  Home,
  User,
  Moon,
  Sun,
  Plus,
  Search,
  Trash2,
  AlertCircle,
  X,
  Heart,
  Smile,
  Meh,
  Frown,
  HelpCircle,
  ArrowLeft,
  Shield,
  LifeBuoy,
  Sparkles,
  BedDouble,
  Bot,
  Brain,
  Laptop,
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  AppPublicConfig,
  Assessment,
  AuditLogEntry,
  CampaignEventRecord,
  CampaignEventType,
  Checkin,
  ContentItem,
  ExternalAppRecord,
  InnerSafetySummary,
  LaunchReadinessChecklist,
  Note,
  NoteCategory,
  ScheduledRelaxation,
  StaffRoleRecord,
  StaffRoleType,
  SupportMessage,
  SupportRequest,
  SupportStatus,
  UserData,
} from './types/nesma';
import { CONTENT_ITEMS } from './data/contentLibrary';
import {
  createSupportRequestCloud,
  DEFAULT_LAUNCH_READINESS,
  DEFAULT_PUBLIC_CONFIG,
  deleteCheckinCloud,
  deleteNoteCloud,
  recordCampaignEventCloud,
  resolveEffectiveStaffRole,
  saveAssessmentCloud,
  saveCheckinCloud,
  saveNoteCloud,
  savePreferencesCloud,
  saveSafetyPlanCloud,
  seedLocalDataToCloudIfEmpty,
  sendSupportMessageCloud,
  setFavoriteCloud,
  subscribeAllContentForStaff,
  subscribeAllSupportRequestsForStaff,
  subscribeAuditLogs,
  subscribeCampaignEventsForStaff,
  subscribeLaunchReadiness,
  subscribePublicAppConfig,
  subscribePublishedContent,
  subscribeStaffRoles,
  subscribeUserCloudData,
  syncUserAccountRecords,
  updateSupportRequestStatusCloud,
} from './services/firestoreService';
import { applyDynamicSeo, syncBrowserUrlForView } from './utils/seoManager';
import {
  appendLocalCampaignEvent,
  createCampaignEventPayload,
  initOrGetCampaignAttribution,
  markSessionEventOnce,
} from './utils/campaignAnalytics';
import {
  CHECKIN_TRIGGER_OPTIONS,
  classifyNote,
  formatArabicDate,
  formatRelativeArabicDay,
  getLocalDateKey,
  getMoodMeta,
  getNasimProactiveHint,
  NOTE_CATEGORY_FILTERS,
} from './utils/moodHelpers';
import {
  loadEntryFlowCompleted,
  loadInitialUserData,
  loadSavedTheme,
  resetUserDataToSource,
  saveEntryFlowCompleted,
  saveTheme,
  saveUserData,
} from './utils/storage';
import { WelcomeScreen, OnboardingScreen } from './components/EntryFlow';
import { MoodTrendChart } from './components/MoodTrendChart';
import type { ExploreSubMode } from './components/ContentLibraryView';
import { GentleWeeklyDigest } from './components/GentleWeeklyDigest';
import { PrintableClinicalReport } from './components/PrintableClinicalReport';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { InstantGroundingDrawer } from './components/InstantGroundingDrawer';
import type { EgoStateMode } from './components/PsychologicalCompanion';
import { JourneyVisualCalendar } from './components/JourneyVisualCalendar';
import { STARTER_EXTERNAL_APPS } from './data/externalApps';

const ContentLibraryView = lazy(() =>
  import('./components/ContentLibraryView').then((m) => ({ default: m.ContentLibraryView }))
);
const AssessmentsView = lazy(() =>
  import('./components/AssessmentsView').then((m) => ({ default: m.AssessmentsView }))
);
const SupportCommunityView = lazy(() =>
  import('./components/SupportCommunityView').then((m) => ({ default: m.SupportCommunityView }))
);
const SerenityCorner = lazy(() =>
  import('./components/SerenityCorner').then((m) => ({ default: m.SerenityCorner }))
);
const ProfilePrivacyView = lazy(() =>
  import('./components/ProfilePrivacyView').then((m) => ({ default: m.ProfilePrivacyView }))
);
const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);
const LandingShowcase = lazy(() =>
  import('./components/LandingShowcase').then((m) => ({ default: m.LandingShowcase }))
);
const BrainGamesHub = lazy(() =>
  import('./components/BrainGamesHub').then((m) => ({ default: m.BrainGamesHub }))
);
const OtherAppsHub = lazy(() =>
  import('./components/OtherAppsHub').then((m) => ({ default: m.OtherAppsHub }))
);
const SingleMotherHub = lazy(() =>
  import('./components/SingleMotherHub').then((m) => ({ default: m.SingleMotherHub }))
);
const PsychologicalCompanion = lazy(() =>
  import('./components/PsychologicalCompanion').then((m) => ({
    default: m.PsychologicalCompanion,
  }))
);

function SectionLoadingFallback() {
  return (
    <div
      className="min-h-[240px] flex flex-col items-center justify-center gap-3 rounded-3xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7]/70 dark:bg-[#1B2420]/70 p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="w-8 h-8 rounded-full border-2 border-[#355C4A]/25 border-t-[#355C4A] dark:border-[#A5C3B0]/25 dark:border-t-[#A5C3B0] animate-spin" />
      <p className="text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5]">
        جارٍ تحميل القسم بهدوء...
      </p>
    </div>
  );
}

type EntryStage = 'welcome' | 'onboarding' | 'app';
type AppTab =
  | 'home'
  | 'explore'
  | 'journey'
  | 'assessments'
  | 'support'
  | 'relaxation'
  | 'games'
  | 'single_mother'
  | 'other_apps'
  | 'profile'
  | 'about'
  | 'admin';

const HOME_MOOD_OPTIONS = [
  { key: 'calm', label: 'هادئ ومستقر', icon: Sparkles },
  { key: 'good', label: 'كويس', icon: Smile },
  { key: 'fair', label: 'مقبول', icon: Meh },
  { key: 'unsure', label: 'مش عارف', icon: HelpCircle },
  { key: 'not_good', label: 'مش كويس', icon: Frown },
  { key: 'exhausted', label: 'متعب جداً', icon: Heart },
] as const;

const SLEEP_QUICK_OPTIONS = [
  { value: 4, label: 'أقل من 5 س' },
  { value: 5, label: '5 ساعات' },
  { value: 6, label: '6 ساعات' },
  { value: 7, label: '7 ساعات' },
  { value: 8, label: '8 ساعات' },
  { value: 9, label: '9+ ساعات' },
] as const;

const SUPPORT_NEEDS_OPTIONS = [
  'حد يسمعني',
  'محتاج توجيه',
  'محتاج أوصل لمتخصص',
  'مش عارف أعمل إيه',
] as const;

export default function App() {
  const [data, setData] = useState<UserData | null>(null);
  const [isRestoredFromLocal, setIsRestoredFromLocal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const initialDeepLink = useMemo(() => {
    if (typeof window === 'undefined') {
      return { tab: null as AppTab | null, topic: null as string | null };
    }
    const params = new URLSearchParams(window.location.search);
    const topic = params.get('topic');
    const rawTab = params.get('tab');
    const allowedTabs: AppTab[] = [
      'home',
      'explore',
      'journey',
      'assessments',
      'support',
      'relaxation',
      'games',
      'single_mother',
      'other_apps',
      'profile',
      'about',
    ];
    const validTab = rawTab && allowedTabs.includes(rawTab as AppTab) ? (rawTab as AppTab) : null;
    return { tab: validTab, topic: topic ? topic.trim() : null };
  }, []);

  const [entryStage, setEntryStage] = useState<EntryStage>(() =>
    initialDeepLink.topic || initialDeepLink.tab || loadEntryFlowCompleted() ? 'app' : 'welcome'
  );
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (initialDeepLink.topic) return 'explore';
    return initialDeepLink.tab || 'home';
  });
  const [exploreMode, setExploreMode] = useState<ExploreSubMode>('library');
  const [selectedContentId, setSelectedContentId] = useState<string | null>(
    () => initialDeepLink.topic
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => loadSavedTheme());

  // Firebase Auth, RBAC & Live Cloud State (Phase 3)
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [staffRole, setStaffRole] = useState<StaffRoleType>('user');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [publishedCloudContent, setPublishedCloudContent] = useState<ContentItem[]>([]);
  const [staffContentItems, setStaffContentItems] = useState<ContentItem[]>([]);
  const [staffSupportRequests, setStaffSupportRequests] = useState<SupportRequest[]>([]);
  const [staffRoles, setStaffRoles] = useState<StaffRoleRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [campaignEvents, setCampaignEvents] = useState<CampaignEventRecord[]>([]);
  const [publicConfig, setPublicConfig] = useState<AppPublicConfig>(DEFAULT_PUBLIC_CONFIG);
  const [launchReadiness, setLaunchReadiness] =
    useState<LaunchReadinessChecklist>(DEFAULT_LAUNCH_READINESS);

  // Check-in feedback & modal
  const [checkinSavedBanner, setCheckinSavedBanner] = useState<string | null>(null);
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [newMood, setNewMood] = useState('good');
  const [newCheckinNote, setNewCheckinNote] = useState('');
  const [newSleepHours, setNewSleepHours] = useState<number | undefined>(undefined);
  const [newTriggers, setNewTriggers] = useState<string[]>([]);
  const [showGroundingDrawer, setShowGroundingDrawer] = useState(false);
  const [showCompanionModal, setShowCompanionModal] = useState(false);
  const [companionInitialEgo, setCompanionInitialEgo] = useState<EgoStateMode>('balanced');
  const [companionInitialPrompt, setCompanionInitialPrompt] = useState('');
  const [dismissedHintId, setDismissedHintId] = useState<string | null>(null);

  // Journey sub-views
  const [journeySubView, setJourneySubView] = useState<'timeline' | 'notes' | 'assessments'>(
    'timeline'
  );
  const [newNoteText, setNewNoteText] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const [noteFilter, setNoteFilter] = useState<NoteCategory>('all');

  // Support Request Modal (PDF Section 12-13)
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [showNewSupportModal, setShowNewSupportModal] = useState(false);
  const [newSupportNeeds, setNewSupportNeeds] = useState<string[]>(['حد يسمعني']);
  const [newSupportMsg, setNewSupportMsg] = useState('');

  useEffect(() => {
    let mounted = true;
    loadInitialUserData()
      .then(({ data: loaded, isRestoredFromLocal: restored }) => {
        if (!mounted) return;
        setData(loaded);
        setIsRestoredFromLocal(restored);
        if (loaded.supportRequests.length > 0) {
          setSelectedRequestId(loaded.supportRequests[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error('Failed to load user data:', err);
        setLoadError('يبدو إن في مشكلة في تحميل البيانات. جرّب مرة أخرى.');
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Subscribe to published public content catalog & live public governance config
  useEffect(() => {
    const unsubContent = subscribePublishedContent(setPublishedCloudContent);
    const unsubPublicConfig = subscribePublicAppConfig(setPublicConfig);
    return () => {
      unsubContent();
      unsubPublicConfig();
    };
  }, []);

  const trackCampaignFunnelEvent = React.useCallback(
    (eventType: CampaignEventType, topicId?: string) => {
      const dedupeKey = topicId ? `${eventType}:${topicId}` : eventType;
      if (!markSessionEventOnce(dedupeKey)) return;
      const payload = createCampaignEventPayload(eventType, topicId);
      appendLocalCampaignEvent(payload);
      void recordCampaignEventCloud(payload);
    },
    []
  );

  // Capture UTM campaign attribution & record landing visit once per session
  useEffect(() => {
    initOrGetCampaignAttribution();
    trackCampaignFunnelEvent('landing_visit', initialDeepLink.topic || undefined);
  }, [initialDeepLink.topic, trackCampaignFunnelEvent]);

  // Firebase Auth listener & RBAC role resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setAuthUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        trackCampaignFunnelEvent('account_connected');
        const role = await resolveEffectiveStaffRole(fbUser);
        setStaffRole(role);
      } else {
        setStaffRole('user');
        setStaffContentItems([]);
        setStaffSupportRequests([]);
        setStaffRoles([]);
        setAuditLogs([]);
        setCampaignEvents([]);
      }
    });
    return () => unsub();
  }, [trackCampaignFunnelEvent]);

  // Sync user cloud data when signed in & verified
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || loading || !data) return;
    let active = true;
    let unsubUserCloud: (() => void) | null = null;

    (async () => {
      try {
        await syncUserAccountRecords(authUser, data);
        await seedLocalDataToCloudIfEmpty(authUser.uid, data);
        if (!active) return;
        unsubUserCloud = subscribeUserCloudData(authUser.uid, (patch) => {
          setData((prev) => {
            if (!prev) return prev;
            const merged: UserData = {
              ...prev,
              ...patch,
              user: {
                ...prev.user,
                name: authUser.displayName || prev.user.name,
                emailOrPhone: authUser.email || prev.user.emailOrPhone,
                role: staffRole,
              },
            };
            saveUserData(merged);
            return merged;
          });
        });
      } catch (err) {
        console.error('Cloud bootstrap error:', err);
      }
    })();

    return () => {
      active = false;
      if (unsubUserCloud) unsubUserCloud();
    };
  }, [authUser?.uid, authUser?.emailVerified, loading]);

  // Attach staff-only subscriptions per RBAC role
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || staffRole === 'user') return;
    const unsubs: (() => void)[] = [];

    if (staffRole === 'super_admin' || staffRole === 'content_manager' || staffRole === 'reviewer') {
      unsubs.push(subscribeAllContentForStaff(setStaffContentItems));
    }
    if (
      staffRole === 'super_admin' ||
      staffRole === 'support_supervisor' ||
      staffRole === 'support_member'
    ) {
      unsubs.push(subscribeAllSupportRequestsForStaff(setStaffSupportRequests));
    }
    if (staffRole === 'super_admin') {
      unsubs.push(subscribeStaffRoles(setStaffRoles));
    }
    if (staffRole === 'super_admin' || staffRole === 'support_supervisor') {
      unsubs.push(subscribeAuditLogs(setAuditLogs));
      unsubs.push(subscribeCampaignEventsForStaff(setCampaignEvents));
    }
    unsubs.push(subscribeLaunchReadiness(setLaunchReadiness));

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authUser?.uid, authUser?.emailVerified, staffRole]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    saveTheme(darkMode);
  }, [darkMode]);

  const updateAndPersist = (updater: (prev: UserData) => UserData) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveUserData(next);
      setIsRestoredFromLocal(true);
      return next;
    });
  };

  const logCheckinDirectly = (
    moodKey: string,
    optionalNote?: string,
    sleepHours?: number,
    triggers?: string[]
  ) => {
    if (!data) return;
    const todayStr = getLocalDateKey();
    const nowIso = new Date().toISOString();
    const cleanTriggers = triggers?.filter(Boolean).slice(0, 6);
    const newEntry: Checkin = {
      id: `dc_${Date.now()}`,
      userId: data.user.id,
      moodValue: moodKey,
      date: todayStr,
      optionalNote: optionalNote?.trim() || undefined,
      sleepHours: typeof sleepHours === 'number' ? sleepHours : undefined,
      triggers: cleanTriggers && cleanTriggers.length > 0 ? cleanTriggers : undefined,
      timestamp: nowIso,
      version: 1,
      updatedAt: nowIso,
    };
    updateAndPersist((prev) => ({
      ...prev,
      checkins: [newEntry, ...prev.checkins],
    }));
    if (authUser?.emailVerified) {
      void saveCheckinCloud(authUser.uid, newEntry);
    }
    trackCampaignFunnelEvent('checkin_logged');
    const meta = getMoodMeta(moodKey);
    setCheckinSavedBanner(`تم تسجيل حالتك اليوم (${meta.label}) في «رحلتي»`);
    setTimeout(() => setCheckinSavedBanner(null), 3500);
  };

  const toggleCheckinTrigger = (tag: string) => {
    setNewTriggers((prev) => {
      if (prev.includes(tag)) return prev.filter((item) => item !== tag);
      if (prev.length >= 6) return prev;
      return [...prev, tag];
    });
  };

  const handleAddCheckinModal = (e: React.FormEvent) => {
    e.preventDefault();
    logCheckinDirectly(newMood, newCheckinNote, newSleepHours, newTriggers);
    setShowCheckinModal(false);
    setNewCheckinNote('');
    setNewSleepHours(undefined);
    setNewTriggers([]);
  };

  const handleDeleteCheckin = (id: string) => {
    updateAndPersist((prev) => ({
      ...prev,
      checkins: prev.checkins.filter((c) => c.id !== id),
    }));
    if (authUser?.emailVerified) {
      void deleteCheckinCloud(authUser.uid, id);
    }
  };

  const handleAddNoteText = (text: string, moodTag?: string) => {
    if (!data || !text.trim()) return;
    const todayStr = getLocalDateKey();
    const nowIso = new Date().toISOString();
    const entry: Note = {
      id: `note_${Date.now()}`,
      userId: data.user.id,
      text: text.trim(),
      date: todayStr,
      moodTag,
      version: 1,
      updatedAt: nowIso,
    };
    updateAndPersist((prev) => ({
      ...prev,
      notes: [entry, ...prev.notes],
    }));
    if (authUser?.emailVerified) {
      void saveNoteCloud(authUser.uid, entry);
    }
  };

  const handleDeleteNote = (id: string) => {
    updateAndPersist((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    if (authUser?.emailVerified) {
      void deleteNoteCloud(authUser.uid, id);
    }
  };

  const handleSaveAssessment = (assessment: Assessment) => {
    updateAndPersist((prev) => ({
      ...prev,
      assessments: [assessment, ...prev.assessments],
    }));
    if (authUser?.emailVerified) {
      void saveAssessmentCloud(authUser.uid, assessment);
    }
    trackCampaignFunnelEvent('assessment_completed');
  };

  const handleSendSupportReply = (requestId: string, message: string) => {
    if (!data) return;
    const newMsg: SupportMessage = {
      id: `msg_${Date.now()}`,
      requestId,
      senderId: authUser?.uid || data.user.id,
      senderName: authUser?.displayName || data.user.name,
      senderRole: staffRole !== 'user' ? staffRole : data.user.role,
      message,
      createdAt: new Date().toISOString(),
    };
    updateAndPersist((prev) => ({
      ...prev,
      supportRequests: prev.supportRequests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              updatedAt: new Date().toISOString(),
              messages: [...req.messages, newMsg],
            }
          : req
      ),
    }));
    if (authUser?.emailVerified) {
      void sendSupportMessageCloud(
        requestId,
        authUser.uid,
        authUser.displayName || data.user.name,
        staffRole !== 'user' ? staffRole : 'user',
        message
      );
    }
  };

  const handleChangeSupportStatus = (requestId: string, status: SupportStatus) => {
    updateAndPersist((prev) => ({
      ...prev,
      supportRequests: prev.supportRequests.map((req) =>
        req.id === requestId
          ? {
              ...req,
              status,
              updatedAt: new Date().toISOString(),
              closedAt: status === 'closed' ? new Date().toISOString() : req.closedAt,
            }
          : req
      ),
    }));
    if (authUser?.emailVerified) {
      void updateSupportRequestStatusCloud(requestId, status);
    }
  };

  const wordCount = useMemo(() => {
    const trimmed = newSupportMsg.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [newSupportMsg]);

  const toggleSupportNeed = (need: string) => {
    setNewSupportNeeds((prev) =>
      prev.includes(need) ? prev.filter((item) => item !== need) : [...prev, need]
    );
  };

  const handleCreateSupportRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !newSupportMsg.trim() || wordCount > 500) return;
    const nowIso = new Date().toISOString();
    const newReq: SupportRequest = {
      id: `req_${Date.now()}`,
      userId: authUser?.uid || data.user.id,
      userName: authUser?.displayName || data.user.name,
      userContact: authUser?.email || data.user.emailOrPhone,
      requestType: newSupportNeeds[0] || 'حد يسمعني',
      selectedNeeds: newSupportNeeds,
      message: newSupportMsg.trim(),
      status: 'new',
      createdAt: nowIso,
      updatedAt: nowIso,
      messages: [],
    };
    updateAndPersist((prev) => ({
      ...prev,
      supportRequests: [newReq, ...prev.supportRequests],
    }));
    if (authUser?.emailVerified) {
      void createSupportRequestCloud(authUser.uid, newReq);
    }
    setSelectedRequestId(newReq.id);
    setShowNewSupportModal(false);
    setNewSupportMsg('');
    setActiveTab('support');
  };

  const handleToggleFavorite = (contentId: string) => {
    const exists = data?.favorites.includes(contentId) ?? false;
    updateAndPersist((prev) => {
      const hasFav = prev.favorites.includes(contentId);
      return {
        ...prev,
        favorites: hasFav
          ? prev.favorites.filter((id) => id !== contentId)
          : [...prev.favorites, contentId],
      };
    });
    if (authUser?.emailVerified) {
      void setFavoriteCloud(authUser.uid, contentId, !exists);
    }
  };

  const handleSaveSafetySummary = (summary: InnerSafetySummary) => {
    updateAndPersist((prev) => ({
      ...prev,
      innerSafetySummaries: [summary, ...(prev.innerSafetySummaries || [])],
    }));
    if (authUser?.emailVerified) {
      void saveSafetyPlanCloud(authUser.uid, summary);
    }
    handleAddNoteText('📑 قمت بتحديث «خطتي الخاصة في نسمة الحياة» لحماية استقراري.');
  };

  const handleAddScheduledRelaxation = (item: ScheduledRelaxation) => {
    updateAndPersist((prev) => ({
      ...prev,
      scheduledRelaxation: [item, ...(prev.scheduledRelaxation || [])],
    }));
  };

  const handleToggleRelaxationToday = (id: string) => {
    const todayStr = getLocalDateKey();
    updateAndPersist((prev) => ({
      ...prev,
      scheduledRelaxation: (prev.scheduledRelaxation || []).map((item) => {
        if (item.id !== id) return item;
        const exists = item.completedDates.includes(todayStr);
        return {
          ...item,
          completedDates: exists
            ? item.completedDates.filter((d) => d !== todayStr)
            : [...item.completedDates, todayStr],
        };
      }),
    }));
  };

  const handleSaveMusicNote = (piece: string, feeling: string) => {
    handleAddNoteText(`استمعت لمقطوعة «${piece}»: شعرت بـ ${feeling}`);
  };

  const handleRecordPostSessionFeeling = (sessionTitle: string, feeling: string) => {
    trackCampaignFunnelEvent('breathing_started');
    handleAddNoteText(`بعد جلسة «${sessionTitle}» في خد نفس: شعوري الآن «${feeling}»`);
  };

  const handleSaveExternalApp = (savedApp: ExternalAppRecord) => {
    updateAndPersist((prev) => {
      const current = prev.externalApps !== undefined ? prev.externalApps : STARTER_EXTERNAL_APPS;
      const exists = current.some((a) => a.id === savedApp.id);
      return {
        ...prev,
        externalApps: exists
          ? current.map((a) => (a.id === savedApp.id ? savedApp : a))
          : [savedApp, ...current],
      };
    });
  };

  const handleDeleteExternalApp = (appId: string) => {
    updateAndPersist((prev) => {
      const current = prev.externalApps !== undefined ? prev.externalApps : STARTER_EXTERNAL_APPS;
      return {
        ...prev,
        externalApps: current.filter((a) => a.id !== appId),
      };
    });
  };

  const handleResetToSource = async () => {
    const fresh = await resetUserDataToSource();
    setData(fresh);
    setIsRestoredFromLocal(false);
    saveEntryFlowCompleted(false);
    if (fresh.supportRequests.length > 0) {
      setSelectedRequestId(fresh.supportRequests[0].id);
    }
  };

  const handleImportData = (imported: UserData) => {
    setData(imported);
    saveUserData(imported);
    setIsRestoredFromLocal(true);
    if (imported.supportRequests.length > 0) {
      setSelectedRequestId(imported.supportRequests[0].id);
    }
  };

  const filteredNotes = useMemo(() => {
    if (!data) return [];
    return data.notes.filter((note) => {
      const matchesSearch = note.text.toLowerCase().includes(noteSearch.toLowerCase());
      if (!matchesSearch) return false;
      if (noteFilter === 'all') return true;
      return classifyNote(note.text).category === noteFilter;
    });
  }, [data, noteSearch, noteFilter]);

  // Merge curated baseline catalog with live published Firestore items
  const catalogItems = useMemo<ContentItem[]>(() => {
    const map = new Map<string, ContentItem>();
    for (const item of CONTENT_ITEMS) {
      map.set(item.id, item);
    }
    for (const cloudItem of publishedCloudContent) {
      map.set(cloudItem.id, cloudItem);
    }
    return Array.from(map.values());
  }, [publishedCloudContent]);

  // Synchronize page <title>, meta/OpenGraph tags, JSON-LD, browser URL, and campaign topic/relaxation telemetry
  useEffect(() => {
    const activeTopicItem =
      activeTab === 'explore' && selectedContentId
        ? catalogItems.find((i) => i.id === selectedContentId) || null
        : null;

    applyDynamicSeo({
      activeTab,
      topicItem: activeTopicItem,
      publicShareUrl: publicConfig.publicShareUrl,
    });
    syncBrowserUrlForView({
      activeTab,
      selectedContentId: activeTopicItem ? activeTopicItem.id : null,
    });

    if (activeTopicItem) {
      trackCampaignFunnelEvent('topic_view', activeTopicItem.id);
    } else if (activeTab === 'relaxation') {
      trackCampaignFunnelEvent('breathing_started');
    }
  }, [
    activeTab,
    selectedContentId,
    catalogItems,
    publicConfig.publicShareUrl,
    trackCampaignFunnelEvent,
  ]);

  const showSpiritualSection = !(data?.preferences.contentPreferences || []).includes(
    'hide_spirit_soul'
  );

  const handleToggleSpiritualSection = (show: boolean) => {
    updateAndPersist((prev) => {
      const filtered = (prev.preferences.contentPreferences || []).filter(
        (p) => p !== 'hide_spirit_soul'
      );
      const updatedPrefs = {
        ...prev.preferences,
        contentPreferences: show ? filtered : [...filtered, 'hide_spirit_soul'],
      };
      if (authUser?.emailVerified) {
        void savePreferencesCloud(authUser.uid, updatedPrefs);
      }
      return { ...prev, preferences: updatedPrefs };
    });
  };

  // Personalized real Content Library recommendations ("ممكن يهمك") without diagnostic inferences (PDF p.7)
  const suggestedContent = useMemo<ContentItem[]>(() => {
    if (!data) return [];
    const choices = data.preferences.onboardingChoices;
    const matchedIds = new Set<string>();

    if (choices.some((c) => c.includes('مضغوط') || c.includes('مش كويس'))) {
      matchedIds.add('c1');
      matchedIds.add('c10');
      matchedIds.add('c13');
    }
    if (choices.some((c) => c.includes('أفهم نفسي') || c.includes('أتعلم'))) {
      matchedIds.add('c2');
      matchedIds.add('c3');
      matchedIds.add('c4');
    }
    if (choices.some((c) => c.includes('قريب مني'))) {
      matchedIds.add('c5');
      matchedIds.add('c11');
      matchedIds.add('c6');
    }
    if (matchedIds.size === 0) {
      matchedIds.add('c1');
      matchedIds.add('c10');
      matchedIds.add('c8');
    }

    return catalogItems
      .filter((item) => matchedIds.has(item.id) && (showSpiritualSection || item.categoryId !== 'spirit_soul'))
      .slice(0, 3);
  }, [data, catalogItems, showSpiritualSection]);

  const handleSignInGoogle = async () => {
    setCloudBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google sign-in failed:', err);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    if (activeTab === 'admin') {
      setActiveTab('home');
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!authUser?.emailVerified || !data) return;
    setCloudBusy(true);
    try {
      await syncUserAccountRecords(authUser, data);
      await seedLocalDataToCloudIfEmpty(authUser.uid, data);
    } finally {
      setCloudBusy(false);
    }
  };

  const openContentDetails = (contentId: string) => {
    setExploreMode('library');
    setSelectedContentId(contentId);
    setActiveTab('explore');
  };

  const openExploreLibrary = () => {
    setSelectedContentId(null);
    setExploreMode('library');
    setActiveTab('explore');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F3EA] dark:bg-[#121815] text-[#355C4A] dark:text-[#A5C3B0]">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 border-4 border-[#355C4A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-base font-medium">جاري تهيئة مساحة نسمة الحياة...</p>
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F3EA] dark:bg-[#121815] p-6">
        <div className="max-w-md w-full bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-[#9B3B48] mx-auto" />
          <h2 className="text-lg font-bold text-[#26332D] dark:text-white">تعذر تحميل البيانات</h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 py-2 bg-[#355C4A] text-white rounded-xl text-xs font-bold"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  // Screen 1: Welcome (PDF Section 4)
  if (entryStage === 'welcome') {
    return (
      <WelcomeScreen
        onStartJourney={() => setEntryStage('onboarding')}
        onOpenAbout={() => {
          saveEntryFlowCompleted(true);
          setEntryStage('app');
          setActiveTab('about');
        }}
        onSkipToHome={() => {
          saveEntryFlowCompleted(true);
          setEntryStage('app');
          setActiveTab('home');
        }}
      />
    );
  }

  // Screen 2: Onboarding (PDF Section 5)
  if (entryStage === 'onboarding') {
    return (
      <OnboardingScreen
        initialChoices={data.preferences.onboardingChoices}
        onBack={() => setEntryStage('welcome')}
        onComplete={(choices) => {
          updateAndPersist((prev) => ({
            ...prev,
            preferences: { ...prev.preferences, onboardingChoices: choices },
          }));
          saveEntryFlowCompleted(true);
          setEntryStage('app');
          setActiveTab('home');
        }}
      />
    );
  }

  const latestCheckin = data.checkins[0];
  const latestCheckinMeta = latestCheckin ? getMoodMeta(latestCheckin.moodValue) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] transition-colors">
      {/* TOP BAR CONTRACT: 3 clean zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-40 bg-[#FDFBF7]/90 dark:bg-[#1B2420]/90 backdrop-blur-md border-b border-[#E8DDCC] dark:border-[#2C3A33] px-4 sm:px-6 py-3 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 shrink-0 text-[#26332D] dark:text-white font-extrabold text-lg tracking-tight whitespace-nowrap"
        >
          <span className="w-9 h-9 rounded-xl bg-[#355C4A] flex items-center justify-center text-[#F7F3EA] shadow-sm">
            <Sprout className="w-4 h-4" />
          </span>
          <span>نسمة الحياة</span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#54635C] dark:text-[#9BB0A5]">
          {[
            { id: 'home', label: 'الرئيسية' },
            { id: 'explore', label: 'أفهم نفسي' },
            { id: 'assessments', label: 'قيّم حالتك' },
            { id: 'support', label: 'محتاج أتكلم' },
            { id: 'journey', label: 'رحلتي' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'explore') {
                  openExploreLibrary();
                } else {
                  setActiveTab(item.id as AppTab);
                }
              }}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'border-[#355C4A] text-[#355C4A] dark:border-[#8FAF9A] dark:text-white font-bold'
                  : 'border-transparent hover:text-[#26332D] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Utility + Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-center text-[#54635C] dark:text-[#9BB0A5] hover:bg-[#E8DDCC]/50 dark:hover:bg-[#24302A] transition-colors"
            title="تبديل المظهر"
            aria-label="تبديل المظهر"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {staffRole !== 'user' && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`min-h-[40px] px-3 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-colors ${
                activeTab === 'admin'
                  ? 'border-[#355C4A] bg-[#8FAF9A]/25 dark:bg-[#355C4A] text-[#355C4A] dark:text-white'
                  : 'border-[#E8DDCC] dark:border-[#2C3A33] text-[#355C4A] dark:text-[#A5C3B0] hover:bg-[#E8DDCC]/50 dark:hover:bg-[#24302A]'
              }`}
              title="لوحة الإدارة"
            >
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">الإدارة</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center transition-colors ${
              activeTab === 'profile'
                ? 'border-[#355C4A] bg-[#8FAF9A]/25 dark:bg-[#355C4A] text-[#355C4A] dark:text-white'
                : 'border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5] hover:bg-[#E8DDCC]/50 dark:hover:bg-[#24302A]'
            }`}
            title="حسابي"
            aria-label="حسابي"
          >
            <User className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setCompanionInitialEgo('balanced');
              setCompanionInitialPrompt('');
              setShowCompanionModal(true);
            }}
            className="min-h-[40px] px-3.5 py-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] hover:bg-[#D5E6DC] rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="الرفيق النفسي نسيم"
            aria-label="الرفيق النفسي نسيم"
          >
            <Bot className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
            <span className="hidden sm:inline">الرفيق نسيم</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGroundingDrawer(true)}
            className="min-h-[40px] px-3 py-2 text-xs font-bold text-[#9B3B48] dark:text-rose-300 bg-[#FBF2F0] dark:bg-rose-950/40 border border-[#E5BFC4] dark:border-rose-800 hover:bg-[#F7E3DF] rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="أحتاج تهدئة فورية"
            aria-label="أحتاج تهدئة فورية"
          >
            <LifeBuoy className="w-4 h-4" />
            <span className="hidden sm:inline">تهدئة فورية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('relaxation')}
            className="min-h-[40px] px-4 py-2 text-xs font-bold text-white bg-[#355C4A] hover:bg-[#2A4A3B] rounded-xl shadow-sm transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Wind className="w-4 h-4" />
            <span>خد نفس</span>
          </button>
        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION BAR — Strictly 4 Tabs per PDF Page 7 */}
      <nav
        aria-label="التنقل الرئيسي"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FDFBF7]/95 dark:bg-[#1B2420]/95 backdrop-blur-md border-t border-[#E8DDCC] dark:border-[#2C3A33] grid grid-cols-4 items-center h-16 px-2"
      >
        {[
          { id: 'home', label: 'الرئيسية', icon: Home },
          { id: 'explore', label: 'اكتشف', icon: Compass },
          { id: 'journey', label: 'رحلتي', icon: Sprout },
          { id: 'profile', label: 'حسابي', icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'explore') {
                  openExploreLibrary();
                } else {
                  setActiveTab(tab.id as AppTab);
                }
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center py-1 transition-colors ${
                active
                  ? 'text-[#355C4A] dark:text-[#A5C3B0] font-bold'
                  : 'text-[#7D8C84] dark:text-[#6E8278]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] mt-1">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MAIN CONTENT */}
      <main className="no-print flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 lg:pb-12">
        <Suspense fallback={<SectionLoadingFallback />}>
        {/* SCREEN 3: HOME (PDF Pages 6–7) */}
        {activeTab === 'home' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Calm Greeting + Daily Check-in */}
            <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                    أهلاً بيك في نسمة الحياة · {data.user.name}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] dark:text-white text-balance">
                    خد لحظة مع نفسك... إنت عامل إيه النهارده؟
                  </h2>
                </div>

                {latestCheckin && latestCheckinMeta && (
                  <div className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums shrink-0">
                    آخر تسجيل: <span className={`font-bold ${latestCheckinMeta.textColor}`}>{latestCheckinMeta.label}</span> · {formatRelativeArabicDay(latestCheckin.date)}
                  </div>
                )}
              </div>

              {/* 6 Quick Mood Buttons including Calm */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {HOME_MOOD_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => logCheckinDirectly(item.key)}
                      className="min-h-[56px] px-3 py-3 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] hover:bg-[#8FAF9A]/15 transition-colors flex flex-col items-center justify-center gap-1.5 text-[#26332D] dark:text-[#E8EDE9]"
                    >
                      <Icon className="w-5 h-5 text-[#355C4A] dark:text-[#8FAF9A]" />
                      <span className="text-xs font-bold">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#54635C] dark:text-[#9BB0A5]">
                <span>
                  هذا التسجيل اختياري وليس تشخيصاً طبياً؛ يظهر في «رحلتي» ويمكنك حذفه في أي وقت.
                </span>
                <button
                  type="button"
                  onClick={() => setShowCheckinModal(true)}
                  className="font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline self-start sm:self-auto"
                >
                  + تسجيل مع النوم والعوامل والملاحظة
                </button>
              </div>

              {checkinSavedBanner && (
                <div className="p-3 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                  {checkinSavedBanner}
                </div>
              )}
            </section>

            {/* Proactive Gentle Hint from Nasim based on recent check-ins */}
            {(() => {
              const nasimHint = getNasimProactiveHint(data.checkins);
              if (!nasimHint || dismissedHintId === nasimHint.id) return null;
              return (
                <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#C5DACD] dark:border-[#2F4E3F] shadow-sm space-y-3 animate-fadeIn">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                          {nasimHint.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
                          {nasimHint.message}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDismissedHintId(nasimHint.id)}
                      className="p-1.5 rounded-lg text-[#7D8C84] hover:text-[#26332D] dark:hover:text-white transition-colors shrink-0"
                      aria-label="إخفاء التلميح"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCompanionInitialEgo(nasimHint.suggestedEgoState);
                        setCompanionInitialPrompt(nasimHint.suggestedPrompt);
                        setShowCompanionModal(true);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold transition-colors flex items-center gap-1.5"
                    >
                      <Bot className="w-4 h-4" />
                      <span>{nasimHint.ctaLabel}</span>
                    </button>

                    {nasimHint.secondaryAction === 'relaxation' && nasimHint.secondaryLabel && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('relaxation')}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] text-xs font-semibold transition-colors"
                      >
                        {nasimHint.secondaryLabel}
                      </button>
                    )}

                    {nasimHint.secondaryAction === 'tools' && nasimHint.secondaryLabel && (
                      <button
                        type="button"
                        onClick={() => {
                          setExploreMode('tools');
                          setActiveTab('explore');
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] text-xs font-semibold transition-colors"
                      >
                        {nasimHint.secondaryLabel}
                      </button>
                    )}
                  </div>
                </section>
              );
            })()}

            {/* Psychological Companion Banner on Home */}
            <section className="bg-gradient-to-r from-[#355C4A] to-[#2A4A3B] text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-right">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                  <Bot className="w-4 h-4" />
                  <span>الرفيق النفسي الذكي</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold">تحدث مع «نسيم» رفيقك النفسي الهادئ</h3>
                <p className="text-xs sm:text-sm text-[#D7E6DC] leading-relaxed max-w-xl">
                  هل تحتاج إلى عوامل تهدئة، مساحة تفريغ، أو إجابات توعوية حول مشاعرك؟ «نسيم» هنا دائماً لدعمك بكل دفء وخصوصية.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCompanionInitialEgo('balanced');
                  setCompanionInitialPrompt('');
                  setShowCompanionModal(true);
                }}
                className="min-h-[48px] px-6 py-3 bg-white text-[#355C4A] hover:bg-[#F7F3EA] rounded-2xl text-sm font-bold shadow transition-colors shrink-0 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#355C4A]" />
                <span>ابدأ الحديث مع نسيم</span>
              </button>
            </section>

            {/* 4 Main Cards (PDF Page 7) */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={openExploreLibrary}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] hover:border-[#355C4A] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-right space-y-3 transition-colors group"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#8FAF9A]/25 dark:bg-[#355C4A]/40 text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#26332D] dark:text-white group-hover:text-[#355C4A] dark:group-hover:text-[#A5C3B0]">
                    أفهم نفسي
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1 leading-relaxed">
                    مواضيع توعوية وأدوات عملية لتفهم مشاعرك وطاقتك بهدوء.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('support')}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] hover:border-[#355C4A] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-right space-y-3 transition-colors group"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#E8DDCC]/70 dark:bg-[#24302A] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#26332D] dark:text-white group-hover:text-[#355C4A] dark:group-hover:text-[#A5C3B0]">
                    محتاج أتكلم
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1 leading-relaxed">
                    اطلب الاستماع أو التوجيه وأرسل رسالتك براحتك ({data.supportRequests.length} طلبات).
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('assessments')}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] hover:border-[#355C4A] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-right space-y-3 transition-colors group"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#8FAF9A]/25 dark:bg-[#355C4A]/40 text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#26332D] dark:text-white group-hover:text-[#355C4A] dark:group-hover:text-[#A5C3B0]">
                    قيّم حالتك
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1 leading-relaxed">
                    أسئلة قصيرة تساعدك تلاحظ حالتك النفسية بشكل عام دون تشخيص.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('relaxation')}
                className="bg-[#355C4A] hover:bg-[#2A4A3B] rounded-3xl p-6 border border-[#2C4D3E] shadow-sm text-right space-y-3 transition-colors text-[#F7F3EA]"
              >
                <div className="w-11 h-11 rounded-2xl bg-white/15 text-white flex items-center justify-center">
                  <Wind className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">خد نفس</h3>
                  <p className="text-xs text-[#D7E6DC] mt-1 leading-relaxed">
                    تمارين تهدئة وتنفس وجلسات صوتية من دقيقتين إلى 10 دقائق.
                  </p>
                </div>
              </button>
            </section>

            {/* Mindful Brain Games Quick Card */}
            <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center shrink-0">
                  <Brain className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                    ألعاب الذكاء والألعاب النفسية الهادئة
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                    11 لعبة مبدعة تشمل ألعاب الوعي النفسي (مختبر الأفكار، بوصلة الشعور، وبوصلة القيم) بجانب اكتشف الاختلافات، فرز القوارير، شولت، فك الشفرة، سودوكو، والذاكرة.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('games')}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold transition-colors shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Brain className="w-4 h-4" />
                <span>العب وتسلّ الآن</span>
              </button>
            </section>

            {/* Single Mother Support Space Card */}
            <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center shrink-0">
                  <Heart className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                    ركن الأم بمفردها (Single Mother)
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                    موزع طاقة يومي بلا ذنب، بطاقات لتخفيف لوم النفس، عبارات مطمئنة للأبناء، وشبكة دعم خاصة بكِ.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('single_mother')}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold transition-colors shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Heart className="w-4 h-4" />
                <span>افتحي مساحتكِ الآن</span>
              </button>
            </section>

            {/* Other Connected Apps Card */}
            <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                    تطبيقاتي الأخرى (حسابات جوجل المتعددة)
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                    اربطي وعايني تطبيقيكِ الآخرين (الألعاب النفسية و Single Mother) بحساباتك الأخرى في مكان واحد.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('other_apps')}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold transition-colors shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Laptop className="w-4 h-4" />
                <span>إدارة تطبيقاتي</span>
              </button>
            </section>

            {/* Personalized Content Section: "ممكن يهمك" (PDF Page 7) */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
                    <Sprout className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                    <span>ممكن يهمك</span>
                  </h3>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                    مقترحات هادئة بناءً على اهتماماتك، دون أي استنتاجات تشخيصية.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('journey')}
                  className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline flex items-center gap-1"
                >
                  <span>الذهاب إلى رحلتي</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {suggestedContent.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openContentDetails(item.id)}
                    className="bg-[#FDFBF7] dark:bg-[#1B2420] hover:border-[#355C4A] rounded-2xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col justify-between space-y-4 text-right transition-colors group"
                  >
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                        {item.categoryLabel} · {item.duration}
                      </p>
                      <h4 className="text-sm font-bold text-[#26332D] dark:text-white group-hover:text-[#355C4A] dark:group-hover:text-[#A5C3B0]">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1 self-start">
                      <span>اقرأ الموضوع</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* SCREEN 4 & 8: EXPLORE ("أفهم نفسي" — Content Library, Details, Favorites & Tools) */}
        {activeTab === 'explore' && (
          <ContentLibraryView
            items={catalogItems}
            favorites={data.favorites}
            exploreMode={exploreMode}
            selectedContentId={selectedContentId}
            publicShareUrl={publicConfig.publicShareUrl}
            showSpiritualSection={showSpiritualSection}
            onToggleSpiritualSection={handleToggleSpiritualSection}
            onChangeExploreMode={(mode) => {
              setSelectedContentId(null);
              setExploreMode(mode);
            }}
            onSelectContent={setSelectedContentId}
            onToggleFavorite={handleToggleFavorite}
            onOpenSupport={() => setShowNewSupportModal(true)}
            onOpenBreathe={() => setActiveTab('relaxation')}
            onSaveToolNote={handleAddNoteText}
            onTrackShare={(topicId) => trackCampaignFunnelEvent('share_clicked', topicId)}
          />
        )}

        {/* SCREEN 8: MY JOURNEY ("رحلتي" — PDF Section 15) */}
        {activeTab === 'journey' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">رحلتي</h2>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1 tabular-nums">
                  خطوة صغيرة كل يوم ممكن تعمل فرقاً · {data.checkins.length} تسجيل يومي ·{' '}
                  {data.notes.length} ملاحظة
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#E8DDCC]/50 dark:bg-[#1B2420] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33]">
                {[
                  { id: 'timeline', label: `سجل الأيام (${data.checkins.length})` },
                  { id: 'notes', label: `ملاحظاتي (${data.notes.length})` },
                  { id: 'assessments', label: `التقييمات (${data.assessments.length})` },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setJourneySubView(sub.id as typeof journeySubView)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      journeySubView === sub.id
                        ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                        : 'text-[#54635C] dark:text-[#9BB0A5]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            {journeySubView === 'timeline' && (
              <div className="space-y-6">
                <GentleWeeklyDigest
                  checkins={data.checkins}
                  notes={data.notes}
                  onOpenExplore={openExploreLibrary}
                />

                <JourneyVisualCalendar
                  checkins={data.checkins}
                  scheduledRelaxation={data.scheduledRelaxation}
                />

                <MoodTrendChart checkins={data.checkins} />

                {/* Simple Relative Timeline (اليوم — أمس — الثلاثاء...) */}
                <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-[#26332D] dark:text-white">
                      سجل الأيام اليومي
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowCheckinModal(true)}
                      className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline"
                    >
                      + تسجيل يوم جديد
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.checkins.map((item) => {
                      const meta = getMoodMeta(item.moodValue);
                      return (
                        <div
                          key={item.id}
                          className="bg-[#F7F3EA]/70 dark:bg-[#121815] rounded-2xl p-4 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="text-xs tabular-nums">
                              <span className="font-bold text-[#26332D] dark:text-[#E8EDE9]">
                                {formatRelativeArabicDay(item.date)}
                              </span>
                              <span aria-hidden="true"> — </span>
                              <span className={`font-bold ${meta.textColor}`}>{meta.label}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCheckin(item.id)}
                              className="p-1 text-[#7D8C84] hover:text-[#9B3B48] transition-colors"
                              title="حذف السجل"
                              aria-label="حذف السجل"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#7D8C84] tabular-nums">{item.date}</p>
                          {(typeof item.sleepHours === 'number' ||
                            (item.triggers && item.triggers.length > 0)) && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                              {typeof item.sleepHours === 'number' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E7F0EA] dark:bg-[#1E3329]">
                                  <BedDouble className="w-3 h-3" />
                                  <span>النوم: {item.sleepHours} س</span>
                                </span>
                              )}
                              {item.triggers?.map((t) => (
                                <span
                                  key={t}
                                  className="px-2 py-0.5 rounded-lg bg-[#E8DDCC]/70 dark:bg-[#24302A] text-[#54635C] dark:text-[#9BB0A5]"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                          {item.optionalNote && (
                            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33] leading-relaxed">
                              {item.optionalNote}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {journeySubView === 'notes' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newNoteText.trim()) return;
                    handleAddNoteText(newNoteText);
                    setNewNoteText('');
                  }}
                  className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-3"
                >
                  <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                    ملاحظة شخصية جديدة:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="اكتب ما تشعر به الآن بحرية ودون أحكام..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!newNoteText.trim()}
                      className="min-h-[44px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>حفظ الملاحظة</span>
                    </button>
                  </div>
                </form>

                {/* Search & Category Filters */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {NOTE_CATEGORY_FILTERS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setNoteFilter(cat.id)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                          noteFilter === cat.id
                            ? 'bg-[#355C4A] text-white border-[#355C4A]'
                            : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full md:w-64 shrink-0">
                    <Search className="absolute right-3.5 top-3 w-4 h-4 text-[#7D8C84]" />
                    <input
                      type="text"
                      placeholder="بحث في ملاحظاتي..."
                      value={noteSearch}
                      onChange={(e) => setNoteSearch(e.target.value)}
                      className="w-full min-h-[40px] pl-4 pr-10 py-2 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
                    />
                  </div>
                </div>

                {/* Notes List */}
                <div className="space-y-3">
                  {filteredNotes.length === 0 ? (
                    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] text-center text-xs text-[#54635C]">
                      لسه مفيش ملاحظات مطابقة للبحث.
                    </div>
                  ) : (
                    filteredNotes.map((note) => {
                      const cls = classifyNote(note.text);
                      return (
                        <div
                          key={note.id}
                          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs text-[#7D8C84]">
                            <div className="flex items-center gap-2 tabular-nums">
                              <span className="font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
                                {cls.label}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{note.date}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(note.id)}
                              className="p-1.5 text-[#7D8C84] hover:text-[#9B3B48] transition-colors"
                              title="حذف الملاحظة"
                              aria-label="حذف الملاحظة"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-sm text-[#26332D] dark:text-[#E8EDE9] leading-relaxed whitespace-pre-line">
                            {note.text}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {journeySubView === 'assessments' && (
              <div className="space-y-4">
                {data.assessments.map((a) => (
                  <div
                    key={a.id}
                    className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#7D8C84] tabular-nums">
                        <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                          {a.instrumentVersion}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatArabicDate(a.createdAt)}</span>
                      </div>
                      <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">
                        {a.assessmentTitle}
                      </h4>
                      <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                        النتيجة: {a.score} / {a.maxScore} — {a.resultTitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab('assessments')}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] shrink-0"
                    >
                      فهم النتيجة
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SCREEN 5: ASSESSMENTS ("قيّم حالتك") */}
        {activeTab === 'assessments' && (
          <AssessmentsView
            assessments={data.assessments}
            userId={data.user.id}
            publicConfig={publicConfig}
            onSaveAssessment={handleSaveAssessment}
            onNavigateSupport={() => setActiveTab('support')}
            onNavigateBreathe={() => setActiveTab('relaxation')}
          />
        )}

        {/* SCREEN 6: SUPPORT REQUEST ("محتاج أتكلم") */}
        {activeTab === 'support' && (
          <SupportCommunityView
            requests={data.supportRequests}
            currentUserId={data.user.id}
            currentUserName={data.user.name}
            currentUserRole={data.user.role}
            isStaff={staffRole !== 'user'}
            publicConfig={publicConfig}
            selectedRequestId={selectedRequestId}
            onSelectRequest={setSelectedRequestId}
            onSendReply={handleSendSupportReply}
            onChangeStatus={handleChangeSupportStatus}
            onOpenNewModal={() => setShowNewSupportModal(true)}
          />
        )}

        {/* SCREEN 7: TAKE A BREATH ("خد نفس") */}
        {activeTab === 'relaxation' && (
          <SerenityCorner
            innerSafetySummaries={data.innerSafetySummaries || []}
            scheduledRelaxation={data.scheduledRelaxation || []}
            publicConfig={publicConfig}
            showSpiritualSection={showSpiritualSection}
            latestMoodValue={data.checkins[0]?.moodValue}
            onSaveSafetySummary={handleSaveSafetySummary}
            onAddScheduledRelaxation={handleAddScheduledRelaxation}
            onToggleRelaxationToday={handleToggleRelaxationToday}
            onSaveMusicNote={handleSaveMusicNote}
            onRecordPostSessionFeeling={handleRecordPostSessionFeeling}
            onOpenGames={() => setActiveTab('games')}
          />
        )}

        {/* SCREEN: BRAIN GAMES & PUZZLES ("ألعاب الذكاء") */}
        {activeTab === 'games' && (
          <BrainGamesHub
            onSaveReflectionNote={handleAddNoteText}
            onOpenRelaxation={() => setActiveTab('relaxation')}
          />
        )}

        {/* SCREEN: SINGLE MOTHER HUB ("ركن الأم بمفردها") */}
        {activeTab === 'single_mother' && (
          <SingleMotherHub
            onSaveReflectionNote={handleAddNoteText}
            onOpenBreathe={() => setActiveTab('relaxation')}
          />
        )}

        {/* SCREEN: OTHER APPS HUB ("تطبيقاتي الأخرى") */}
        {activeTab === 'other_apps' && (
          <OtherAppsHub
            externalApps={data.externalApps}
            onSaveApp={handleSaveExternalApp}
            onDeleteApp={handleDeleteExternalApp}
            onOpenBuiltInPsychGames={() => setActiveTab('games')}
            onOpenSingleMotherSpace={() => setActiveTab('single_mother')}
          />
        )}

        {/* SCREEN 10: PROFILE ("حسابي") */}
        {activeTab === 'profile' && (
          <ProfilePrivacyView
            data={data}
            isRestoredFromLocal={isRestoredFromLocal}
            authUser={
              authUser
                ? {
                    uid: authUser.uid,
                    email: authUser.email,
                    displayName: authUser.displayName,
                  }
                : null
            }
            staffRole={staffRole}
            cloudBusy={cloudBusy}
            publicConfig={publicConfig}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
            onSyncLocalToCloud={handleSyncLocalToCloud}
            onOpenAdmin={() => setActiveTab('admin')}
            onUpdatePreferences={(prefs) => {
              updateAndPersist((prev) => ({ ...prev, preferences: prefs }));
              if (authUser?.emailVerified) {
                void savePreferencesCloud(authUser.uid, prefs);
              }
            }}
            onImportData={handleImportData}
            onResetToSource={handleResetToSource}
            onNavigateTab={(tab) => {
              if (tab === 'favorites') {
                setSelectedContentId(null);
                setExploreMode('favorites');
                setActiveTab('explore');
              } else {
                setActiveTab(tab);
              }
            }}
            onReplayOnboarding={() => setEntryStage('welcome')}
          />
        )}

        {/* PHASE 3 ADMIN DASHBOARD (RBAC Protected) */}
        {activeTab === 'admin' && authUser && staffRole !== 'user' && (
          <AdminDashboardView
            currentUserUid={authUser.uid}
            currentUserName={authUser.displayName || data.user.name}
            currentUserEmail={authUser.email || data.user.emailOrPhone}
            staffRole={staffRole}
            staffContentItems={staffContentItems}
            staffSupportRequests={staffSupportRequests}
            staffRoles={staffRoles}
            auditLogs={auditLogs}
            campaignEvents={campaignEvents}
            publicConfig={publicConfig}
            launchReadiness={launchReadiness}
          />
        )}

        {/* ABOUT NESMAT AL HAYAT */}
        {activeTab === 'about' && (
          <LandingShowcase
            currentChoices={data.preferences.onboardingChoices}
            publicConfig={publicConfig}
            onUpdateChoices={(choices) => {
              updateAndPersist((prev) => {
                const updatedPrefs = { ...prev.preferences, onboardingChoices: choices };
                if (authUser?.emailVerified) {
                  void savePreferencesCloud(authUser.uid, updatedPrefs);
                }
                return { ...prev, preferences: updatedPrefs };
              });
            }}
            onNavigateApp={(target) => {
              if (target === 'explore') {
                openExploreLibrary();
              } else {
                setActiveTab(target);
              }
            }}
            onTrackShare={() => trackCampaignFunnelEvent('share_clicked')}
          />
        )}
        </Suspense>
      </main>

      {/* QUIET FOOTER */}
      <footer className="no-print border-t border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7]/70 dark:bg-[#1B2420]/70 px-6 py-5 mb-16 lg:mb-0">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#54635C] dark:text-[#9BB0A5]">
          <p>
            نسمة الحياة · التطبيق ليس بديلاً عن الطبيب أو المعالج النفسي، ولا يقوم بالتشخيص الطبي.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className="hover:text-[#355C4A] dark:hover:text-white transition-colors"
            >
              عن نسمة الحياة
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="hover:text-[#355C4A] dark:hover:text-white transition-colors"
            >
              الخصوصية والمساعدة
            </button>
          </div>
        </div>
      </footer>

      {/* PRINTABLE SUMMARY */}
      <PrintableClinicalReport data={data} />

      {/* OFFLINE BANNER */}
      <OfflineIndicator />

      {/* MODAL: NEW MOOD CHECKIN WITH SLEEP, TRIGGERS & NOTE */}
      {showCheckinModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-[#E8DDCC] dark:border-[#2C3A33] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-4">
              <h3 className="text-base font-bold text-[#26332D] dark:text-white">
                إنت عامل إيه النهارده؟
              </h3>
              <button
                type="button"
                onClick={() => setShowCheckinModal(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCheckinModal} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HOME_MOOD_OPTIONS.map(({ key, label, icon: IconComp }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setNewMood(key)}
                    className={`min-h-[56px] p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                      newMood === key
                        ? 'border-[#355C4A] bg-[#8FAF9A]/25 dark:bg-[#355C4A] text-[#26332D] dark:text-white font-bold'
                        : 'border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                    <span className="text-xs">{label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  ساعات النوم الليلة الماضية (اختياري):
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {SLEEP_QUICK_OPTIONS.map((opt) => {
                    const selected = newSleepHours === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setNewSleepHours((prev) => (prev === opt.value ? undefined : opt.value))
                        }
                        className={`min-h-[38px] px-2 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors tabular-nums ${
                          selected
                            ? 'bg-[#355C4A] text-white border-[#355C4A]'
                            : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  عوامل أثرت على يومك (اختياري):
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CHECKIN_TRIGGER_OPTIONS.map((tag) => {
                    const active = newTriggers.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleCheckinTrigger(tag)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-[#355C4A] text-white border-[#355C4A]'
                            : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] mb-2">
                  ملاحظة اختيارية:
                </label>
                <textarea
                  rows={3}
                  placeholder="ممكن تكتب كلمة قصيرة عن يومك..."
                  value={newCheckinNote}
                  onChange={(e) => setNewCheckinNote(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCheckinModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-medium text-[#54635C] dark:text-[#9BB0A5]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                >
                  حفظ في رحلتي
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GLOBAL INSTANT GROUNDING & RELIEF DRAWER */}
      <InstantGroundingDrawer
        isOpen={showGroundingDrawer}
        onClose={() => setShowGroundingDrawer(false)}
        latestSafetyPlan={data.innerSafetySummaries?.[0]}
        publicConfig={publicConfig}
        onOpenSerenitySafety={() => setActiveTab('relaxation')}
        onOpenSupport={() => setShowNewSupportModal(true)}
      />

      {/* MODAL: NEW SUPPORT REQUEST (PDF Sections 12-13) */}
      {showNewSupportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-[#E8DDCC] dark:border-[#2C3A33] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#26332D] dark:text-white">
                  محتاج أتكلم؟
                </h3>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                  مش لازم تعرف تقول كل حاجة. ابدأ بس من اللي حاسس بيه.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewSupportModal(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupportRequest} className="space-y-4">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  ماذا تحتاج؟ (اختيارات متعددة):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {SUPPORT_NEEDS_OPTIONS.map((need) => {
                    const active = newSupportNeeds.includes(need);
                    return (
                      <button
                        key={need}
                        type="button"
                        onClick={() => toggleSupportNeed(need)}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors text-right ${
                          active
                            ? 'bg-[#355C4A] text-white border-[#355C4A]'
                            : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                        }`}
                      >
                        {need}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <label className="font-bold text-[#26332D] dark:text-[#E8EDE9]">الرسالة:</label>
                  <span
                    className={`tabular-nums font-semibold ${
                      wordCount > 500 ? 'text-[#9B3B48]' : 'text-[#7D8C84]'
                    }`}
                  >
                    {wordCount} / 500 كلمة
                  </span>
                </div>
                <textarea
                  rows={5}
                  placeholder="احكيلنا براحتك..."
                  value={newSupportMsg}
                  onChange={(e) => setNewSupportMsg(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
                />
              </div>

              <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5] leading-relaxed bg-[#F7F3EA] dark:bg-[#121815] p-3 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33]">
                سيتم التعامل مع طلبك وفق آلية الدعم المتاحة حالياً وسياسة الخصوصية الخاصة بنسمة الحياة.
              </p>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewSupportModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-medium text-[#54635C] dark:text-[#9BB0A5]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={!newSupportMsg.trim() || wordCount > 500}
                  className="min-h-[44px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                >
                  إرسال طلب المساعدة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCompanionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full">
            <Suspense fallback={<SectionLoadingFallback />}>
              <PsychologicalCompanion
                onClose={() => setShowCompanionModal(false)}
                emergencyHotline={publicConfig.emergencyHotline}
                initialEgoState={companionInitialEgo}
                initialPrompt={companionInitialPrompt}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
