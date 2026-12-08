import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Music,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Volume2,
  Repeat,
  CloudRain,
  Sparkles,
  BookmarkPlus,
  CheckCircle2,
  Headphones,
  ExternalLink,
  WifiOff,
  Radio,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import {
  MUSIC_MOOD_PLAYLISTS,
  MUSIC_TRACKS,
  MusicMoodId,
  MusicTrack,
  TrackCategoryBadge,
} from '../data/musicPlaylists';
import { MusicPlayerHandle, startTherapeuticMusicTrack } from '../utils/musicPlayerEngine';

interface MoodMusicStudioProps {
  latestMoodValue?: string;
  stopSignal?: number;
  onPlaybackStart?: () => void;
  onSaveMusicNote: (piece: string, feeling: string) => void;
  onRecordPostSessionFeeling?: (sessionTitle: string, feeling: string) => void;
  onNotify?: (message: string) => void;
}

const FAVORITES_STORAGE_KEY = 'nesma_music_favorites_v1';

function loadFavoriteTrackIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function resolveSuggestedMood(moodValue?: string): MusicMoodId {
  if (!moodValue) return 'uplift';
  const found = MUSIC_MOOD_PLAYLISTS.find((p) => p.recommendedForMoods.includes(moodValue));
  return found ? found.id : 'calm';
}

