export type MoodValue = 'exhausted' | 'not_good' | 'fair' | 'unsure' | 'good' | 'calm';

export type SupportStatus =
  | 'new'
  | 'received'
  | 'under_review'
  | 'contacted'
  | 'referred'
  | 'closed';

export type NoteCategory =
  | 'all'
  | 'compass'
  | 'untangle'
  | 'reframe'
  | 'energy'
  | 'translation'
  | 'kitchen'
  | 'music'
  | 'serenity'
  | 'general';

export interface Checkin {
  id: string;
  userId: string;
  moodValue: MoodValue | string;
  date: string;
  optionalNote?: string;
  sleepHours?: number;
  triggers?: string[];
  timestamp: string;
  version?: number;
  updatedAt?: string;
}

export interface Note {
  id: string;
  userId: string;
  text: string;
  date: string;
  moodTag?: string;
  version?: number;
  updatedAt?: string;
}

export interface Assessment {
  id: string;
  userId: string;
  assessmentType: string;
  assessmentTitle: string;
  instrumentVersion: string;
  answers: Record<string, number>;
  score: number;
  maxScore: number;
  resultTitle: string;
  resultText: string;
  recommendation: string;
  createdAt: string;
  safetyFlagTriggered?: boolean;
  version?: number;
  updatedAt?: string;
}

export interface SupportMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  message: string;
  createdAt: string;
}

export interface SupportRequest {
  id: string;
  userId: string;
  userName: string;
  userContact: string;
  requestType: string;
  selectedNeeds?: string[];
  message: string;
  status: SupportStatus | string;
  assignedTo?: string;
  assignedToUid?: string;
  assignedToName?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  messages: SupportMessage[];
}

export interface ScheduledRelaxation {
  id: string;
  title: string;
  durationMinutes: number;
  preferredTime: string;
  completedDates: string[];
}

export interface InnerSafetySummary {
  id: string;
  title: string;
  triggers: string[];
  calmingActions: string[];
  trustedContact: string;
  environmentSafety?: string;
  safePlaces?: string[];
  reasonsForLiving?: string[];
  updatedAt: string;
}

export interface UserPreferences {
  userId: string;
  onboardingChoices: string[];
  notificationPreferences: {
    dailyReminder: boolean;
    newContent: boolean;
    preferredTime: string;
  };
  contentPreferences: string[];
}

export interface UserProfile {
  id: string;
  emailOrPhone: string;
  name: string;
  createdAt: string;
  lastLogin: string;
  consentVersion: string;
  accountStatus: string;
  role: string;
}

export interface UserData {
  exportDate: string;
  disclaimer: string;
  user: UserProfile;
  preferences: UserPreferences;
  checkins: Checkin[];
  notes: Note[];
  assessments: Assessment[];
  supportRequests: SupportRequest[];
  favorites: string[];
  innerSafetySummaries: InnerSafetySummary[];
  scheduledRelaxation: ScheduledRelaxation[];
  externalApps?: ExternalAppRecord[];
}

export interface ExternalAppRecord {
  id: string;
  appName: string;
  accountEmail: string;
  appUrl: string;
  description: string;
  category: string;
  createdAt: string;
}

export type ContentType = 'Article' | 'Video' | 'Audio' | 'Short exercise';

export type ReviewStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived';

export type ContentCategoryId =
  | 'know_myself'
  | 'my_emotions'
  | 'anxiety_stress'
  | 'relationships'
  | 'family'
  | 'work_study'
  | 'rest_energy'
  | 'spirit_soul';

export interface ContentCategory {
  id: ContentCategoryId;
  name: string;
  subtopics: string[];
  order: number;
  active: boolean;
  isOptional?: boolean;
}

export interface ContentItem {
  id: string;
  title: string;
  description: string;
  body: string[];
  categoryId: ContentCategoryId;
  categoryLabel: string;
  subtopic: string;
  contentType: ContentType;
  duration: string;
  author: string;
  reviewer: string;
  reviewStatus: ReviewStatus;
  reviewNotes?: string;
  createdByUid?: string;
  reviewedByUid?: string;
  publishedAt: string;
  updatedAt: string;
  exerciseSteps?: string[];
  recommendedToolNote?: string;
  youtubeId?: string;
}

export type StaffRoleType =
  | 'user'
  | 'super_admin'
  | 'content_manager'
  | 'support_supervisor'
  | 'support_member'
  | 'reviewer';

export interface StaffRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  role: Exclude<StaffRoleType, 'user'>;
  active: boolean;
  assignedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export type LaunchStage = 'beta' | 'public';

export interface AppPublicConfig {
  id: 'public';
  launchStage: LaunchStage;
  dpoEmail: string;
  supportAvailabilityNote: string;
  emergencyCountryLabel: string;
  emergencyHotline: string;
  publicShareUrl: string;
  updatedAt: string;
}

export interface LaunchReadinessChecklist {
  id: 'readiness';
  catalogSeeded: boolean;
  supportTeamStaffed: boolean;
  dpoEmailVerified: boolean;
  hotlineVerified: boolean;
  legalPolicyReviewed: boolean;
  customDomainAuthorized: boolean;
  updatedBy: string;
  updatedAt: string;
}

export type CampaignEventType =
  | 'landing_visit'
  | 'topic_view'
  | 'breathing_started'
  | 'assessment_completed'
  | 'checkin_logged'
  | 'share_clicked'
  | 'account_connected';

export interface CampaignEventRecord {
  id: string;
  sessionKey: string;
  eventType: CampaignEventType;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  landingTarget: string;
  topicId?: string;
  referrerHost: string;
  createdAt: string;
}




