import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Bookmark,
  Headphones,
  Share2,
  MessageSquare,
  ArrowRight,
  BookOpen,
  Video,
  Mic,
  CheckSquare,
  Compass,
  Sprout,
  Pause,
  CheckCircle2,
  ShieldCheck,
  Link2,
  ChevronLeft,
  Image as ImageIcon,
  Brain,
} from 'lucide-react';
import { ContentCategoryId, ContentItem, ContentType } from '../types/nesma';
import { CONTENT_CATEGORIES, CONTENT_ITEMS } from '../data/contentLibrary';
import { copySerenityText, downloadSerenityCardImage } from '../utils/shareCard';
import { getPublicOrigin } from '../utils/seoManager';
import { startSoothingAmbientNoise, AmbientNoiseHandle } from '../utils/soothingAudio';
import { WellnessTools } from './WellnessTools';
import { BrainGamesHub } from './BrainGamesHub';

export type ExploreSubMode = 'library' | 'favorites' | 'tools' | 'games';

interface ContentLibraryViewProps {
  items?: ContentItem[];
  favorites: string[];
  exploreMode: ExploreSubMode;
  selectedContentId: string | null;
  publicShareUrl?: string;
  showSpiritualSection?: boolean;
  onToggleSpiritualSection?: (show: boolean) => void;
  onChangeExploreMode: (mode: ExploreSubMode) => void;
  onSelectContent: (id: string | null) => void;
  onToggleFavorite: (contentId: string) => void;
  onOpenSupport: () => void;
  onOpenBreathe: () => void;
  onSaveToolNote: (text: string, moodTag?: string) => void;
  onTrackShare?: (topicId?: string) => void;
}

const CONTENT_TYPE_LABELS: Record<ContentType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  Article: { label: 'مقال (Article)', icon: BookOpen },
  Video: { label: 'فيديو (Video)', icon: Video },
  Audio: { label: 'صوت (Audio)', icon: Mic },
  'Short exercise': { label: 'تمرين قصير (Short exercise)', icon: CheckSquare },
};