export const MoodMusicStudio: React.FC<MoodMusicStudioProps> = ({
  latestMoodValue,
  stopSignal = 0,
  onPlaybackStart,
  onSaveMusicNote,
  onRecordPostSessionFeeling,
  onNotify,
}) => {
  const suggestedMood = useMemo(() => resolveSuggestedMood(latestMoodValue), [latestMoodValue]);
  const [selectedView, setSelectedView] = useState<MusicMoodId | 'favorites' | 'all'>(suggestedMood);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'omar_khairat' | TrackCategoryBadge>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteTrackIds());
  const [currentTrackId, setCurrentTrackId] = useState<string>(() => {
    const first = MUSIC_TRACKS.find((t) => t.moodId === resolveSuggestedMood(latestMoodValue));
    return first?.id || MUSIC_TRACKS[0].id;
  });

  // Playback mode: 'stream' plays real verified YouTube embed; 'offline' plays internal Web Audio synth
  const [playbackMode, setPlaybackMode] = useState<'stream' | 'offline'>('stream');
  const [isStreamActive, setIsStreamActive] = useState(false);

  // Offline Web Audio synth controls
  const [isOfflinePlaying, setIsOfflinePlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [volume, setVolume] = useState(0.55);
  const [ambientLayer, setAmbientLayer] = useState(false);
  const [repeatOne, setRepeatOne] = useState(false);

  // Affirmation index (supports manual flip + gentle auto rotation while playing)
  const [affirmationIdx, setAffirmationIdx] = useState(0);

  // Saved feedback & post-listening feeling
  const [savedToastId, setSavedToastId] = useState<string | null>(null);
  const [postFeelingSaved, setPostFeelingSaved] = useState<string | null>(null);

  const engineRef = useRef<MusicPlayerHandle | null>(null);

  const stopEngine = () => {
    engineRef.current?.stop();
    engineRef.current = null;
  };

  useEffect(() => {
    return () => stopEngine();
  }, []);

  // Pause audio if external preset noise starts in SerenityCorner
  useEffect(() => {
    if (stopSignal > 0) {
      if (isOfflinePlaying) {
        setIsOfflinePlaying(false);
        stopEngine();
      }
      if (isStreamActive) {
        setIsStreamActive(false);
      }
    }
  }, [stopSignal, isOfflinePlaying, isStreamActive]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    engineRef.current?.setAmbientLayer(ambientLayer);
  }, [ambientLayer]);

  const currentTrack: MusicTrack = useMemo(
    () => MUSIC_TRACKS.find((t) => t.id === currentTrackId) || MUSIC_TRACKS[0],
    [currentTrackId]
  );

  const visibleTracks = useMemo(() => {
    let base: MusicTrack[];
    if (selectedView === 'favorites') {
      base = MUSIC_TRACKS.filter((t) => favoriteIds.includes(t.id));
    } else if (selectedView === 'all') {
      base = MUSIC_TRACKS;
    } else {
      base = MUSIC_TRACKS.filter((t) => t.moodId === selectedView);
    }

    if (categoryFilter === 'omar_khairat') {
      base = base.filter((t) => t.artist.includes('عمر خيرت'));
    } else if (categoryFilter !== 'all') {
      base = base.filter((t) => t.categoryBadge === categoryFilter);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.artistSubtitle.toLowerCase().includes(q)
      );
    }

    return base;
  }, [selectedView, favoriteIds, categoryFilter, searchQuery]);

  const activePlaylistMeta = useMemo(() => {
    if (selectedView === 'favorites') {
      return {
        id: 'favorites' as const,
        title: 'مقطوعاتك المفضلة',
        subtitle: 'قائمة التهدئة والتشجيع التي اخترتها بنفسك للوصول السريع في أي وقت.',
        badge: 'اختياراتك الخاصة',
      };
    }
    if (selectedView === 'all') {
      return {
        id: 'all' as const,
        title: `المكتبة الموسيقية الكاملة (${MUSIC_TRACKS.length} عملاً)`,
        subtitle: 'تصفح جميع أعمال عمر خيرت وفيروز وحمزة نمرة وياني والمقطوعات العالمية.',
        badge: 'الكل',
      };
    }
    return MUSIC_MOOD_PLAYLISTS.find((p) => p.id === selectedView) || MUSIC_MOOD_PLAYLISTS[0];
  }, [selectedView]);

  const handleSelectTrack = (track: MusicTrack) => {
    onPlaybackStart?.();
    setCurrentTrackId(track.id);
    setElapsedSec(0);
    setAffirmationIdx(0);
    setPostFeelingSaved(null);

    if (playbackMode === 'stream') {
      stopEngine();
      setIsOfflinePlaying(false);
      setIsStreamActive(true);
    } else {
      setIsStreamActive(false);
      stopEngine();
      engineRef.current = startTherapeuticMusicTrack(track, volume, ambientLayer);
      setIsOfflinePlaying(true);
    }
  };

  const handleSwitchPlaybackMode = (mode: 'stream' | 'offline') => {
    setPlaybackMode(mode);
    if (mode === 'stream') {
      stopEngine();
      setIsOfflinePlaying(false);
    } else {
      setIsStreamActive(false);
    }
  };

  const handleToggleOfflinePlay = () => {
    if (isOfflinePlaying) {
      setIsOfflinePlaying(false);
      stopEngine();
    } else {
      onPlaybackStart?.();
      stopEngine();
      if (elapsedSec >= currentTrack.durationSeconds) {
        setElapsedSec(0);
      }
      engineRef.current = startTherapeuticMusicTrack(currentTrack, volume, ambientLayer);
      setIsOfflinePlaying(true);
    }
  };

  const handleStepTrack = (direction: 1 | -1) => {
    const pool = visibleTracks.length > 0 ? visibleTracks : MUSIC_TRACKS;
    const idx = pool.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = idx === -1 ? 0 : (idx + direction + pool.length) % pool.length;
    handleSelectTrack(pool[nextIdx]);
  };

  // Offline timer
  useEffect(() => {
    if (!isOfflinePlaying) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOfflinePlaying]);

  // Offline auto-advance or loop
  useEffect(() => {
    if (!isOfflinePlaying || elapsedSec < currentTrack.durationSeconds) return;
    if (repeatOne) {
      setElapsedSec(0);
      return;
    }
    const pool = visibleTracks.length > 0 ? visibleTracks : MUSIC_TRACKS;
    const idx = pool.findIndex((t) => t.id === currentTrack.id);
    const nextTrack = pool[(idx + 1) % pool.length];
    if (nextTrack && nextTrack.id !== currentTrack.id) {
      setCurrentTrackId(nextTrack.id);
      setElapsedSec(0);
      setAffirmationIdx(0);
      stopEngine();
      engineRef.current = startTherapeuticMusicTrack(nextTrack, volume, ambientLayer);
      return;
    }
    setIsOfflinePlaying(false);
    stopEngine();
    setElapsedSec(currentTrack.durationSeconds);
  }, [elapsedSec, isOfflinePlaying, currentTrack, repeatOne, visibleTracks, volume, ambientLayer]);

  const toggleFavorite = (trackId: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(trackId);
      const next = exists ? prev.filter((id) => id !== trackId) : [trackId, ...prev];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleSaveCurrentTrackToJourney = (track: MusicTrack) => {
    onSaveMusicNote(`${track.title} — ${track.artist}`, track.defaultFeelingNote);
    setSavedToastId(track.id);
    onNotify?.(`تم حفظ «${track.title}» في سجل رحلتك`);
    window.setTimeout(() => setSavedToastId(null), 2600);
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const affirmations = currentTrack.affirmations;
  const activeAffirmation =
    affirmations.length > 0 ? affirmations[affirmationIdx % affirmations.length] : '';

  const isFav = favoriteIds.includes(currentTrack.id);

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#355C4A] dark:text-[#A5C3B0] text-sm font-extrabold">
            <Headphones className="w-5 h-5" />
            <h3>مكتبة الموسيقى والأغاني الحقيقية حسب المزاج</h3>
          </div>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            {MUSIC_TRACKS.length} مقطوعة وأغنية حقيقية مختارة بعناية: روائع عمر خيرت، فيروز، حمزة نمرة، حمود الخضر، ماهر زين، إيناودي، ياني، وكلاسيكيات عالمية.
          </p>
        </div>

        {/* Stream vs Offline Mode Selector */}
        <div className="inline-flex p-1 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] self-start shrink-0">
          <button
            type="button"
            onClick={() => handleSwitchPlaybackMode('stream')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              playbackMode === 'stream'
                ? 'bg-[#355C4A] text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>الموسيقى والأغاني الأصلية</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchPlaybackMode('offline')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              playbackMode === 'offline'
                ? 'bg-[#355C4A] text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>عزف هادئ بدون إنترنت</span>
          </button>
        </div>
      </div>

      {/* Mood Playlist Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        {MUSIC_MOOD_PLAYLISTS.map((playlist) => {
          const active = selectedView === playlist.id;
          const isSuggested = playlist.id === suggestedMood && latestMoodValue;
          return (
            <button
              key={playlist.id}
              type="button"
              onClick={() => setSelectedView(playlist.id)}
              className={`p-3.5 rounded-2xl border text-right transition-colors flex flex-col justify-between gap-1.5 ${
                active
                  ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                  : 'bg-[#F7F3EA]/75 dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
              }`}
            >
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-lg self-start ${
                  active
                    ? 'bg-white/15 text-white'
                    : 'bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0]'
                }`}
              >
                {isSuggested ? 'مقترح لحالتك الآن' : playlist.badge}
              </span>
              <p className="text-xs font-bold leading-snug">{playlist.title}</p>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSelectedView('all')}
          className={`p-3.5 rounded-2xl border text-right transition-colors flex flex-col justify-between gap-1.5 ${
            selectedView === 'all'
              ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
              : 'bg-[#F7F3EA]/75 dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
          }`}
        >
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg self-start ${
              selectedView === 'all'
                ? 'bg-white/15 text-white'
                : 'bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0]'
            }`}
          >
            {MUSIC_TRACKS.length} عملاً
          </span>
          <p className="text-xs font-bold leading-snug flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5" />
            <span>تصفح المكتبة كاملة</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedView('favorites')}
          className={`p-3.5 rounded-2xl border text-right transition-colors flex flex-col justify-between gap-1.5 ${
            selectedView === 'favorites'
              ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
              : 'bg-[#F7F3EA]/75 dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
          }`}
        >
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg self-start ${
              selectedView === 'favorites'
                ? 'bg-white/15 text-white'
                : 'bg-[#FBF2F0] dark:bg-rose-950/30 text-[#9B3B48] dark:text-rose-300'
            }`}
          >
            {favoriteIds.length} محفوظة
          </span>
          <p className="text-xs font-bold leading-snug flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5" />
            <span>قائمتي المفضلة</span>
          </p>
        </button>
      </div>

      {/* Active Track Player Deck */}
      <div className="rounded-3xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-[#E7F0EA] dark:bg-[#1E3329] text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                {currentTrack.categoryBadge}
              </span>
              <span className="text-[11px] font-semibold text-[#54635C] dark:text-[#9BB0A5]">
                {currentTrack.artist} · {currentTrack.durationLabel}
              </span>
            </div>
            <h4 className="text-lg font-extrabold text-[#26332D] dark:text-white">
              {currentTrack.title}
            </h4>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
              {currentTrack.artistSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavorite(currentTrack.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                isFav
                  ? 'bg-[#FBF2F0] dark:bg-rose-950/30 border-[#E5BFC4] text-[#9B3B48] dark:text-rose-200'
                  : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5]'
              }`}
              aria-label="إضافة إلى المفضلة"
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'في المفضلة' : 'تفضيل'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveCurrentTrackToJourney(currentTrack)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7] dark:bg-[#1B2420] hover:border-[#355C4A] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] inline-flex items-center gap-1.5 transition-colors"
            >
              {savedToastId === currentTrack.id ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>حُفظت في رحلتي</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4" />
                  <span>حفظ في رحلتي</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* STREAM MODE: Real Embedded Audio/Video Player */}
        {playbackMode === 'stream' ? (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#16201B] aspect-video max-h-[340px] w-full flex items-center justify-center">
              {isStreamActive ? (
                <iframe
                  key={currentTrack.youtubeId}
                  src={`https://www.youtube-nocookie.com/embed/${currentTrack.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                  title={`${currentTrack.title} — ${currentTrack.artist}`}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onPlaybackStart?.();
                    setIsStreamActive(true);
                  }}
                  className="relative w-full h-full group flex items-center justify-center focus:outline-none"
                  aria-label={`تشغيل ${currentTrack.title}`}
                >
                  <img
                    src={`https://i.ytimg.com/vi/${currentTrack.youtubeId}/hqdefault.jpg`}
                    alt={`${currentTrack.title} — ${currentTrack.artist}`}
                    className="w-full h-full object-cover opacity-75 group-hover:opacity-90 transition-opacity"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20 flex flex-col items-center justify-center gap-3 p-4">
                    <span className="w-16 h-16 rounded-full bg-[#355C4A] group-hover:bg-[#2A4A3B] text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
                      <Play className="w-7 h-7 fill-current" />
                    </span>
                    <div className="text-center text-white space-y-0.5">
                      <p className="text-sm font-extrabold">
                        اضغط لتشغيل: {currentTrack.title}
                      </p>
                      <p className="text-xs text-white/80">{currentTrack.artist}</p>
                    </div>
                  </div>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepTrack(-1)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7] dark:bg-[#1B2420] text-xs font-bold text-[#26332D] dark:text-white inline-flex items-center gap-1.5 hover:border-[#355C4A]"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>السابق</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepTrack(1)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7] dark:bg-[#1B2420] text-xs font-bold text-[#26332D] dark:text-white inline-flex items-center gap-1.5 hover:border-[#355C4A]"
                >
                  <span>التالي</span>
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
              </div>

              <a
                href={currentTrack.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] bg-[#FDFBF7] dark:bg-[#1B2420] hover:border-[#355C4A] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح على YouTube</span>
              </a>
            </div>
          </div>
        ) : (
          /* OFFLINE MODE: Internal Polyphonic Synth + Ambient Rain */
          <div className="space-y-4 p-4 rounded-2xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33]">
            <div className="space-y-1.5">
              <input
                type="range"
                min={0}
                max={currentTrack.durationSeconds}
                value={elapsedSec}
                onChange={(e) => setElapsedSec(Number(e.target.value))}
                className="w-full accent-[#355C4A] cursor-pointer"
                aria-label="تقدم المقطوعة الداخلية"
              />
              <div className="flex items-center justify-between text-[11px] text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
                <span>{formatDuration(elapsedSec)}</span>
                <span>عزف هادئ مستوحى من لحن المقطوعة (يعمل بدون إنترنت)</span>
                <span>{formatDuration(currentTrack.durationSeconds)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepTrack(-1)}
                  className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-center"
                  aria-label="المقطوعة السابقة"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleOfflinePlay}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  {isOfflinePlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>تشغيل العزف الداخلي</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleStepTrack(1)}
                  className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-center"
                  aria-label="المقطوعة التالية"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAmbientLayer((prev) => !prev)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                    ambientLayer
                      ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] text-[#355C4A] dark:text-[#A5C3B0]'
                      : 'border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5]'
                  }`}
                >
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>همس مطر ونسيم</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRepeatOne((prev) => !prev)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                    repeatOne
                      ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] text-[#355C4A] dark:text-[#A5C3B0]'
                      : 'border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>{repeatOne ? 'تكرار' : 'متواصل'}</span>
                </button>

                <label className="flex items-center gap-1.5 text-xs text-[#54635C] dark:text-[#9BB0A5]">
                  <Volume2 className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-20 accent-[#355C4A]"
                    aria-label="مستوى الصوت الداخلي"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Supportive Affirmation Card with Manual Controls */}
        {activeAffirmation && (
          <div className="p-4 rounded-2xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#C5DACD] dark:border-[#2F4E3F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                  {currentTrack.moodId === 'uplift'
                    ? 'رسالة تشجيعية مصاحبة:'
                    : 'كلمات تهدئة مرافقة:'}
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
                  «{activeAffirmation}»
                </p>
              </div>
            </div>

            {affirmations.length > 1 && (
              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() =>
                    setAffirmationIdx((i) => (i - 1 + affirmations.length) % affirmations.length)
                  }
                  className="p-1.5 rounded-lg border border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] hover:border-[#355C4A]"
                  aria-label="العبارة السابقة"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAffirmationIdx((i) => (i + 1) % affirmations.length)}
                  className="p-1.5 rounded-lg border border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] hover:border-[#355C4A]"
                  aria-label="العبارة التالية"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Post-Listening Check-in (Non-Diagnostic) */}
        {(isStreamActive || isOfflinePlaying || elapsedSec > 0) && onRecordPostSessionFeeling && (
          <div className="pt-3 border-t border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <p className="text-xs font-bold text-[#26332D] dark:text-white">
                بعد الاستماع — كيف تشعر الآن؟
              </p>
              <span className="text-[11px] text-[#7D8C84]">ملاحظة ذاتية وليست تقييماً طبياً.</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['أهدأ وأفضل', 'كما أنا', 'ما زلت متعباً'] as const).map((feeling) => (
                <button
                  key={feeling}
                  type="button"
                  onClick={() => {
                    setPostFeelingSaved(feeling);
                    onRecordPostSessionFeeling(`${currentTrack.title} (${currentTrack.artist})`, feeling);
                    onNotify?.(`تم تسجيل شعورك بعد الاستماع: ${feeling}`);
                  }}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    postFeelingSaved === feeling
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                  }`}
                >
                  {feeling}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Playlist Tracklist + Search & Quick Filter */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#26332D] dark:text-white flex items-center gap-1.5">
              <Music className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>{activePlaylistMeta.title}</span>
            </p>
            <p className="text-[11px] text-[#7D8C84] dark:text-[#9BB0A5] mt-0.5">
              {activePlaylistMeta.subtitle}
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums shrink-0">
            عرض {visibleTracks.length} مقطوعة
          </span>
        </div>

        {/* Search & Artist/Type Chips */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7D8C84] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم المقطوعة أو الفنان (عمر خيرت، فيروز، حمزة نمرة، ياني...)"
              className="w-full min-h-[40px] pr-10 pl-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'omar_khairat', label: 'روائع عمر خيرت' },
                { id: 'أغنية تشجيعية', label: 'أغاني تشجيعية' },
                { id: 'موسيقى عربية', label: 'موسيقى عربية' },
                { id: 'مقطوعة عالمية', label: 'مقطوعات عالمية' },
                { id: 'كلاسيك هادئ', label: 'كلاسيك هادئ' },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setCategoryFilter(chip.id)}
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-[11px] font-bold transition-colors ${
                  categoryFilter === chip.id
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {visibleTracks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-center space-y-2.5 text-xs text-[#7D8C84]">
            <p>
              {selectedView === 'favorites' && !searchQuery && categoryFilter === 'all'
                ? 'لم تضف مقطوعات إلى المفضلة بعد. اضغط على أيقونة القلب بجانب أي مقطوعة لحفظها هنا.'
                : 'لا توجد نتائج مطابقة لهذا البحث في القائمة الحالية.'}
            </p>
            {(searchQuery || categoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setSelectedView('all');
                }}
                className="px-4 py-1.5 rounded-xl bg-[#355C4A] text-white font-bold"
              >
                إظهار جميع المقطوعات
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleTracks.map((track) => {
              const isSelected = track.id === currentTrack.id;
              const isActiveNow =
                isSelected &&
                ((playbackMode === 'stream' && isStreamActive) ||
                  (playbackMode === 'offline' && isOfflinePlaying));
              const fav = favoriteIds.includes(track.id);
              return (
                <div
                  key={track.id}
                  className={`p-3.5 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#E7F0EA]/75 dark:bg-[#1E3329] border-[#355C4A]'
                      : 'bg-[#F7F3EA]/70 dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectTrack(track)}
                    className="flex items-center gap-3 text-right flex-1 min-w-0"
                  >
                    <div className="relative w-14 h-11 rounded-xl overflow-hidden shrink-0 bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33]">
                      <img
                        src={`https://i.ytimg.com/vi/${track.youtubeId}/mqdefault.jpg`}
                        alt={track.title}
                        className="w-full h-full object-cover opacity-85"
                        loading="lazy"
                      />
                      <span
                        className={`absolute inset-0 flex items-center justify-center ${
                          isActiveNow ? 'bg-[#355C4A]/75 text-white' : 'bg-black/35 text-white'
                        }`}
                      >
                        {isActiveNow ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-[#26332D] dark:text-white truncate">
                        {track.title}
                      </p>
                      <p className="text-[11px] font-semibold text-[#355C4A] dark:text-[#A5C3B0] truncate">
                        {track.artist} · {track.categoryBadge}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-semibold text-[#7D8C84] dark:text-[#9BB0A5] tabular-nums">
                      {track.durationLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(track.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        fav
                          ? 'text-[#9B3B48] dark:text-rose-300'
                          : 'text-[#7D8C84] hover:text-[#9B3B48]'
                      }`}
                      aria-label={`تفضيل ${track.title}`}
                    >
                      <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
