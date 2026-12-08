import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Award, CheckCircle2, Eye, Grid, Play, RotateCcw, Sparkles } from 'lucide-react';
import { shuffleArray } from '../../data/brainGamesData';
import { playGameTone } from '../../utils/gameAudio';

type FocusMode = 'matrix' | 'schulte';
type MatrixPhase = 'TITLE' | 'MEMORIZE' | 'RECALL' | 'WON' | 'RETRY';
type SchultePhase = 'TITLE' | 'PLAYING' | 'WON';

interface FocusArenaGameProps {
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}

const MATRIX_LEVELS = [
  { level: 1, size: 3, targets: 3 },
  { level: 2, size: 3, targets: 4 },
  { level: 3, size: 4, targets: 5 },
  { level: 4, size: 4, targets: 6 },
  { level: 5, size: 4, targets: 7 },
  { level: 6, size: 5, targets: 8 },
  { level: 7, size: 5, targets: 9 },
  { level: 8, size: 5, targets: 10 },
];

export const FocusArenaGame: React.FC<FocusArenaGameProps> = ({ muted, onCompleteGame }) => {
  const [mode, setMode] = useState<FocusMode>('matrix');

  // --- Mode 1: Memory Pattern Matrix ---
  const [matrixIdx, setMatrixIdx] = useState(0);
  const [matrixPhase, setMatrixPhase] = useState<MatrixPhase>('TITLE');
  const [targetCells, setTargetCells] = useState<number[]>([]);
  const [pickedCells, setPickedCells] = useState<number[]>([]);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const memorizeTimerRef = useRef<number | null>(null);

  const activeMatrixCfg = MATRIX_LEVELS[matrixIdx] || MATRIX_LEVELS[0];

  useEffect(() => {
    return () => {
      if (memorizeTimerRef.current !== null) {
        window.clearTimeout(memorizeTimerRef.current);
      }
    };
  }, []);

  const startMatrixLevel = useCallback(
    (idxOverride?: number) => {
      if (memorizeTimerRef.current !== null) {
        window.clearTimeout(memorizeTimerRef.current);
        memorizeTimerRef.current = null;
      }
      const targetIdx = idxOverride ?? matrixIdx;
      const cfg = MATRIX_LEVELS[targetIdx] || MATRIX_LEVELS[0];
      const total = cfg.size * cfg.size;
      const chosen = shuffleArray(Array.from({ length: total }, (_, i) => i)).slice(
        0,
        cfg.targets
      );

      setMatrixIdx(targetIdx);
      setTargetCells(chosen);
      setPickedCells([]);
      setWrongCell(null);
      setMatrixPhase('MEMORIZE');
      playGameTone('tap', muted);

      memorizeTimerRef.current = window.setTimeout(() => {
        setMatrixPhase('RECALL');
        memorizeTimerRef.current = null;
      }, 1900);
    },
    [matrixIdx, muted]
  );

  const handleMatrixCellClick = (cellIdx: number) => {
    if (matrixPhase !== 'RECALL') return;
    if (pickedCells.includes(cellIdx)) return;

    if (targetCells.includes(cellIdx)) {
      const nextPicked = [...pickedCells, cellIdx];
      setPickedCells(nextPicked);

      if (nextPicked.length === targetCells.length) {
        playGameTone('win', muted);
        setMatrixPhase('WON');
        onCompleteGame(
          `مصفوفة التركيز · مستوى ${activeMatrixCfg.level}`,
          `تذكرت ${activeMatrixCfg.targets} مواقع بدقة كاملة`
        );
      } else {
        playGameTone('match', muted);
      }
    } else {
      setWrongCell(cellIdx);
      playGameTone('mismatch', muted);
      setMatrixPhase('RETRY');
    }
  };

  // --- Mode 2: Schulte Focus Table (1..16 or 1..25) ---
  const [schulteSize, setSchulteSize] = useState<4 | 5>(4);
  const [schultePhase, setSchultePhase] = useState<SchultePhase>('TITLE');
  const [schulteGrid, setSchulteGrid] = useState<number[]>([]);
  const [nextExpected, setNextExpected] = useState(1);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [bestSchulteSec, setBestSchulteSec] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const val = Number(window.localStorage.getItem('nesma_schulte_best_4'));
    return Number.isFinite(val) && val > 0 ? val : null;
  });
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const val = Number(window.localStorage.getItem(`nesma_schulte_best_${schulteSize}`));
    setBestSchulteSec(Number.isFinite(val) && val > 0 ? val : null);
  }, [schulteSize]);

  useEffect(() => {
    if (schultePhase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current);
    }, 100);
    return () => window.clearInterval(id);
  }, [schultePhase]);

  const startSchulte = useCallback(
    (sizeOverride?: 4 | 5) => {
      const s = sizeOverride ?? schulteSize;
      const total = s * s;
      setSchulteGrid(shuffleArray(Array.from({ length: total }, (_, i) => i + 1)));
      setNextExpected(1);
      setElapsedMs(0);
      startTimeRef.current = Date.now();
      setSchultePhase('PLAYING');
      playGameTone('tap', muted);
    },
    [muted, schulteSize]
  );

  const handleSchulteTap = (num: number) => {
    if (schultePhase !== 'PLAYING') return;
    const total = schulteSize * schulteSize;
    if (num === nextExpected) {
      if (num === total) {
        const finalSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 100) / 10);
        setElapsedMs(finalSec * 1000);
        setSchultePhase('WON');
        playGameTone('win', muted);

        const storageKey = `nesma_schulte_best_${schulteSize}`;
        if (typeof window !== 'undefined') {
          const prevBest = Number(window.localStorage.getItem(storageKey));
          if (!Number.isFinite(prevBest) || prevBest <= 0 || finalSec < prevBest) {
            window.localStorage.setItem(storageKey, String(finalSec));
            setBestSchulteSec(finalSec);
          }
        }
        onCompleteGame(
          `لوحة شولت للتركيز ${schulteSize}×${schulteSize}`,
          `تتبعت الأرقام حتى ${total} خلال ${finalSec.toFixed(1)} ثانية`
        );
      } else {
        setNextExpected(num + 1);
        playGameTone('place', muted);
      }
    } else {
      playGameTone('mismatch', muted);
    }
  };

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#26332D] dark:text-white">
            تحديات التركيز الفائق والانتباه
          </h3>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
            تمارين ممتعة لتقوية الانتباه البصري وكسر الملل
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E8DDCC]/60 dark:bg-[#121815] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] self-start">
          <button
            type="button"
            onClick={() => setMode('matrix')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              mode === 'matrix'
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>مصفوفة الذاكرة</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('schulte')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              mode === 'schulte'
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>لوحة شولت (1 ← 25)</span>
          </button>
        </div>
      </div>

      {/* MODE 1: MEMORY PATTERN MATRIX */}
      {mode === 'matrix' && (
        <div className="space-y-5">
          {matrixPhase === 'TITLE' ? (
            <div className="space-y-5">
              <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed max-w-2xl">
                ستضيء مجموعة من المربعات لمدة ثانيتين؛ ركّز واحفظ مواقعها ثم اضغط عليها بالذاكرة. مع كل مستوى تزداد الشبكة وعدد المربعات المضيئة!
              </p>
              <div className="flex flex-wrap gap-2">
                {MATRIX_LEVELS.map((lvl, idx) => (
                  <button
                    key={lvl.level}
                    type="button"
                    onClick={() => setMatrixIdx(idx)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors tabular-nums ${
                      matrixIdx === idx
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    المستوى {lvl.level} ({lvl.size}×{lvl.size})
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => startMatrixLevel()}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold inline-flex items-center gap-2"
              >
                <Play className="w-4 h-4" />
                <span>ابدأ المستوى {activeMatrixCfg.level}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-5">
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold tabular-nums">
                <div className="flex items-center gap-3">
                  <span>المستوى {activeMatrixCfg.level}</span>
                  <span className="text-[#7D8C84]" aria-hidden="true">·</span>
                  <span className="text-[#355C4A] dark:text-[#A5C3B0]">
                    {matrixPhase === 'MEMORIZE'
                      ? 'ركّز واحفظ المربعات المضيئة الآن...'
                      : matrixPhase === 'RECALL'
                        ? `تم العثور: ${pickedCells.length} / ${targetCells.length}`
                        : matrixPhase === 'WON'
                          ? 'ممتاز! تذكّر دقيق'
                          : 'محاولة قريبة، جرّب مجدداً'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (memorizeTimerRef.current !== null) {
                        window.clearTimeout(memorizeTimerRef.current);
                      }
                      setMatrixPhase('TITLE');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
                  >
                    المستويات
                  </button>
                  <button
                    type="button"
                    onClick={() => startMatrixLevel()}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#355C4A] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة</span>
                  </button>
                </div>
              </div>

              <div
                className="grid gap-2.5 p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                style={{
                  gridTemplateColumns: `repeat(${activeMatrixCfg.size}, minmax(0, 1fr))`,
                }}
              >
                {Array.from(
                  { length: activeMatrixCfg.size * activeMatrixCfg.size },
                  (_, cellIdx) => {
                    const isTarget = targetCells.includes(cellIdx);
                    const isPicked = pickedCells.includes(cellIdx);
                    const isWrong = wrongCell === cellIdx;
                    const showLit =
                      (matrixPhase === 'MEMORIZE' && isTarget) ||
                      isPicked ||
                      (matrixPhase === 'RETRY' && isTarget);

                    return (
                      <button
                        key={cellIdx}
                        type="button"
                        onClick={() => handleMatrixCellClick(cellIdx)}
                        disabled={matrixPhase !== 'RECALL' || isPicked}
                        aria-label={`مربع ${cellIdx + 1}`}
                        className={`${
                          activeMatrixCfg.size === 5
                            ? 'w-12 h-12 sm:w-14 sm:h-14'
                            : 'w-16 h-16 sm:w-20 sm:h-20'
                        } rounded-2xl border transition-all duration-150 flex items-center justify-center ${
                          isWrong
                            ? 'bg-[#FBF2F0] dark:bg-rose-950/60 border-[#9B3B48] text-[#9B3B48]'
                            : showLit
                              ? 'bg-[#355C4A] border-[#264336] text-white scale-[0.98]'
                              : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                        }`}
                      >
                        {isPicked && <CheckCircle2 className="w-5 h-5" />}
                        {matrixPhase === 'MEMORIZE' && isTarget && <Sparkles className="w-5 h-5" />}
                      </button>
                    );
                  }
                )}
              </div>

              {(matrixPhase === 'WON' || matrixPhase === 'RETRY') && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {matrixPhase === 'WON' && matrixIdx < MATRIX_LEVELS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => startMatrixLevel(matrixIdx + 1)}
                      className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2"
                    >
                      <Award className="w-4 h-4" />
                      <span>المستوى التالي ({activeMatrixCfg.level + 1})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startMatrixLevel()}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#26332D] dark:text-white flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{matrixPhase === 'WON' ? 'إعادة نفس المستوى' : 'حاول مرة أخرى'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: SCHULTE FOCUS TABLE */}
      {mode === 'schulte' && (
        <div className="space-y-5">
          {schultePhase === 'TITLE' ? (
            <div className="space-y-5">
              <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed max-w-2xl">
                لوحة شولت تمرين عالمي لتقوية التركيز وسرعة الملاحظة: ثبّت نظرك على منتصف الشبكة واضغط على الأرقام تصاعدياً من 1 حتى النهاية دون تشتت!
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { size: 4 as const, label: 'شبكة 4×4 (من 1 إلى 16)' },
                  { size: 5 as const, label: 'شبكة 5×5 (من 1 إلى 25)' },
                ].map((opt) => (
                  <button
                    key={opt.size}
                    type="button"
                    onClick={() => setSchulteSize(opt.size)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      schulteSize === opt.size
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
                  {bestSchulteSec !== null
                    ? `أفضل وقت مسجل (${schulteSize}×${schulteSize}): ${bestSchulteSec.toFixed(1)} ثانية`
                    : 'اضغط ابدأ لقياس تركيزك وسرعتك'}
                </span>
                <button
                  type="button"
                  onClick={() => startSchulte()}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>ابدأ التحدي</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-5">
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold tabular-nums">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[#355C4A] dark:text-[#A5C3B0]">
                    {schultePhase === 'WON'
                      ? `مكتمل في ${(elapsedMs / 1000).toFixed(1)} ثانية`
                      : `الرقم المطلوب الآن: ${nextExpected} / ${schulteSize * schulteSize}`}
                  </span>
                  <span className="text-[#7D8C84]" aria-hidden="true">·</span>
                  <span className="text-[#54635C] dark:text-[#9BB0A5]">
                    الوقت: {(elapsedMs / 1000).toFixed(1)} ث
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSchultePhase('TITLE')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
                  >
                    الحجم
                  </button>
                  <button
                    type="button"
                    onClick={() => startSchulte()}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#355C4A] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>جولة جديدة</span>
                  </button>
                </div>
              </div>

              {schultePhase === 'WON' ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
                    <Award className="w-7 h-7" />
                  </div>
                  <h4 className="text-xl font-extrabold text-[#26332D] dark:text-white">
                    تركيز حاد وممتاز!
                  </h4>
                  <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
                    أنهيت شبكة {schulteSize}×{schulteSize} في {(elapsedMs / 1000).toFixed(1)} ثانية
                    {bestSchulteSec !== null ? ` · أفضل رقم: ${bestSchulteSec.toFixed(1)} ث` : ''}
                  </p>
                </div>
              ) : (
                <div
                  dir="ltr"
                  className="grid gap-2 p-3 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
                  style={{
                    gridTemplateColumns: `repeat(${schulteSize}, minmax(0, 1fr))`,
                  }}
                >
                  {schulteGrid.map((num) => {
                    const done = num < nextExpected;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleSchulteTap(num)}
                        disabled={done}
                        className={`${
                          schulteSize === 4
                            ? 'w-14 h-14 sm:w-16 sm:h-16'
                            : 'w-12 h-12 sm:w-14 sm:h-14'
                        } rounded-xl border text-lg sm:text-xl font-extrabold tabular-nums transition-colors select-none ${
                          done
                            ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A]/40 text-[#355C4A] dark:text-[#A5C3B0] opacity-55'
                            : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#E8DDCC] dark:border-[#2C3A33] text-[#26332D] dark:text-white hover:border-[#355C4A]'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
