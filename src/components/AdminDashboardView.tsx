import React, { useMemo, useState } from 'react';
import {
  Shield,
  FileText,
  MessageSquare,
  Users,
  Activity,
  CheckCircle2,
  Plus,
  Send,
  Archive,
  UploadCloud,
  UserPlus,
  Trash2,
  ClipboardCheck,
  Copy,
  Globe,
  Megaphone,
  Rocket,
  Link2,
  Calendar,
} from 'lucide-react';
import {
  AppPublicConfig,
  AuditLogEntry,
  ContentCategoryId,
  ContentItem,
  ContentType,
  LaunchReadinessChecklist,
  LaunchStage,
  ReviewStatus,
  StaffRoleRecord,
  StaffRoleType,
  SupportRequest,
  SupportStatus,
} from '../types/nesma';
import { CONTENT_CATEGORIES, CONTENT_ITEMS } from '../data/contentLibrary';
import {
  createContentItemCloud,
  deleteStaffRoleCloud,
  saveLaunchReadinessCloud,
  savePublicAppConfigCloud,
  seedBaselineCatalogToFirestore,
  sendSupportMessageCloud,
  transitionContentStatusCloud,
  updateSupportRequestStatusCloud,
  upsertStaffRoleCloud,
  writeAuditLogCloud,
} from '../services/firestoreService';

interface AdminDashboardViewProps {
  currentUserUid: string;
  currentUserName: string;
  currentUserEmail: string;
  staffRole: StaffRoleType;
  staffContentItems: ContentItem[];
  staffSupportRequests: SupportRequest[];
  staffRoles: StaffRoleRecord[];
  auditLogs: AuditLogEntry[];
  publicConfig: AppPublicConfig;
  launchReadiness: LaunchReadinessChecklist;
}

const ROLE_LABELS: Record<StaffRoleType, string> = {
  super_admin: 'المدير العام (Super Admin)',
  content_manager: 'مدير المحتوى (Content Manager)',
  reviewer: 'مراجع / أخصائي (Reviewer)',
  support_supervisor: 'مشرف الدعم (Support Supervisor)',
  support_member: 'عضو فريق الدعم (Support Member)',
  user: 'مستخدم',
};

const WORKFLOW_STATUS_LABELS: Record<ReviewStatus, string> = {
  draft: 'مسودة (Draft)',
  review: 'قيد المراجعة (Review)',
  approved: 'معتمد (Approved)',
  published: 'منشور (Published)',
  archived: 'مؤرشف (Archived)',
};