export const ContentLibraryView: React.FC<ContentLibraryViewProps> = ({
  items,
  favorites,
  exploreMode,
  selectedContentId,
  publicShareUrl,
  showSpiritualSection: controlledSpiritual,
  onToggleSpiritualSection,
  onChangeExploreMode,
  onSelectContent,
  onToggleFavorite,
  onOpenSupport,
  onOpenBreathe,
  onSaveToolNote,
  onTrackShare,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ContentCategoryId | 'all'>('all');
  const [selectedType, setSelectedType] = useState<ContentType | 'all'>('all');
  const [localSpiritualSection, setLocalSpiritualSection] = useState(true);
  const showSpiritualSection = controlledSpiritual ?? localSpiritualSection;
  const setShowSpiritualSection = (next: boolean) => {
    setLocalSpiritualSection(next);
    if (onToggleSpiritualSection) {
      onToggleSpiritualSection(next);
    }
  };
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Built-in gentle listening state for Content Details "استمع"
  const [isListening, setIsListening] = useState(false);
  const noiseHandleRef = useRef<AmbientNoiseHandle | null>(null);

  const stopAudio = () => {
    noiseHandleRef.current?.stop();
    noiseHandleRef.current = null;
  };

  useEffect(() => {
    return () => stopAudio();
  }, [selectedContentId]);

  const showFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const toggleListenMode = () => {
    if (isListening) {
      setIsListening(false);
      stopAudio();
    } else {
      stopAudio();
      noiseHandleRef.current = startSoothingAmbientNoise(0.28, 350);
      setIsListening(true);
      showFeedback('تم تشغيل خلفية صوتية هادئة أثناء القراءة أو التأمل');
    }
  };

  // Only approved/published items per Section 21 & 38
  const publishedItems = useMemo(
    () =>
      (items && items.length > 0 ? items : CONTENT_ITEMS).filter(
        (item) => item.reviewStatus === 'published' || item.reviewStatus === 'approved'
      ),
    [items]
  );

  const visibleCategories = useMemo(
    () =>
      CONTENT_CATEGORIES.filter(
        (cat) => cat.active && (showSpiritualSection || !cat.isOptional)
      ),
    [showSpiritualSection]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedItems.filter((item) => {
      if (!showSpiritualSection && item.categoryId === 'spirit_soul') return false;
      if (exploreMode === 'favorites' && !favorites.includes(item.id)) return false;
      if (exploreMode === 'library' && selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
        return false;
      }
      if (exploreMode === 'library' && selectedType !== 'all' && item.contentType !== selectedType) {
        return false;
      }
      if (q) {
        const haystack =
          `${item.title} ${item.description} ${item.categoryLabel} ${item.subtopic} ${item.body.join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    publishedItems,
    showSpiritualSection,
    exploreMode,
    favorites,
    selectedCategory,
    selectedType,
    searchQuery,
  ]);

  const activeDetailItem: ContentItem | null = useMemo(
    () => (selectedContentId ? publishedItems.find((i) => i.id === selectedContentId) || null : null),
    [selectedContentId, publishedItems]
  );

  const activeCategoryObj = useMemo(
    () => visibleCategories.find((c) => c.id === selectedCategory) || null,
    [visibleCategories, selectedCategory]
  );

  const relatedTopics = useMemo(() => {
    if (!activeDetailItem) return [];
    const sameCat = publishedItems.filter(
      (i) => i.id !== activeDetailItem.id && i.categoryId === activeDetailItem.categoryId
    );
    const others = publishedItems.filter(
      (i) => i.id !== activeDetailItem.id && i.categoryId !== activeDetailItem.categoryId
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [activeDetailItem, publishedItems]);

  // SCREEN 8: CONTENT DETAILS PAGE (PDF Page 11)
  if (activeDetailItem) {
    const isSaved = favorites.includes(activeDetailItem.id);
    const typeMeta = CONTENT_TYPE_LABELS[activeDetailItem.contentType];
    const TypeIcon = typeMeta.icon;
    const topicOrigin = getPublicOrigin(publicShareUrl);
    const directTopicUrl = `${topicOrigin}/?topic=${encodeURIComponent(activeDetailItem.id)}`;
    const shareableTopicUrl = `${directTopicUrl}&utm_source=web_share&utm_medium=referral`;

    const handleShareTopicLink = async () => {
      onTrackShare?.(activeDetailItem.id);
      const shareText = `${activeDetailItem.title}\n${activeDetailItem.description}`;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: `${activeDetailItem.title} — نسمة الحياة`,
            text: shareText,
            url: shareableTopicUrl,
          });
          showFeedback('تم فتح نافذة مشاركة الموضوع');
          return;
        } catch {
          // Fallback to clipboard copy if native share dismissed or unsupported
        }
      }
      const copied = await copySerenityText(`${shareText}\n${shareableTopicUrl}`);
      if (copied) {
        showFeedback('تم نسخ رابط الموضوع وملخصه للمشاركة');
      }
    };

    const handleCopyDirectLink = async () => {
      onTrackShare?.(activeDetailItem.id);
      try {
        await navigator.clipboard.writeText(shareableTopicUrl);
        showFeedback('تم نسخ الرابط المباشر للموضوع بنجاح');
      } catch {
        const copied = await copySerenityText(shareableTopicUrl);
        if (copied) showFeedback('تم نسخ الرابط المباشر للموضوع');
      }
    };

    const handleDownloadTopicCard = async () => {
      onTrackShare?.(activeDetailItem.id);
      const ok = await downloadSerenityCardImage(
        `نسمة الحياة · ${activeDetailItem.categoryLabel}`,
        activeDetailItem.title
      );
      if (ok) {
        showFeedback('تم تحميل بطاقة الموضوع كصورة جاهزة للمشاركة');
      }
    };

    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
        {/* SEO & UX Breadcrumb Trail */}
        <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-1.5 text-xs text-[#54635C] dark:text-[#9BB0A5]">
          <button
            type="button"
            onClick={() => {
              setIsListening(false);
              stopAudio();
              setSelectedCategory('all');
              onSelectContent(null);
            }}
            className="hover:text-[#355C4A] dark:hover:text-[#A5C3B0] font-semibold"
          >
            أفهم نفسي
          </button>
          <ChevronLeft className="w-3.5 h-3.5 text-[#7D8C84]" />
          <button
            type="button"
            onClick={() => {
              setIsListening(false);
              stopAudio();
              setSelectedCategory(activeDetailItem.categoryId);
              onSelectContent(null);
            }}
            className="hover:text-[#355C4A] dark:hover:text-[#A5C3B0] font-semibold"
          >
            {activeDetailItem.categoryLabel}
          </button>
          <ChevronLeft className="w-3.5 h-3.5 text-[#7D8C84]" />
          <span className="font-bold text-[#26332D] dark:text-white truncate max-w-[220px] sm:max-w-none">
            {activeDetailItem.subtopic}
          </span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setIsListening(false);
              stopAudio();
              onSelectContent(null);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center gap-2 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى مكتبة المحتوى</span>
          </button>

          {actionFeedback && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
              <CheckCircle2 className="w-4 h-4" />
              {actionFeedback}
            </span>
          )}
        </div>

        <article className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-10 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#54635C] dark:text-[#9BB0A5]">
            <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
              {activeDetailItem.categoryLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeDetailItem.subtopic}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <TypeIcon className="w-3.5 h-3.5" />
              {typeMeta.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{activeDetailItem.duration}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] dark:text-white leading-snug text-balance">
            {activeDetailItem.title}
          </h1>

          <p className="text-sm sm:text-base font-medium text-[#54635C] dark:text-[#9BB0A5] leading-relaxed border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-5">
            {activeDetailItem.description}
          </p>

          {/* Action Buttons per PDF Page 11: حفظ / استمع / مشاركة / محتاج أتكلم */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onToggleFavorite(activeDetailItem.id);
                showFeedback(isSaved ? 'تمت الإزالة من المحفوظات' : 'تم الحفظ في المحفوظات');
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition-colors ${
                isSaved
                  ? 'bg-[#355C4A] text-white border-[#355C4A]'
                  : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>{isSaved ? 'محفوظ في المفضلة' : 'حفظ'}</span>
            </button>

            <button
              type="button"
              onClick={toggleListenMode}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition-colors ${
                isListening
                  ? 'bg-[#8FAF9A]/30 border-[#355C4A] text-[#26332D] dark:text-white'
                  : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
              }`}
            >
              {isListening ? <Pause className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
              <span>{isListening ? 'إيقاف الصوت الهادئ' : 'استمع'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareTopicLink}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] flex items-center gap-2 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة الرابط</span>
            </button>

            <button
              type="button"
              onClick={handleCopyDirectLink}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] flex items-center gap-2 transition-colors"
            >
              <Link2 className="w-4 h-4" />
              <span>نسخ الرابط المباشر</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTopicCard}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] flex items-center gap-2 transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
              <span>بطاقة صورة</span>
            </button>

            <button
              type="button"
              onClick={onOpenSupport}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-[#E8DDCC]/70 hover:bg-[#E8DDCC] dark:bg-[#24302A] dark:hover:bg-[#2C3A33] text-[#26332D] dark:text-white flex items-center gap-2 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>محتاج أتكلم</span>
            </button>
          </div>

          {/* Article / Content Body & Verified Video Embed */}
          <div className="space-y-4 text-sm sm:text-base text-[#26332D] dark:text-[#E8EDE9] leading-loose pt-2">
            {activeDetailItem.contentType === 'Video' && activeDetailItem.youtubeId && (
              <div className="aspect-video w-full rounded-2xl overflow-hidden shadow-sm border border-[#E8DDCC] dark:border-[#2C3A33] my-4 bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${activeDetailItem.youtubeId}`}
                  title={activeDetailItem.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
            {activeDetailItem.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          {/* Interactive Exercise Steps if Short Exercise */}
          {activeDetailItem.exerciseSteps && activeDetailItem.exerciseSteps.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
              <h3 className="text-sm font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                خطوات التمرين القصير:
              </h3>
              <div className="space-y-2">
                {activeDetailItem.exerciseSteps.map((step, i) => {
                  const stepKey = `${activeDetailItem.id}_${i}`;
                  const checked = Boolean(completedSteps[stepKey]);
                  return (
                    <label
                      key={stepKey}
                      className="flex items-start gap-3 p-3 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCompletedSteps((prev) => ({ ...prev, [stepKey]: !checked }))
                        }
                        className="mt-0.5 accent-[#355C4A] w-4 h-4 shrink-0"
                      />
                      <span className={checked ? 'line-through text-[#7D8C84]' : ''}>{step}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Link to Interactive Tool or Breathe */}
          {activeDetailItem.recommendedToolNote && (
            <div className="p-4 rounded-2xl bg-[#E7F0EA]/70 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-[#26332D] dark:text-[#E8EDE9]">
                {activeDetailItem.recommendedToolNote}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onSelectContent(null);
                    onChangeExploreMode('tools');
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#355C4A] text-white font-bold"
                >
                  افتح أدوات الوعي
                </button>
                <button
                  type="button"
                  onClick={onOpenBreathe}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#355C4A] text-[#355C4A] dark:text-[#A5C3B0] font-bold"
                >
                  خد نفس
                </button>
              </div>
            </div>
          )}

          {/* Review Metadata & Content Rules Disclaimer (PDF Page 10-11) */}
          <div className="pt-4 border-t border-[#E8DDCC] dark:border-[#2C3A33] space-y-2 text-xs text-[#54635C] dark:text-[#9BB0A5]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1 font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
                <ShieldCheck className="w-4 h-4" />
                {activeDetailItem.reviewer}
              </span>
              <span>إعداد: {activeDetailItem.author}</span>
              <span className="tabular-nums">تاريخ النشر: {activeDetailItem.publishedAt}</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              قواعد المحتوى: هذا المحتوى للتوعية العامة فقط؛ لا يقدم تشخيصاً فردياً، ولا يصف دواءً أو يوقفه، ولا يَعِد بعلاج طبي.
            </p>
          </div>
        </article>

        {/* Related Topics for Internal Discovery & SEO Depth */}
        {relatedTopics.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="text-sm font-extrabold text-[#26332D] dark:text-white">
              مواضيع ذات صلة قد تهمك
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {relatedTopics.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    setIsListening(false);
                    stopAudio();
                    onSelectContent(rel.id);
                    if (typeof window !== 'undefined') {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-4 border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-right space-y-1.5 transition-colors"
                >
                  <p className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                    {rel.categoryLabel} · {rel.subtopic}
                  </p>
                  <h3 className="text-xs font-extrabold text-[#26332D] dark:text-white leading-snug line-clamp-2">
                    {rel.title}
                  </h3>
                  <p className="text-[11px] text-[#7D8C84] tabular-nums">{rel.duration}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header + Sub-mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">
            أفهم نفسي · اكتشف
          </h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            مكتبة محتوى توعوي مراجَع، محفوظاتك، وأدوات الوعي الذاتي غير التشخيصية
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E8DDCC]/60 dark:bg-[#1B2420] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] self-start md:self-auto">
          <button
            type="button"
            onClick={() => onChangeExploreMode('library')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              exploreMode === 'library'
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            مكتبة المحتوى
          </button>
          <button
            type="button"
            onClick={() => onChangeExploreMode('favorites')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              exploreMode === 'favorites'
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span className="tabular-nums">المحفوظات ({favorites.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeExploreMode('tools')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              exploreMode === 'tools'
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>أدوات الوعي</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeExploreMode('games')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              exploreMode === 'games'
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>ألعاب الذكاء</span>
          </button>
        </div>
      </div>

      {/* Mode 3: Interactive Wellness Tools */}
      {exploreMode === 'tools' && <WellnessTools onSaveNote={onSaveToolNote} />}

      {/* Mode 4: Brain Games & Mindful Puzzles */}
      {exploreMode === 'games' && (
        <BrainGamesHub
          onSaveReflectionNote={onSaveToolNote}
          onOpenRelaxation={onOpenBreathe}
        />
      )}

      {/* Mode 1 & 2: Content Library & Favorites */}
      {exploreMode !== 'tools' && exploreMode !== 'games' && (
        <div className="space-y-6">
          {/* Search + Optional Spiritual Toggle (PDF Sections 7 & 28) */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute right-3.5 top-3.5 w-4 h-4 text-[#7D8C84]" />
              <input
                type="text"
                placeholder="ابحث عن موضوع..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] pl-4 pr-10 py-2.5 rounded-2xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
              />
            </div>

            {exploreMode === 'library' && (
              <label className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9] flex items-center gap-2.5 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={showSpiritualSection}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setShowSpiritualSection(checked);
                    if (!checked && selectedCategory === 'spirit_soul') {
                      setSelectedCategory('all');
                    }
                  }}
                  className="accent-[#355C4A] w-4 h-4"
                />
                <span>إظهار قسم «الروح والنفس» (اختياري)</span>
              </label>
            )}
          </div>

          {/* Categories Filter Grid (only in library mode) */}
          {exploreMode === 'library' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                  }`}
                >
                  جميع التصنيفات
                </button>

                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                    }`}
                  >
                    {cat.name}
                    {cat.isOptional ? ' (اختياري)' : ''}
                  </button>
                ))}
              </div>

              {/* Subtopics display when a category is selected */}
              {activeCategoryObj && (
                <div className="p-3.5 rounded-2xl bg-[#E8DDCC]/40 dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                    مواضيع «{activeCategoryObj.name}»:
                  </span>
                  {activeCategoryObj.subtopics.map((topic, idx) => (
                    <React.Fragment key={topic}>
                      {idx > 0 && <span aria-hidden="true" className="text-[#7D8C84]">·</span>}
                      <button
                        type="button"
                        onClick={() => setSearchQuery(topic)}
                        className="hover:underline text-[#26332D] dark:text-[#E8EDE9]"
                      >
                        {topic}
                      </button>
                    </React.Fragment>
                  ))}
                  {activeCategoryObj.isOptional && (
                    <span className="text-[11px] text-[#7D8C84] mr-auto">
                      قسم دعم روحي اختياري منفصل عن التشخيص والعلاج النفسي
                    </span>
                  )}
                </div>
              )}

              {/* Content Types Filter (Article / Video / Audio / Short exercise) */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#7D8C84] font-semibold">نوع المحتوى:</span>
                {(['all', 'Article', 'Video', 'Audio', 'Short exercise'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(t)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg font-semibold border transition-colors ${
                      selectedType === t
                        ? 'bg-[#8FAF9A]/30 border-[#355C4A] text-[#26332D] dark:text-white'
                        : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5]'
                    }`}
                  >
                    {t === 'all' ? 'الكل' : CONTENT_TYPE_LABELS[t].label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Content Cards Grid or Friendly Empty State (PDF Section 30) */}
          {filteredItems.length === 0 ? (
            <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-10 border border-[#E8DDCC] dark:border-[#2C3A33] text-center space-y-3">
              <Sprout className="w-8 h-8 text-[#355C4A] dark:text-[#8FAF9A] mx-auto" />
              <p className="text-sm font-bold text-[#26332D] dark:text-white">
                {exploreMode === 'favorites'
                  ? 'لسه مفيش مواضيع محفوظة في مفضلتك.'
                  : 'لسه بنجهز محتوى جديد ليك'}
              </p>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                {exploreMode === 'favorites'
                  ? 'اضغط على زر «حفظ» في أي موضوع من مكتبة المحتوى ليظهر هنا.'
                  : 'جرب مسح كلمات البحث أو اختيار تصنيف آخر.'}
              </p>
              {(searchQuery || selectedCategory !== 'all' || selectedType !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setSelectedType('all');
                    onChangeExploreMode('library');
                  }}
                  className="min-h-[40px] px-4 py-2 bg-[#355C4A] text-white rounded-xl text-xs font-bold"
                >
                  عرض جميع المواضيع
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const isSaved = favorites.includes(item.id);
                const typeMeta = CONTENT_TYPE_LABELS[item.contentType];
                const TypeIcon = typeMeta.icon;
                return (
                  <div
                    key={item.id}
                    className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A] shadow-sm flex flex-col justify-between space-y-4 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectContent(item.id)}
                      className="text-right space-y-2.5 focus:outline-none group"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#7D8C84]">
                        <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                          {item.categoryLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.subtopic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <TypeIcon className="w-3 h-3" />
                          {item.contentType}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-[#26332D] dark:text-white group-hover:text-[#355C4A] dark:group-hover:text-[#A5C3B0] transition-colors">
                        {item.title}
                      </h3>

                      <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed line-clamp-3">
                        {item.description}
                      </p>
                    </button>

                    <div className="pt-3 border-t border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[11px] text-[#7D8C84] tabular-nums">
                        {item.duration}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold border flex items-center gap-1 transition-colors ${
                            isSaved
                              ? 'bg-[#355C4A] text-white border-[#355C4A]'
                              : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectContent(item.id)}
                          className="min-h-[36px] px-3 py-1 rounded-xl bg-[#8FAF9A]/25 hover:bg-[#8FAF9A]/40 dark:bg-[#24302A] text-[#26332D] dark:text-[#E8EDE9] text-xs font-bold transition-colors"
                        >
                          اقرأ
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
