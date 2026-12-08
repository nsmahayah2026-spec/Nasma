import React, { useState, useCallback, useMemo } from 'react';
import { Award, Layers, Play, Plus, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { shuffleArray } from '../../data/brainGamesData';
import { playGameTone } from '../../utils/gameAudio';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY';

interface TokenDef {
  id: number;
  label: string;
  symbol: string;
  bgClass: string;
  textClass: string;
}

const SORT_TOKENS: TokenDef[] = [
  {
    id: 0,
    label: 'زمردي',
    symbol: '●',
    bgClass: 'bg-[#355C4A] border-[#264336]',
    textClass: 'text-white',
  },
  {
    id: 1,
    label: 'كهرماني',
    symbol: '▲',
    bgClass: 'bg-[#D9822B] border-[#B3661A]',
    textClass: 'text-white',
  },
  {
    id: 2,
    label: 'سماوي',
    symbol: '■',
    bgClass: 'bg-[#3A7CA5] border-[#2A5C7A]',
    textClass: 'text-white',
  },
  {
    id: 3,
    label: 'ياقوتي',
    symbol: '◆',
    bgClass: 'bg-[#B55464] border-[#8D3B49]',
    textClass: 'text-white',
  },
  {
    id: 4,
    label: 'بنفسجي',
    symbol: '★',
    bgClass: 'bg-[#6F5E96] border-[#514273]',
    textClass: 'text-white',
  },
  {
    id: 5,
    label: 'ذهبي',
    symbol: '✚',
    bgClass: 'bg-[#C9A227] border-[#9E7E18]',
    textClass: 'text-[#1E2420]',
  },
  {
    id: 6,
    label: 'تركواز',
    symbol: '✿',
    bgClass: 'bg-[#2A8C82] border-[#1D6961]',
    textClass: 'text-white',
  },
];

const TUBE_CAPACITY = 4;

const SORT_LEVELS = [
  { id: 'easy', label: 'سهل (4 ألوان + أنبوبان فارغان)', colorsCount: 4 },
  { id: 'medium', label: 'متوسط (5 ألوان + أنبوبان فارغان)', colorsCount: 5 },
  { id: 'challenge', label: 'تحدي (7 ألوان + أنبوبان فارغان)', colorsCount: 7 },
] as const;

function isTubeComplete(tube: number[]): boolean {
  return tube.length === TUBE_CAPACITY && tube.every((t) => t === tube[0]);
}

function generateTubesBoard(colorsCount: number): number[][] {
  for (let attempt = 0; attempt < 25; attempt++) {
    const pool: number[] = [];
    for (let c = 0; c < colorsCount; c++) {
      for (let k = 0; k < TUBE_CAPACITY; k++) {
        pool.push(c);
      }
    }
    const shuffled = shuffleArray(pool);
    const tubes: number[][] = [];
    for (let c = 0; c < colorsCount; c++) {
      tubes.push(shuffled.slice(c * TUBE_CAPACITY, (c + 1) * TUBE_CAPACITY));
    }
    // Ensure no tube starts already solved
    if (!tubes.some((t) => isTubeComplete(t))) {
      tubes.push([], []);
      return tubes;
    }
  }
  const fallback: number[][] = Array.from({ length: colorsCount }, () => []);
  for (let k = 0; k < TUBE_CAPACITY; k++) {
    for (let c = 0; c < colorsCount; c++) {
      fallback[(c + k) % colorsCount].push(c);
    }
  }
  fallback.push([], []);
  return fallback;
}

export const SortTubesGame: React.FC<{
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [levelIdx, setLevelIdx] = useState(0);
  const [tubes, setTubes] = useState<number[][]>([]);
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [history, setHistory] = useState<number[][][]>([]);
  const [extraTubeUsed, setExtraTubeUsed] = useState(false);

  const activeLevel = SORT_LEVELS[levelIdx];

  const startRound = useCallback(
    (overrideIdx?: number) => {
      const lvl = SORT_LEVELS[overrideIdx ?? levelIdx];
      setTubes(generateTubesBoard(lvl.colorsCount));
      setSelectedTube(null);
      setMoves(0);
      setHistory([]);
      setExtraTubeUsed(false);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [levelIdx, muted]
  );

  const checkSolved = (nextTubes: number[][]) => {
    return nextTubes.every((tube) => tube.length === 0 || isTubeComplete(tube));
  };

  const handleTubeClick = (idx: number) => {
    if (gameState !== 'PLAYING') return;

    if (selectedTube === null) {
      if (tubes[idx].length === 0) {
        playGameTone('tap', muted);
        return;
      }
      setSelectedTube(idx);
      playGameTone('tap', muted);
      return;
    }

    if (selectedTube === idx) {
      setSelectedTube(null);
      playGameTone('tap', muted);
      return;
    }

    const fromTube = tubes[selectedTube];
    const toTube = tubes[idx];
    const topToken = fromTube[fromTube.length - 1];

    const canPour =
      toTube.length < TUBE_CAPACITY &&
      (toTube.length === 0 || toTube[toTube.length - 1] === topToken);

    if (!canPour) {
      // Allow switching selection smoothly if player taps another non-empty tube
      if (toTube.length > 0 && toTube[toTube.length - 1] !== topToken && toTube.length === TUBE_CAPACITY) {
        setSelectedTube(idx);
        playGameTone('tap', muted);
      } else {
        playGameTone('mismatch', muted);
        setSelectedTube(null);
      }
      return;
    }

    // Move consecutive matching tokens from top of source tube while space allows
    let countToMove = 0;
    for (let i = fromTube.length - 1; i >= 0; i--) {
      if (fromTube[i] === topToken && toTube.length + countToMove < TUBE_CAPACITY) {
        countToMove++;
      } else {
        break;
      }
    }

    const snapshot = tubes.map((t) => [...t]);
    const nextTubes = tubes.map((t, tIdx) => {
      if (tIdx === selectedTube) return t.slice(0, t.length - countToMove);
      if (tIdx === idx) return [...t, ...Array(countToMove).fill(topToken)];
      return [...t];
    });

    setHistory((prev) => [...prev, snapshot]);
    setTubes(nextTubes);
    setSelectedTube(null);
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (checkSolved(nextTubes)) {
      playGameTone('win', muted);
      onCompleteGame(
        'فرز وترتيب القوارير',
        `رتبت ${activeLevel.colorsCount} مجموعات في ${nextMoves} نقلة`
      );
      setGameState('ROUND_SUMMARY');
    } else if (isTubeComplete(nextTubes[idx])) {
      playGameTone('match', muted);
    } else {
      playGameTone('place', muted);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || gameState !== 'PLAYING') return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTubes(prev);
    setSelectedTube(null);
    playGameTone('tap', muted);
  };

  const handleAddExtraTube = () => {
    if (extraTubeUsed || gameState !== 'PLAYING') return;
    setHistory((prev) => [...prev, tubes.map((t) => [...t])]);
    setTubes((prev) => [...prev, []]);
    setExtraTubeUsed(true);
    playGameTone('hint', muted);
  };

  const completedTubesCount = useMemo(
    () => tubes.filter((t) => isTubeComplete(t)).length,
    [tubes]
  );

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            التنظيم الذهني والترتيب المنطقي · ألوان ورموز واضحة
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            فرز وترتيب الأشياء (القوارير الذكية)
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            انقل الكتل الملونة بين القوارير حتى تجتمع كل مجموعة متشابهة في قارورة واحدة. لا يمكنك الوضع إلا فوق رمز مطابق أو في قارورة فارغة.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">اختر مستوى التحدي:</p>
          <div className="flex flex-wrap gap-2">
            {SORT_LEVELS.map((lvl, idx) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setLevelIdx(idx)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                  levelIdx === idx
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ الترتيب</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-[#26332D] dark:text-white tabular-nums">
          <span>النقلات: {moves}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">
            المكتمل: {completedTubesCount} / {activeLevel.colorsCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gameState === 'PLAYING' && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] disabled:opacity-45 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center gap-1"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>تراجع</span>
              </button>
              <button
                type="button"
                onClick={handleAddExtraTube}
                disabled={extraTubeUsed}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] disabled:opacity-45 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{extraTubeUsed ? 'أضيف الأنبوب' : 'أنبوب مساعدة'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
          >
            المستوى
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>جولة جديدة</span>
          </button>
        </div>
      </div>

      {gameState === 'ROUND_SUMMARY' ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xl font-extrabold text-[#26332D] dark:text-white">
              ترتيب متقن وذهن منظم!
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
              فرزت جميع القوارير بنجاح في {moves} نقلة.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>لعب جولة جديدة</span>
            </button>
            {levelIdx < SORT_LEVELS.length - 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = levelIdx + 1;
                  setLevelIdx(next);
                  startRound(next);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#26332D] dark:text-white"
              >
                المستوى الأصعب
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-center text-[#54635C] dark:text-[#9BB0A5]">
            {selectedTube !== null
              ? 'اختر القارورة الهدف لصبّ القطعة العلوية فيها'
              : 'اضغط على أي قارورة لرفع القطعة العلوية ثم اضغط على قارورة أخرى لنقلها'}
          </p>

          <div className="flex flex-wrap items-end justify-center gap-3.5 sm:gap-5 py-4">
            {tubes.map((tube, idx) => {
              const isSelected = selectedTube === idx;
              const complete = isTubeComplete(tube);

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleTubeClick(idx)}
                  aria-label={`قارورة رقم ${idx + 1}`}
                  className={`relative w-16 sm:w-20 h-44 sm:h-48 p-2 rounded-b-3xl rounded-t-xl border-2 flex flex-col-reverse gap-1.5 transition-transform duration-150 ${
                    isSelected
                      ? '-translate-y-2 border-[#355C4A] dark:border-[#A5C3B0] bg-[#E7F0EA]/60 dark:bg-[#1E3329]/70 shadow-md'
                      : complete
                        ? 'border-[#355C4A] bg-[#E7F0EA]/40 dark:bg-[#1E3329]/40'
                        : 'border-[#CBBCA5] dark:border-[#394A41] bg-[#F7F3EA]/80 dark:bg-[#121815] hover:border-[#355C4A]'
                  }`}
                >
                  {tube.map((tokenId, slotIdx) => {
                    const token = SORT_TOKENS[tokenId];
                    const isTop = slotIdx === tube.length - 1;
                    return (
                      <div
                        key={`${idx}-${slotIdx}`}
                        className={`w-full h-8 sm:h-9 rounded-lg border flex items-center justify-center text-sm font-bold transition-transform ${
                          token.bgClass
                        } ${token.textClass} ${isSelected && isTop ? '-translate-y-1 shadow-sm' : ''}`}
                      >
                        <span>{token.symbol}</span>
                      </div>
                    );
                  })}

                  {complete && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#355C4A] text-white flex items-center justify-center text-xs font-bold shadow">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== GAME 7: لغز الترتيب المنزلق (SLIDING TILE SORT) ====================
type SlidingSize = 3 | 4;
type SlidingTheme = 'numbers' | 'journey';

const JOURNEY_LABELS = [
  'بذرة',
  'جذور',
  'برعم',
  'ساق',
  'ورقة',
  'نسمة',
  'زهرة',
  'ثمرة',
  'شمس',
  'غيمة',
  'قطرة',
  'نهر',
  'قمر',
  'نجمة',
  'سلام',
];

function createSolvableSlidingBoard(size: SlidingSize): number[] {
  const total = size * size;
  // Solved state: [1, 2, ..., total - 1, 0] where 0 is empty slot
  const board = Array.from({ length: total }, (_, idx) => (idx === total - 1 ? 0 : idx + 1));
  let blankIdx = total - 1;
  let lastBlankIdx = -1;
  const steps = size === 3 ? 90 : 180;

  for (let s = 0; s < steps; s++) {
    const r = Math.floor(blankIdx / size);
    const c = blankIdx % size;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push((r - 1) * size + c);
    if (r < size - 1) neighbors.push((r + 1) * size + c);
    if (c > 0) neighbors.push(r * size + (c - 1));
    if (c < size - 1) neighbors.push(r * size + (c + 1));

    const filtered = neighbors.filter((n) => n !== lastBlankIdx);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] ?? neighbors[0];
    [board[blankIdx], board[chosen]] = [board[chosen], board[blankIdx]];
    lastBlankIdx = blankIdx;
    blankIdx = chosen;
  }

  // Ensure it's not accidentally solved
  const isSolved = board.every((v, idx) => (idx === total - 1 ? v === 0 : v === idx + 1));
  if (isSolved) {
    return createSolvableSlidingBoard(size);
  }
  return board;
}

export const SlidingSortGame: React.FC<{
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [size, setSize] = useState<SlidingSize>(3);
  const [theme, setTheme] = useState<SlidingTheme>('numbers');
  const [board, setBoard] = useState<number[]>(() => createSolvableSlidingBoard(3));
  const [moves, setMoves] = useState(0);

  const startRound = useCallback(
    (overrideSize?: SlidingSize) => {
      const targetSize = overrideSize ?? size;
      setBoard(createSolvableSlidingBoard(targetSize));
      setMoves(0);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [muted, size]
  );

  const correctCount = useMemo(
    () =>
      board.reduce((acc, val, idx) => {
        if (val !== 0 && val === idx + 1) return acc + 1;
        return acc;
      }, 0),
    [board]
  );

  const handleTileClick = (clickedIdx: number) => {
    if (gameState !== 'PLAYING') return;
    const blankIdx = board.indexOf(0);
    if (clickedIdx === blankIdx) return;

    const r1 = Math.floor(clickedIdx / size);
    const c1 = clickedIdx % size;
    const r2 = Math.floor(blankIdx / size);
    const c2 = blankIdx % size;

    if (r1 !== r2 && c1 !== c2) {
      playGameTone('tap', muted);
      return;
    }

    // Slide single or multi-tile row/col toward blankIdx
    const nextBoard = [...board];
    if (r1 === r2) {
      const step = c1 < c2 ? -1 : 1;
      for (let c = c2; c !== c1; c += step) {
        nextBoard[r1 * size + c] = nextBoard[r1 * size + (c + step)];
      }
      nextBoard[clickedIdx] = 0;
    } else {
      const step = r1 < r2 ? -1 : 1;
      for (let r = r2; r !== r1; r += step) {
        nextBoard[r * size + c1] = nextBoard[(r + step) * size + c1];
      }
      nextBoard[clickedIdx] = 0;
    }

    const nextMoves = moves + 1;
    setBoard(nextBoard);
    setMoves(nextMoves);

    const total = size * size;
    const solved = nextBoard.every((v, idx) => (idx === total - 1 ? v === 0 : v === idx + 1));

    if (solved) {
      playGameTone('win', muted);
      onCompleteGame(
        `الترتيب المنزلق ${size}×${size}`,
        `رتبت اللوحة بالكامل في ${nextMoves} حركة`
      );
      setGameState('ROUND_SUMMARY');
    } else {
      playGameTone('place', muted);
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            التخطيط المكاني وترتيب التسلسل · قابلة للحل 100%
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            لغز الترتيب المنزلق
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            حرّك البلاطات نحو الفراغ لترتيب الأرقام أو مراحل الطبيعة بالترتيب الصحيح من اليسار لليمين. يمكنك الضغط على أي قطعة في نفس صف أو عمود الفراغ لتحريكها!
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">حجم اللوحة:</p>
            <div className="flex flex-wrap gap-2">
              {[
                { val: 3 as const, label: '3×3 (8 قطع · سريع)' },
                { val: 4 as const, label: '4×4 (15 قطعة · كلاسيك)' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setSize(opt.val)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    size === opt.val
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">محتوى البلاطات:</p>
            <div className="flex flex-wrap gap-2">
              {[
                { val: 'numbers' as const, label: 'ترتيب الأرقام' },
                { val: 'journey' as const, label: 'كلمات الطبيعة المرَقّمة' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setTheme(opt.val)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    theme === opt.val
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ الترتيب</span>
          </button>
        </div>
      </div>
    );
  }

  const totalTiles = size * size - 1;

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-[#26332D] dark:text-white tabular-nums">
          <span>الحركات: {moves}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">
            في مكانها الصحيح: {correctCount} / {totalTiles}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
          >
            الإعدادات
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>خلط جديد</span>
          </button>
        </div>
      </div>

      {gameState === 'ROUND_SUMMARY' ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xl font-extrabold text-[#26332D] dark:text-white">
              إنجاز رائع! اللوحة مرتبة بالكامل
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
              أكملت ترتيب {size}×{size} خلال {moves} حركة.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>لعب جولة جديدة</span>
            </button>
            {size === 3 && (
              <button
                type="button"
                onClick={() => {
                  setSize(4);
                  startRound(4);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#26332D] dark:text-white"
              >
                جرّب 4×4
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-3">
          <div
            dir="ltr"
            className="grid gap-2 p-3 rounded-2xl bg-[#E8DDCC]/70 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]"
            style={{
              gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            }}
          >
            {board.map((val, idx) => {
              if (val === 0) {
                return (
                  <div
                    key="blank"
                    className={`${
                      size === 3 ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-16 h-16 sm:w-20 sm:h-20'
                    } rounded-xl border border-dashed border-[#C5B9A5] dark:border-[#2C3A33] flex items-center justify-center`}
                  >
                    <Sparkles className="w-4 h-4 text-[#9BA8A1] opacity-40" />
                  </div>
                );
              }
              const isCorrectSpot = val === idx + 1;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleTileClick(idx)}
                  className={`${
                    size === 3 ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-16 h-16 sm:w-20 sm:h-20'
                  } rounded-xl border font-extrabold flex flex-col items-center justify-center transition-transform active:scale-95 select-none ${
                    isCorrectSpot
                      ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] text-[#355C4A] dark:text-[#A5C3B0]'
                      : 'bg-[#FDFBF7] dark:bg-[#1B2420] border-[#D6C8B2] dark:border-[#2C3A33] text-[#26332D] dark:text-white hover:border-[#355C4A]'
                  }`}
                >
                  <span className="text-xl sm:text-2xl tabular-nums leading-none">{val}</span>
                  {theme === 'journey' && (
                    <span className="text-[11px] font-bold mt-1 opacity-85">
                      {JOURNEY_LABELS[val - 1]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#355C4A] dark:text-[#A5C3B0]" />
            <span>القطع الخضراء في مكانها النهائي الصحيح</span>
          </p>
        </div>
      )}
    </div>
  );
};