const SUPPORT_STATUS_OPTIONS: { value: SupportStatus; label: string }[] = [
  { value: 'new', label: 'جديد' },
  { value: 'received', label: 'تم الاستلام' },
  { value: 'under_review', label: 'قيد المراجعة' },
  { value: 'contacted', label: 'تم التواصل' },
  { value: 'referred', label: 'تمت الإحالة' },
  { value: 'closed', label: 'مغلق' },
];

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  currentUserUid,
  currentUserName,
  currentUserEmail,
  staffRole,
  staffContentItems,
  staffSupportRequests,
  staffRoles,
  auditLogs,
  publicConfig,
  launchReadiness,
}) => {
  const canManageContent =
    staffRole === 'super_admin' || staffRole === 'content_manager' || staffRole === 'reviewer';
  const canManageSupport =
    staffRole === 'super_admin' ||
    staffRole === 'support_supervisor' ||
    staffRole === 'support_member';
  const canManageRbac = staffRole === 'super_admin';
  const canViewAudit = staffRole === 'super_admin' || staffRole === 'support_supervisor';

  const defaultSection = canManageContent
    ? 'content'
    : canManageSupport
    ? 'support'
    : 'readiness';

  const [section, setSection] = useState<'content' | 'support' | 'rbac' | 'audit' | 'readiness'>(
    defaultSection
  );
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // New Content Draft Form
  const [showNewContentForm, setShowNewContentForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<ContentCategoryId>('know_myself');
  const [newSubtopic, setNewSubtopic] = useState('الوعي الذاتي');
  const [newType, setNewType] = useState<ContentType>('Article');
  const [newDuration, setNewDuration] = useState('5 دقائق قراءة');
  const [newBodyText, setNewBodyText] = useState('');
  const [submitDirectToReview, setSubmitDirectToReview] = useState(true);
  const [reviewNotesMap, setReviewNotesMap] = useState<Record<string, string>>({});

  // Support triage state
  const [supportStatusFilter, setSupportStatusFilter] = useState<string>('all');
  const [selectedSupportId, setSelectedSupportId] = useState<string | null>(null);
  const [teamReply, setTeamReply] = useState('');

  // RBAC assignment form
  const [staffUidInput, setStaffUidInput] = useState('');
  const [staffEmailInput, setStaffEmailInput] = useState('');
  const [staffNameInput, setStaffNameInput] = useState('');
  const [staffRoleInput, setStaffRoleInput] =
    useState<StaffRoleRecord['role']>('content_manager');

  // Launch & Governance editor state
  const [launchStageDraft, setLaunchStageDraft] = useState<LaunchStage>(publicConfig.launchStage);
  const [dpoEmailDraft, setDpoEmailDraft] = useState(publicConfig.dpoEmail);
  const [supportNoteDraft, setSupportNoteDraft] = useState(publicConfig.supportAvailabilityNote);
  const [emergencyLabelDraft, setEmergencyLabelDraft] = useState(publicConfig.emergencyCountryLabel);
  const [emergencyHotlineDraft, setEmergencyHotlineDraft] = useState(publicConfig.emergencyHotline);
  const [shareUrlDraft, setShareUrlDraft] = useState(publicConfig.publicShareUrl);

  // Public Campaign Deep-Link Builder
  const [campaignDest, setCampaignDest] = useState<string>('tab:relaxation');
  const [campaignChannel, setCampaignChannel] = useState<string>('instagram');

  React.useEffect(() => {
    setLaunchStageDraft(publicConfig.launchStage);
    setDpoEmailDraft(publicConfig.dpoEmail);
    setSupportNoteDraft(publicConfig.supportAvailabilityNote);
    setEmergencyLabelDraft(publicConfig.emergencyCountryLabel);
    setEmergencyHotlineDraft(publicConfig.emergencyHotline);
    setShareUrlDraft(publicConfig.publicShareUrl);
  }, [publicConfig]);

  const flashBanner = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(null), 4000);
  };

  const copyLaunchText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flashBanner(`تم نسخ ${label} بنجاح.`);
    } catch {
      flashBanner('تعذر النسخ التلقائي؛ يمكنك التحديد والنسخ يدوياً.');
    }
  };

  const handleToggleReadinessItem = async (
    key: keyof Omit<LaunchReadinessChecklist, 'id' | 'updatedBy' | 'updatedAt'>
  ) => {
    if (staffRole !== 'super_admin') return;
    setBusy(true);
    try {
      const next = {
        catalogSeeded: launchReadiness.catalogSeeded,
        supportTeamStaffed: launchReadiness.supportTeamStaffed,
        dpoEmailVerified: launchReadiness.dpoEmailVerified,
        hotlineVerified: launchReadiness.hotlineVerified,
        legalPolicyReviewed: launchReadiness.legalPolicyReviewed,
        customDomainAuthorized: launchReadiness.customDomainAuthorized,
        [key]: !launchReadiness[key],
      };
      await saveLaunchReadinessCloud(currentUserUid, next);
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'UPDATE_LAUNCH_READINESS',
        targetCollection: 'app_config',
        targetId: 'readiness',
        details: `تحديث بند الجاهزية (${key}) إلى ${next[key] ? 'مكتمل' : 'قيد الاستكمال'}`,
      });
      flashBanner('تم تحديث قائمة الجاهزية وتسجيلها في سجل التدقيق.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePublicGovernance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (staffRole !== 'super_admin') return;
    setBusy(true);
    try {
      await savePublicAppConfigCloud({
        launchStage: launchStageDraft,
        dpoEmail: dpoEmailDraft.trim(),
        supportAvailabilityNote: supportNoteDraft.trim(),
        emergencyCountryLabel: emergencyLabelDraft.trim(),
        emergencyHotline: emergencyHotlineDraft.trim(),
        publicShareUrl: shareUrlDraft.trim(),
      });
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'UPDATE_PUBLIC_GOVERNANCE',
        targetCollection: 'app_config',
        targetId: 'public',
        details: `تحديث إعدادات النشر (${launchStageDraft}) وبيانات الطوارئ وحماية البيانات`,
      });
      flashBanner('تم حفظ وتعميم إعدادات النشر والطوارئ على كافة شاشات التطبيق.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLaunchStage = async (targetStage: LaunchStage) => {
    if (staffRole !== 'super_admin') return;
    setBusy(true);
    try {
      await savePublicAppConfigCloud({
        launchStage: targetStage,
        dpoEmail: dpoEmailDraft.trim() || publicConfig.dpoEmail,
        supportAvailabilityNote: supportNoteDraft.trim() || publicConfig.supportAvailabilityNote,
        emergencyCountryLabel: emergencyLabelDraft.trim() || publicConfig.emergencyCountryLabel,
        emergencyHotline: emergencyHotlineDraft.trim() || publicConfig.emergencyHotline,
        publicShareUrl: shareUrlDraft.trim() || publicConfig.publicShareUrl,
      });
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: targetStage === 'public' ? 'ACTIVATE_PUBLIC_LAUNCH' : 'SWITCH_TO_BETA_STAGE',
        targetCollection: 'app_config',
        targetId: 'public',
        details:
          targetStage === 'public'
            ? 'تفعيل مرحلة الإطلاق العام الكامل وتعميمها على التطبيق'
            : 'إعادة حالة النشر إلى الإطلاق التجريبي المغلق (Beta)',
      });
      flashBanner(
        targetStage === 'public'
          ? 'تم تفعيل الإطلاق العام للتطبيق بنجاح وتوثيقه في سجل التدقيق.'
          : 'تم تحديث مرحلة الإطلاق إلى الإصدار التجريبي (Beta).'
      );
    } finally {
      setBusy(false);
    }
  };

  const generatedCampaignUrl = useMemo(() => {
    const base = (publicConfig.publicShareUrl || '').replace(/\/+$/, '');
    const params = new URLSearchParams();
    if (campaignDest.startsWith('tab:')) {
      const tabName = campaignDest.slice(4);
      if (tabName !== 'home') params.set('tab', tabName);
    } else if (campaignDest.startsWith('topic:')) {
      params.set('topic', campaignDest.slice(6));
    }
    params.set('utm_source', campaignChannel);
    params.set('utm_medium', campaignChannel === 'qr_print' ? 'offline' : 'social');
    params.set('utm_campaign', 'public_launch');
    const qs = params.toString();
    return qs ? `${base}/?${qs}` : `${base}/`;
  }, [publicConfig.publicShareUrl, campaignDest, campaignChannel]);

  const allAvailableTopics = useMemo(() => {
    const map = new Map<string, { id: string; title: string }>();
    for (const item of CONTENT_ITEMS) {
      map.set(item.id, { id: item.id, title: item.title });
    }
    for (const item of staffContentItems) {
      if (item.reviewStatus === 'published') {
        map.set(item.id, { id: item.id, title: item.title });
      }
    }
    return Array.from(map.values());
  }, [staffContentItems]);

  const selectedCategoryObj = useMemo(
    () => CONTENT_CATEGORIES.find((c) => c.id === newCategory) || CONTENT_CATEGORIES[0],
    [newCategory]
  );

  const handleSeedCatalog = async () => {
    setBusy(true);
    try {
      await seedBaselineCatalogToFirestore(currentUserUid, CONTENT_CATEGORIES, CONTENT_ITEMS);
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'SEED_BASELINE_CATALOG',
        targetCollection: 'content_items',
        targetId: 'baseline_catalog',
        details: `تمت مزامنة ${CONTENT_CATEGORIES.length} أقسام و${CONTENT_ITEMS.length} موضوعاً أساسياً إلى قاعدة البيانات.`,
      });
      flashBanner('تم رفع كتالوج نسمة الحياة الأساسي إلى قاعدة البيانات بنجاح.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim() || !newBodyText.trim()) return;
    setBusy(true);
    try {
      const contentId = `cnt_${Date.now()}`;
      const paragraphs = newBodyText
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean);
      const targetStatus: ReviewStatus = submitDirectToReview ? 'review' : 'draft';
      await createContentItemCloud(currentUserUid, {
        id: contentId,
        title: newTitle.trim(),
        description: newDesc.trim(),
        body: paragraphs.length > 0 ? paragraphs : [newDesc.trim()],
        categoryId: newCategory,
        categoryLabel: selectedCategoryObj.name,
        subtopic: newSubtopic || selectedCategoryObj.subtopics[0] || 'عام',
        contentType: newType,
        duration: newDuration.trim() || '5 دقائق قراءة',
        author: currentUserName,
        reviewer: 'بانتظار مراجعة المختص',
        reviewStatus: targetStatus,
        publishedAt: '',
      });
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'CREATE_CONTENT',
        targetCollection: 'content_items',
        targetId: contentId,
        details: `إنشاء «${newTitle.trim()}» بحالة ${targetStatus}`,
      });
      setNewTitle('');
      setNewDesc('');
      setNewBodyText('');
      setShowNewContentForm(false);
      flashBanner('تم حفظ المحتوى الجديد في مسار العمل.');
    } finally {
      setBusy(false);
    }
  };

  const handleTransitionContent = async (item: ContentItem, nextStatus: ReviewStatus) => {
    setBusy(true);
    try {
      const note = reviewNotesMap[item.id];
      await transitionContentStatusCloud(item.id, nextStatus, currentUserUid, currentUserName, note);
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: `CONTENT_${nextStatus.toUpperCase()}`,
        targetCollection: 'content_items',
        targetId: item.id,
        details: `تحويل «${item.title}» من ${item.reviewStatus} إلى ${nextStatus}`,
      });
      flashBanner(`تم تحديث حالة «${item.title}» إلى ${WORKFLOW_STATUS_LABELS[nextStatus]}.`);
    } finally {
      setBusy(false);
    }
  };

  const filteredSupport = useMemo(() => {
    if (supportStatusFilter === 'all') return staffSupportRequests;
    return staffSupportRequests.filter((r) => r.status === supportStatusFilter);
  }, [staffSupportRequests, supportStatusFilter]);

  const activeSupportRequest =
    filteredSupport.find((r) => r.id === selectedSupportId) || filteredSupport[0] || null;

  const handleStaffUpdateSupportStatus = async (req: SupportRequest, status: SupportStatus) => {
    setBusy(true);
    try {
      await updateSupportRequestStatusCloud(req.id, status, currentUserUid, currentUserName);
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'UPDATE_SUPPORT_STATUS',
        targetCollection: 'support_requests',
        targetId: req.id,
        details: `تحديث حالة الطلب من ${req.status} إلى ${status}`,
      });
      flashBanner(`تم تحديث حالة الطلب ${req.id}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleStaffSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSupportRequest || !teamReply.trim()) return;
    setBusy(true);
    try {
      await sendSupportMessageCloud(
        activeSupportRequest.id,
        currentUserUid,
        currentUserName,
        staffRole,
        teamReply.trim()
      );
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'SEND_SUPPORT_REPLY',
        targetCollection: 'support_requests',
        targetId: activeSupportRequest.id,
        details: 'إرسال رد متابعة من فريق الدعم',
      });
      setTeamReply('');
      flashBanner('تم إرسال الرد وحفظه في سجل الطلب.');
    } finally {
      setBusy(false);
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffUidInput.trim() || !staffEmailInput.trim() || !staffNameInput.trim()) return;
    setBusy(true);
    try {
      await upsertStaffRoleCloud(currentUserUid, {
        uid: staffUidInput.trim(),
        email: staffEmailInput.trim(),
        displayName: staffNameInput.trim(),
        role: staffRoleInput,
        active: true,
      });
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'ASSIGN_STAFF_ROLE',
        targetCollection: 'staff_roles',
        targetId: staffUidInput.trim(),
        details: `تعيين ${staffNameInput.trim()} (${staffEmailInput.trim()}) بدور ${staffRoleInput}`,
      });
      setStaffUidInput('');
      setStaffEmailInput('');
      setStaffNameInput('');
      flashBanner('تم حفظ صلاحية عضو الفريق وتحديث السجل.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStaffActive = async (rec: StaffRoleRecord) => {
    setBusy(true);
    try {
      await upsertStaffRoleCloud(currentUserUid, {
        uid: rec.uid,
        email: rec.email,
        displayName: rec.displayName,
        role: rec.role,
        active: !rec.active,
      });
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: rec.active ? 'SUSPEND_STAFF_ROLE' : 'ACTIVATE_STAFF_ROLE',
        targetCollection: 'staff_roles',
        targetId: rec.uid,
        details: `${rec.active ? 'تعطيل' : 'تفعيل'} صلاحية ${rec.displayName}`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteStaffRole = async (rec: StaffRoleRecord) => {
    setBusy(true);
    try {
      await deleteStaffRoleCloud(rec.uid);
      await writeAuditLogCloud({
        actorUid: currentUserUid,
        actorName: currentUserName,
        actorRole: staffRole,
        action: 'REVOKE_STAFF_ROLE',
        targetCollection: 'staff_roles',
        targetId: rec.uid,
        details: `إزالة صلاحية ${rec.displayName} (${rec.role})`,
      });
      flashBanner('تم سحب الصلاحية من السجل.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Admin Header */}
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
              <Shield className="w-4 h-4" />
              <span>لوحة التحكم والإشراف · {ROLE_LABELS[staffRole]}</span>
            </div>
            <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">
              إدارة نسمة الحياة والحوكمة
            </h2>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
              {currentUserName} · {currentUserEmail} · تطبيق مبدأ أقل صلاحية لازمة (RBAC)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canManageContent && (
              <button
                type="button"
                onClick={() => setSection('content')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                  section === 'content'
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>المحتوى ({staffContentItems.length})</span>
              </button>
            )}
            {canManageSupport && (
              <button
                type="button"
                onClick={() => setSection('support')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                  section === 'support'
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>الدعم ({staffSupportRequests.length})</span>
              </button>
            )}
            {canManageRbac && (
              <button
                type="button"
                onClick={() => setSection('rbac')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                  section === 'rbac'
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>الفريق والصلاحيات</span>
              </button>
            )}
            {canViewAudit && (
              <button
                type="button"
                onClick={() => setSection('audit')}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                  section === 'audit'
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                }`}
              >
                <Activity className="w-4 h-4" />
                <span>سجل التدقيق</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSection('readiness')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                section === 'readiness'
                  ? 'bg-[#355C4A] text-white border-[#355C4A]'
                  : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>خطة الإطلاق العام</span>
            </button>
          </div>
        </div>

        {banner && (
          <div className="p-3 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{banner}</span>
          </div>
        )}
      </div>

      {/* SECTION 1: CONTENT WORKFLOW */}
      {section === 'content' && canManageContent && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#26332D] dark:text-white">
                سير عمل المحتوى (Draft → Review → Approved → Published → Archived)
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                لا يُنشر أي موضوع إلا بعد المراجعة والاعتماد وفق ضوابط المحتوى غير التشخيصي.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(staffRole === 'super_admin' || staffRole === 'content_manager') && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSeedCatalog}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7] dark:bg-[#1B2420] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 hover:border-[#355C4A] disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>مزامنة الكتالوج الأساسي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewContentForm(!showNewContentForm)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>موضوع جديد</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {showNewContentForm && (
            <form
              onSubmit={handleCreateContent}
              className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4"
            >
              <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">
                إنشاء مسودة محتوى توعوي جديدة
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5">عنوان الموضوع</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="مثال: كيف تلاحظ إشارات الإرهاق مبكراً؟"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5">المدة التقديرية</label>
                  <input
                    type="text"
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    placeholder="5 دقائق قراءة"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5">القسم</label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const id = e.target.value as ContentCategoryId;
                      setNewCategory(id);
                      const cat = CONTENT_CATEGORIES.find((c) => c.id === id);
                      if (cat && cat.subtopics.length > 0) {
                        setNewSubtopic(cat.subtopics[0]);
                      }
                    }}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                  >
                    {CONTENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5">الموضوع الفرعي والنوع</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newSubtopic}
                      onChange={(e) => setNewSubtopic(e.target.value)}
                      className="min-h-[42px] px-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                    >
                      {selectedCategoryObj.subtopics.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as ContentType)}
                      className="min-h-[42px] px-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                    >
                      <option value="Article">مقال</option>
                      <option value="Audio">صوتي</option>
                      <option value="Video">فيديو</option>
                      <option value="Short exercise">تمرين قصير</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">ملخص قصير</label>
                <input
                  type="text"
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="وصف هادئ يوضح الفكرة الرئيسية دون تشخيص طبي..."
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">نص الموضوع (كل سطر فقرة)</label>
                <textarea
                  rows={4}
                  required
                  value={newBodyText}
                  onChange={(e) => setNewBodyText(e.target.value)}
                  placeholder="اكتب الفقرات بلغة واضحة وغير تشخيصية..."
                  className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#54635C] dark:text-[#9BB0A5]">
                  <input
                    type="checkbox"
                    checked={submitDirectToReview}
                    onChange={(e) => setSubmitDirectToReview(e.target.checked)}
                    className="w-4 h-4 accent-[#355C4A]"
                  />
                  <span>إرسال مباشرة لقائمة المراجعة (Review)</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewContentForm(false)}
                    className="min-h-[42px] px-4 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[42px] px-5 rounded-xl bg-[#355C4A] text-white text-xs font-bold disabled:opacity-50"
                  >
                    حفظ المحتوى
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {staffContentItems.length === 0 ? (
              <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] text-center space-y-3">
                <p className="text-sm font-bold text-[#26332D] dark:text-white">
                  لا توجد عناصر محفوظة في قاعدة البيانات السحابية بعد
                </p>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                  اضغط «مزامنة الكتالوج الأساسي» لرفع المواضيع والأقسام الثمانية إلى Firestore وبدء إدارتها.
                </p>
              </div>
            ) : (
              staffContentItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                        {item.categoryLabel} · {item.subtopic} ·{' '}
                        {WORKFLOW_STATUS_LABELS[item.reviewStatus]}
                      </p>
                      <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                        {item.description}
                      </p>
                      {item.reviewNotes && (
                        <p className="text-[11px] text-[#8C4A32] dark:text-amber-300">
                          ملاحظة المراجع: {item.reviewNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(staffRole === 'super_admin' || staffRole === 'content_manager') &&
                        item.reviewStatus === 'draft' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleTransitionContent(item, 'review')}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#355C4A] text-white text-xs font-bold"
                          >
                            إرسال للمراجعة
                          </button>
                        )}
                      {(staffRole === 'super_admin' || staffRole === 'reviewer') &&
                        item.reviewStatus === 'review' && (
                          <>
                            <input
                              type="text"
                              placeholder="ملاحظة مراجعة..."
                              value={reviewNotesMap[item.id] || ''}
                              onChange={(e) =>
                                setReviewNotesMap((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              className="min-h-[38px] px-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs w-40"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleTransitionContent(item, 'approved')}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#355C4A] text-white text-xs font-bold"
                            >
                              اعتماد (Approve)
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleTransitionContent(item, 'draft')}
                              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#9B3B48]"
                            >
                              إرجاع للمسودة
                            </button>
                          </>
                        )}
                      {(staffRole === 'super_admin' || staffRole === 'content_manager') &&
                        item.reviewStatus === 'approved' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleTransitionContent(item, 'published')}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#355C4A] text-white text-xs font-bold"
                          >
                            نشر للجمهور (Publish)
                          </button>
                        )}
                      {(staffRole === 'super_admin' || staffRole === 'content_manager') &&
                        item.reviewStatus !== 'archived' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleTransitionContent(item, 'archived')}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#54635C] flex items-center gap-1"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>أرشفة</span>
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: SUPPORT TRIAGE */}
      {section === 'support' && canManageSupport && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSupportStatusFilter('all')}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border ${
                supportStatusFilter === 'all'
                  ? 'bg-[#355C4A] text-white border-[#355C4A]'
                  : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#E8DDCC] dark:border-[#2C3A33]'
              }`}
            >
              الكل ({staffSupportRequests.length})
            </button>
            {SUPPORT_STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSupportStatusFilter(opt.value)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border ${
                  supportStatusFilter === opt.value
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#E8DDCC] dark:border-[#2C3A33]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-4 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
              {filteredSupport.length === 0 ? (
                <p className="text-xs text-[#54635C] text-center py-6">
                  لا توجد طلبات دعم في هذا التصنيف حالياً.
                </p>
              ) : (
                filteredSupport.map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => setSelectedSupportId(req.id)}
                    className={`w-full text-right p-4 rounded-2xl border space-y-1.5 transition-colors ${
                      activeSupportRequest?.id === req.id
                        ? 'border-[#355C4A] bg-[#8FAF9A]/15 dark:bg-[#355C4A]/30'
                        : 'border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#7D8C84]">
                      <span className="font-bold text-[#26332D] dark:text-white">{req.userName}</span>
                      <span>
                        {SUPPORT_STATUS_OPTIONS.find((s) => s.value === req.status)?.label ||
                          req.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] line-clamp-2">
                      {req.message}
                    </p>
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-2 bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
              {activeSupportRequest ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-4">
                    <div>
                      <h4 className="text-base font-extrabold text-[#26332D] dark:text-white">
                        {activeSupportRequest.userName} · {activeSupportRequest.id}
                      </h4>
                      <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                        التواصل: {activeSupportRequest.userContact}
                        {activeSupportRequest.assignedToName
                          ? ` · المسؤول: ${activeSupportRequest.assignedToName}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SUPPORT_STATUS_OPTIONS.map((opt) => {
                        const disabled =
                          activeSupportRequest.status === 'closed' &&
                          staffRole === 'support_member';
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={busy || disabled}
                            onClick={() =>
                              handleStaffUpdateSupportStatus(activeSupportRequest, opt.value)
                            }
                            className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border disabled:opacity-40 ${
                              activeSupportRequest.status === opt.value
                                ? 'bg-[#355C4A] text-white border-[#355C4A]'
                                : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm leading-relaxed">
                    {activeSupportRequest.message}
                  </div>

                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {activeSupportRequest.messages.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-2xl bg-[#E7F0EA]/60 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs space-y-1"
                      >
                        <div className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                          {m.senderName} ({m.senderRole})
                        </div>
                        <p className="text-[#26332D] dark:text-[#E8EDE9]">{m.message}</p>
                      </div>
                    ))}
                  </div>

                  {activeSupportRequest.status !== 'closed' && (
                    <form onSubmit={handleStaffSendReply} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="اكتب رد فريق الدعم..."
                        value={teamReply}
                        onChange={(e) => setTeamReply(e.target.value)}
                        className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy || !teamReply.trim()}
                        className="min-h-[42px] px-4 rounded-xl bg-[#355C4A] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span>إرسال</span>
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#54635C] text-center py-10">
                  اختر طلب دعم للمراجعة والمتابعة.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: RBAC TEAM MANAGEMENT */}
      {section === 'rbac' && canManageRbac && (
        <div className="space-y-5">
          <form
            onSubmit={handleAssignRole}
            className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#355C4A]" />
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                تعيين صلاحية عضو فريق (RBAC)
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Firebase User UID"
                value={staffUidInput}
                onChange={(e) => setStaffUidInput(e.target.value)}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
              />
              <input
                type="email"
                required
                placeholder="البريد الإلكتروني"
                value={staffEmailInput}
                onChange={(e) => setStaffEmailInput(e.target.value)}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
              />
              <input
                type="text"
                required
                placeholder="الاسم الظاهر"
                value={staffNameInput}
                onChange={(e) => setStaffNameInput(e.target.value)}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
              />
              <select
                value={staffRoleInput}
                onChange={(e) =>
                  setStaffRoleInput(e.target.value as StaffRoleRecord['role'])
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
              >
                <option value="content_manager">مدير المحتوى</option>
                <option value="reviewer">مراجع / أخصائي</option>
                <option value="support_supervisor">مشرف الدعم</option>
                <option value="support_member">عضو فريق الدعم</option>
                <option value="super_admin">المدير العام</option>
              </select>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-5 rounded-xl bg-[#355C4A] text-white text-xs font-bold disabled:opacity-50"
              >
                حفظ الصلاحية
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {staffRoles.map((rec) => (
              <div
                key={rec.uid}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-4 border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#26332D] dark:text-white">
                    {rec.displayName} · {ROLE_LABELS[rec.role]}
                  </p>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                    {rec.email} · UID: {rec.uid} · {rec.active ? 'مفعّل' : 'موقوف'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleStaffActive(rec)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold"
                  >
                    {rec.active ? 'إيقاف مؤقت' : 'تفعيل'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteStaffRole(rec)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#9B3B48] flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>سحب</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: IMMUTABLE AUDIT LOGS */}
      {section === 'audit' && canViewAudit && (
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
          <div>
            <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
              سجل التدقيق غير القابل للتعديل (Audit Logs)
            </h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
              يتم توثيق كل تغييرات الصلاحيات واعتماد المحتوى وتحديثات الدعم بشكل دائم غير قابل للحذف.
            </p>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#7D8C84] py-6 text-center">
              لا توجد عمليات مسجلة في سجل التدقيق بعد.
            </p>
          ) : (
            <div className="space-y-2.5">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                      {log.action}
                    </span>{' '}
                    · <span className="font-semibold">{log.actorName}</span> ({log.actorRole})
                    <p className="text-[#54635C] dark:text-[#9BB0A5] mt-0.5">{log.details}</p>
                  </div>
                  <span className="text-[11px] text-[#7D8C84] tabular-nums shrink-0">
                    {new Date(log.createdAt).toLocaleString('ar-EG')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 5: PUBLIC LAUNCH COMMAND CENTER */}
      {section === 'readiness' && (
        <div className="space-y-6">
          {/* A. Public Go-Live Control & Operational Health */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                  <span>مركز قيادة الإطلاق العام لنسمة الحياة</span>
                </h3>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                  متابعة حية لجاهزية التشغيل، تفعيل الإطلاق العام، وتوليد روابط الحملات العميقة.
                </p>
              </div>

              {staffRole === 'super_admin' && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  {publicConfig.launchStage !== 'public' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleLaunchStage('public')}
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                      تفعيل الإطلاق العام الآن
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleLaunchStage('beta')}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#F7F3EA] dark:bg-[#121815] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#355C4A] whitespace-nowrap disabled:opacity-50"
                    >
                      إرجاع للوضع التجريبي (Beta)
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
              <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1">
                <span className="text-[#54635C] dark:text-[#9BB0A5]">حالة النشر</span>
                <p className="text-sm font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                  {publicConfig.launchStage === 'public' ? 'الإطلاق العام نشط' : 'الإصدار التجريبي Beta'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1">
                <span className="text-[#54635C] dark:text-[#9BB0A5]">بنود القسم 36</span>
                <p className="text-sm font-extrabold text-[#26332D] dark:text-white">
                  {
                    [
                      staffContentItems.length > 0 || launchReadiness.catalogSeeded,
                      staffRoles.length > 0 || launchReadiness.supportTeamStaffed,
                      launchReadiness.dpoEmailVerified,
                      launchReadiness.hotlineVerified,
                      launchReadiness.legalPolicyReviewed,
                      launchReadiness.customDomainAuthorized,
                    ].filter(Boolean).length
                  }{' '}
                  / 6 مكتمل
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1">
                <span className="text-[#54635C] dark:text-[#9BB0A5]">مواضيع منشورة بالسحابة</span>
                <p className="text-sm font-extrabold text-[#26332D] dark:text-white">
                  {staffContentItems.filter((c) => c.reviewStatus === 'published').length} /{' '}
                  {staffContentItems.length || CONTENT_ITEMS.length}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1">
                <span className="text-[#54635C] dark:text-[#9BB0A5]">طلبات الدعم المفتوحة</span>
                <p className="text-sm font-extrabold text-[#26332D] dark:text-white">
                  {staffSupportRequests.filter((r) => r.status !== 'closed').length} طلبات
                </p>
              </div>
            </div>
          </div>

          {/* B. Interactive Section 36 Checklist */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                <span>قائمة الجاهزية والالتزام التشغيلي (القسم 36)</span>
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                متابعة حية لاكتمال خطوات الإطلاق الفعلي. تعديل العلامات متاح للمدير العام فقط.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {(
                [
                  {
                    key: 'catalogSeeded',
                    title: 'مزامنة كتالوج المحتوى في السحابة',
                    hint: `عدد المواضيع المرفوعة حالياً: ${staffContentItems.length} موضوعاً`,
                    autoDone: staffContentItems.length > 0,
                  },
                  {
                    key: 'supportTeamStaffed',
                    title: 'تعيين مشرفي وأعضاء فريق الدعم (RBAC)',
                    hint: `الأدوار النشطة المعينة حالياً: ${staffRoles.length}`,
                    autoDone: staffRoles.length > 0,
                  },
                  {
                    key: 'dpoEmailVerified',
                    title: 'اعتماد البريد الرسمي لمسؤول حماية البيانات (DPO)',
                    hint: `الحالي: ${publicConfig.dpoEmail}`,
                    autoDone: false,
                  },
                  {
                    key: 'hotlineVerified',
                    title: 'التحقق من رقم الطوارئ والمساندة حسب بلد الإطلاق',
                    hint: `${publicConfig.emergencyCountryLabel}: ${publicConfig.emergencyHotline}`,
                    autoDone: false,
                  },
                  {
                    key: 'legalPolicyReviewed',
                    title: 'المراجعة القانونية لسياسة الخصوصية وإخلاء المسؤولية',
                    hint: 'وفق القانون 151 لسنة 2020 وضوابط غير تشخيصية',
                    autoDone: false,
                  },
                  {
                    key: 'customDomainAuthorized',
                    title: 'اعتماد النطاق النهائي في Firebase Auth قبل الإعلان العام',
                    hint: `الرابط الحالي: ${publicConfig.publicShareUrl}`,
                    autoDone: false,
                  },
                ] as const
              ).map((item) => {
                const checked = item.autoDone || launchReadiness[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={busy || staffRole !== 'super_admin'}
                    onClick={() => handleToggleReadinessItem(item.key)}
                    className={`text-right p-4 rounded-2xl border transition-colors flex items-start gap-3 ${
                      checked
                        ? 'bg-[#E7F0EA]/70 dark:bg-[#1E3329] border-[#C5DACD] dark:border-[#2F4E3F]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        checked ? 'text-[#355C4A] dark:text-[#A5C3B0]' : 'text-[#9BB0A5]'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#26332D] dark:text-white">{item.title}</p>
                      <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">{item.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* C. Live Public Governance & Emergency Config (Super Admin) */}
          {staffRole === 'super_admin' && (
            <form
              onSubmit={handleSavePublicGovernance}
              className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4"
            >
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                  إعدادات الحوكمة والطوارئ والنشر الحي
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold mb-1.5">مرحلة الإطلاق الحالية</label>
                  <select
                    value={launchStageDraft}
                    onChange={(e) => setLaunchStageDraft(e.target.value as LaunchStage)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                  >
                    <option value="public">الإطلاق العام الكامل (Public Release)</option>
                    <option value="beta">الإطلاق التجريبي المغلق (Beta Soft Launch)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1.5">بريد مسؤول حماية البيانات (DPO)</label>
                  <input
                    type="email"
                    required
                    value={dpoEmailDraft}
                    onChange={(e) => setDpoEmailDraft(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1.5">جهة خط المساندة والطوارئ</label>
                  <input
                    type="text"
                    required
                    value={emergencyLabelDraft}
                    onChange={(e) => setEmergencyLabelDraft(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1.5">رقم خط المساندة الرسمي</label>
                  <input
                    type="text"
                    required
                    value={emergencyHotlineDraft}
                    onChange={(e) => setEmergencyHotlineDraft(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                  />
                </div>
              </div>

              <div className="text-xs space-y-3">
                <div>
                  <label className="block font-bold mb-1.5">رابط المشاركة الرسمي للتطبيق</label>
                  <input
                    type="url"
                    required
                    value={shareUrlDraft}
                    onChange={(e) => setShareUrlDraft(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1.5">تنويه آلية وساعات الدعم في «محتاج أتكلم»</label>
                  <textarea
                    rows={2}
                    required
                    value={supportNoteDraft}
                    onChange={(e) => setSupportNoteDraft(e.target.value)}
                    className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] px-5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold disabled:opacity-50"
                >
                  حفظ وتعميم إعدادات النشر
                </button>
              </div>
            </form>
          )}

          {/* D. Campaign Deep-Link & UTM Builder */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                <span>مولّد الروابط العميقة لحملات الإطلاق العام</span>
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                وجّه الزائر القادم من إعلان أو منشور مباشرةً إلى تمرين التنفس أو مقال محدد أو الفحص الأولي دون عوائق.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold mb-1.5">وجهة الرابط داخل التطبيق</label>
                <select
                  value={campaignDest}
                  onChange={(e) => setCampaignDest(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                >
                  <option value="tab:home">الرئيسية (التسجيل اليومي)</option>
                  <option value="tab:relaxation">خد نفس (تمارين التنفس والتهدئة)</option>
                  <option value="tab:assessments">قيّم حالتك (الفحص الأولي غير التشخيصي)</option>
                  <option value="tab:explore">مكتبة أفهم نفسي الكاملة</option>
                  <option value="tab:support">محتاج أتكلم (تقديم طلب دعم)</option>
                  <option value="tab:about">عن نسمة الحياة (الصفحة التعريفية)</option>
                  {allAvailableTopics.map((topic) => (
                    <option key={topic.id} value={`topic:${topic.id}`}>
                      موضوع: {topic.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1.5">قناة النشر (UTM Source)</label>
                <select
                  value={campaignChannel}
                  onChange={(e) => setCampaignChannel(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                >
                  <option value="instagram">Instagram / Reels</option>
                  <option value="tiktok">TikTok</option>
                  <option value="whatsapp">WhatsApp / مشاركة شخصية</option>
                  <option value="x">X (Twitter)</option>
                  <option value="linkedin">LinkedIn / شراكات</option>
                  <option value="qr_print">مطبوعات ورمز QR</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <code dir="ltr" className="text-[#355C4A] dark:text-[#A5C3B0] break-all font-mono">
                {generatedCampaignUrl}
              </code>
              <button
                type="button"
                onClick={() => copyLaunchText(generatedCampaignUrl, 'رابط الحملة العميق')}
                className="min-h-[38px] px-4 rounded-xl bg-[#355C4A] text-white font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ الرابط</span>
              </button>
            </div>
          </div>

          {/* E. 30-Day Public Rollout Roadmap */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                <span>خارطة تنفيذ الإطلاق العام (الأسابيع 1 – 4)</span>
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                جدول تشغيلي وتسويقي متدرج يوازن بين الانتشار الهادئ والقدرة الفعلية لفريق الدعم.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                {
                  week: 'الأسبوع 1 · الانطلاق العام الهادئ',
                  tasks:
                    'تفعيل حالة الإطلاق العام، نشر الرابط الرسمي في القنوات، وتشجيع أول 100 مستخدم على تثبيت التطبيق ومشاركته بهدوء عبر واتساب.',
                },
                {
                  week: 'الأسبوع 2 · حملة المحتوى المرئي',
                  tasks:
                    'نشر 3 مقاطع Reels/TikTok قصيرة (35 ثانية) بروابط عميقة مباشرة إلى تمرين «خد نفس» ومقالات «فصل المسؤولية الصحية».',
                },
                {
                  week: 'الأسبوع 3 · الشراكات والمجتمع',
                  tasks:
                    'التواصل مع مراكز الإرشاد الجامعي والمبادرات الشبابية عبر خطاب الشراكة الرسمي وتوفير روابط تقييم الحالة والوعي الذاتي.',
                },
                {
                  week: 'الأسبوع 4 · التقييم والتوسع',
                  tasks:
                    'مراجعة طلبات «محتاج أتكلم» وتوزيع ضغط فريق الدعم، اعتماد 4 مواضيع إضافية في لوحة المحتوى، وتجهيز ملفات المتاجر الرسمية.',
                },
              ].map((step) => (
                <div
                  key={step.week}
                  className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1.5"
                >
                  <p className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">{step.week}</p>
                  <p className="text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">{step.tasks}</p>
                </div>
              ))}
            </div>
          </div>

          {/* F. Ready-to-Use Public Launch, ASO & Outreach Kit */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                  <span>حزمة النشر العام والتسويق والشراكات (نسخ بنقرة واحدة)</span>
                </h3>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                  نصوص حملات متوافقة مع الهوية الهادئة وغير التشخيصية، وإقرار المتاجر، وعرض الشراكات.
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyLaunchText(publicConfig.publicShareUrl, 'رابط التطبيق العام')}
                className="min-h-[40px] px-4 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 self-start whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ رابط النشر</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                {
                  title: '1. إعلان الإطلاق العام الرسمي (Instagram / X / LinkedIn)',
                  body: `اليوم نفتح أبواب «نسمة الحياة» للجميع 🌿\nمساحة عربية هادئة للتوعية النفسية والاستكشاف الذاتي بدون مصطلحات معقدة أو أحكام.\n• سجل حالتك اليومية في ثوانٍ\n• تصفح 8 أقسام توعوية موثوقة\n• استخدم أدوات التهدئة وجلسات «خد نفس»\n• اطلب الاستماع والتوجيه وقت الحاجة\nجرّبه الآن مجاناً وثبّته على هاتفك:\n${publicConfig.publicShareUrl}/?utm_source=social&utm_campaign=public_launch`,
                },
                {
                  title: '2. رسالة المشاركة الشخصية الصامتة (WhatsApp / Telegram)',
                  body: `لو يومك مضغوط أو محتاج لحظة تفهم فيها مشاعرك بهدوء، أنصحك بتجربة «نسمة الحياة» 🌿\nتطبيق عربي بسيط مافيهوش تعقيد ولا تشخيص طبي، بس يساعدك ترتب أفكارك وتاخد نفس.\nافتحه مباشرة من هنا:\n${publicConfig.publicShareUrl}/?utm_source=whatsapp&utm_medium=referral`,
                },
                {
                  title: '3. سكريبت Reels / TikTok موجه لتمرين التنفس (35 ثانية)',
                  body: `لما دماغك تفضل تعيد نفس الفكرة بالليل... متطلبش من نفسك تبطل تفكير؛ ادّي جسمك إشارة أمان الأول.\nجرّب تمرين التنفس 4-4-6 لدقيقتين داخل «نسمة الحياة»، مجاناً ومن غير تسجيل حساب.\nالرابط المباشر للتمرين:\n${publicConfig.publicShareUrl}/?tab=relaxation&utm_source=tiktok&utm_campaign=public_launch`,
                },
                {
                  title: '4. خطاب الشراكة للجامعات والمبادرات المجتمعية',
                  body: `تحية طيبة،\nيسعدنا مشاركتكم إطلاق منصة «نسمة الحياة» للتوعية بالصحة النفسية والاستكشاف الذاتي باللغة العربية، والمصممة بضوابط غير تشخيصية وخصوصية عالية (متوافقة مع القانون 151 لسنة 2020).\nيمكن إتاحتها مجاناً لطلابكم وأعضائكم كأداة مساندة للتوعية وتخفيف الضغوط اليومية عبر الرابط:\n${publicConfig.publicShareUrl}/?tab=about&utm_source=partner&utm_campaign=community_outreach`,
                },
                {
                  title: '5. وصف متاجر التطبيقات والكلمات المفتاحية (ASO)',
                  body: `العنوان: نسمة الحياة — مساحة آمنة للتوعية النفسية\nالوصف المختصر: مساحة عربية هادئة لفهم المشاعر، متابعة المزاج اليومي، وتمارين التنفس والتهدئة.\nالكلمات المفتاحية: توعية نفسية، تتبع المزاج، تمارين تنفس، إدارة الضغوط، صحة نفسية عربية، استرخاء، نسمة الحياة.`,
                },
                {
                  title: '6. إقرار متاجر التطبيقات (Google Play / App Store Health Declaration)',
                  body: `تطبيق «نسمة الحياة» هو منصة توعوية للرفاه النفسي والاستكشاف الذاتي العام فقط. لا يقدم التطبيق أي تشخيص طبي أو نفسي، ولا يصف أدوية، ولا يمثل بديلاً عن استشارة الطبيب أو المعالج النفسي المتخصص، ولا يوفر خدمة طوارئ طبية فورية.`,
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <p className="font-bold text-[#26332D] dark:text-white">{card.title}</p>
                    <p className="text-[#54635C] dark:text-[#9BB0A5] leading-relaxed whitespace-pre-line">
                      {card.body}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyLaunchText(card.body, card.title)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7] dark:bg-[#1B2420] text-[#355C4A] dark:text-[#A5C3B0] font-bold flex items-center gap-1.5 self-start whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ النص</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
