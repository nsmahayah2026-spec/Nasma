import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Brain,
  Grid3X3,
  Search,
  KeyRound,
  RotateCcw,
  Volume2,
  VolumeX,
  Lightbulb,
  Undo2,
  Eraser,
  CheckCircle2,
  Award,
  Sparkles,
  Sun,
  Moon,
  Leaf,
  Star,
  Cloud,
  Flower2,
  Waves,
  Droplets,
  Compass,
  Feather,
  Delete,
  Play,
  AlertTriangle,
  ArrowLeft,
  Eye,
  FlaskConical,
  LayoutGrid,
  Zap,
  HeartHandshake,
} from 'lucide-react';
import {
  CODE_BREAKER_CONFIGS,
  CodeBreakerLevel,
  evaluateCodeGuess,
  GeneratedWordSearchBoard,
  generateSecretCode,
  generateSudokuPuzzle,
  generateWordSearchBoard,
  MEMORY_SYMBOLS,
  MemorySymbolDef,
  MemorySymbolId,
  shuffleArray,
  SudokuPuzzle,
  WORD_SEARCH_PACKS,
} from '../data/brainGamesData';
import { playGameTone } from '../utils/gameAudio';
import { SpotDifferencesGame } from './games/SpotDifferencesGame';
import { SlidingSortGame, SortTubesGame } from './games/SortAndOrderGames';
import { FocusArenaGame } from './games/FocusArenaGame';
import {
  ThoughtLabGame,
  EmotionDecoderGame,
  ValuesCompassGame,
} from './games/PsychGamesArena';

export type BrainGameId =
  | 'thought_lab'
  | 'emotion_decoder'
  | 'values_compass'
  | 'spot_diff'
  | 'sort_tubes'
  | 'sliding_sort'
  | 'focus_arena'
  | 'memory'
  | 'sudoku'
  | 'word_search'
  | 'code_breaker';

type GameCategoryFilter = 'all' | 'psych_games' | 'sort_diff' | 'focus_logic' | 'memory_words';
type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY';

interface BrainGamesHubProps {
  onRecordGameNote?: (gameTitle: string, summary: string) => void;
  onSaveReflectionNote?: (text: string) => void;
  onOpenRelaxation?: () => void;
}

const STORAGE_KEYS = {
  completedTotal: 'nesma_games_completed_total_v1',
  muted: 'nesma_games_muted_v1',
  memoryBestPrefix: 'nesma_games_memory_best_',
  sudokuBestPrefix: 'nesma_games_sudoku_best_',
  codeBestPrefix: 'nesma_games_code_best_',
};

function loadNumberStorage(key: string): number | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function saveNumberStorage(key: string, val: number): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, String(val));
}

const SYMBOL_ICONS: Record<MemorySymbolId, React.ComponentType<{ className?: string }>> = {
  sun: Sun,
  moon: Moon,
  leaf: Leaf,
  star: Star,
  cloud: Cloud,
  flower: Flower2,
  wave: Waves,
  droplet: Droplets,
  compass: Compass,
  feather: Feather,
};

// ==================== GAME 1: ذاكرة الطبيعة (MEMORY MATCH) ====================
interface MemoryCardItem {
  uid: number;
  symbol: MemorySymbolDef;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_LEVELS = [
  { id: 'easy', label: 'سهل (3×4 · 6 أزواج)', pairs: 6, gridClass: 'grid-cols-3 sm:grid-cols-4' },
  { id: 'medium', label: 'متوسط (4×4 · 8 أزواج)', pairs: 8, gridClass: 'grid-cols-4' },
  { id: 'hard', label: 'تحدي (4×5 · 10 أزواج)', pairs: 10, gridClass: 'grid-cols-4 sm:grid-cols-5' },
] as const;

const MemoryMatchGame: React.FC<{
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [levelIdx, setLevelIdx] = useState<number>(1);
  const [cards, setCards] = useState<MemoryCardItem[]>([]);
  const [selectedUids, setSelectedUids] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(() =>
    loadNumberStorage(`${STORAGE_KEYS.memoryBestPrefix}8`)
  );
  const mismatchTimerRef = useRef<number | null>(null);

  const activeLevel = MEMORY_LEVELS[levelIdx];

  useEffect(() => {
    setBestMoves(loadNumberStorage(`${STORAGE_KEYS.memoryBestPrefix}${activeLevel.pairs}`));
  }, [activeLevel.pairs]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
      }
    };
  }, []);

  const startRound = useCallback(
    (overrideIdx?: number) => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
        mismatchTimerRef.current = null;
      }
      const lvl = MEMORY_LEVELS[overrideIdx ?? levelIdx];
      const chosenSymbols = shuffleArray(MEMORY_SYMBOLS).slice(0, lvl.pairs);
      const deck = shuffleArray([...chosenSymbols, ...chosenSymbols]).map((symbol, index) => ({
        uid: index,
        symbol,
        flipped: false,
        matched: false,
      }));
      setCards(deck);
      setSelectedUids([]);
      setMoves(0);
      setLocked(false);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [levelIdx, muted]
  );

  const handleCardClick = (uid: number) => {
    if (locked || gameState !== 'PLAYING') return;
    const target = cards.find((c) => c.uid === uid);
    if (!target || target.flipped || target.matched) return;

    playGameTone('tap', muted);
    const nextCards = cards.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    setCards(nextCards);

    const nextSelected = [...selectedUids, uid];
    setSelectedUids(nextSelected);

    if (nextSelected.length === 2) {
      const [firstUid, secondUid] = nextSelected;
      const first = nextCards.find((c) => c.uid === firstUid);
      const second = nextCards.find((c) => c.uid === secondUid);
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (first && second && first.symbol.id === second.symbol.id) {
        playGameTone('match', muted);
        const matchedDeck = nextCards.map((c) =>
          c.uid === firstUid || c.uid === secondUid ? { ...c, matched: true } : c
        );
        setCards(matchedDeck);
        setSelectedUids([]);

        if (matchedDeck.every((c) => c.matched)) {
          playGameTone('win', muted);
          const bestKey = `${STORAGE_KEYS.memoryBestPrefix}${activeLevel.pairs}`;
          const prevBest = loadNumberStorage(bestKey);
          if (prevBest === null || nextMoves < prevBest) {
            saveNumberStorage(bestKey, nextMoves);
            setBestMoves(nextMoves);
          }
          onCompleteGame(
            'ذاكرة الطبيعة',
            `أتممت ${activeLevel.pairs} أزواج خلال ${nextMoves} محاولة`
          );
          setGameState('ROUND_SUMMARY');
        }
      } else {
        setLocked(true);
        playGameTone('mismatch', muted);
        mismatchTimerRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.uid === firstUid || c.uid === secondUid ? { ...c, flipped: false } : c
            )
          );
          setSelectedUids([]);
          setLocked(false);
          mismatchTimerRef.current = null;
        }, 650);
      }
    }
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            الذاكرة البصرية والانتباه · بدون مؤقت ضاغط
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            ذاكرة الطبيعة — مطابقة الرموز المتشابهة
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            اقلب بطاقتين في كل مرة للعثور على كل الأزواج المتطابقة من رموز الطبيعة الهادئة بأقل عدد ممكن من المحاولات.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">اختر مستوى الجولة:</p>
          <div className="flex flex-wrap gap-2">
            {MEMORY_LEVELS.map((lvl, idx) => (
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

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <div className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            {bestMoves !== null
              ? `أفضل نتيجة لهذا المستوى: ${bestMoves} محاولة`
              : 'لم تسجل نتيجة بعد في هذا المستوى'}
          </div>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ اللعب</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* Compact Game HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-[#26332D] dark:text-white tabular-nums">
          <span>المحاولات: {moves}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">
            الأزواج: {matchedPairs} / {activeLevel.pairs}
          </span>
          {bestMoves !== null && (
            <>
              <span className="text-[#7D8C84]" aria-hidden="true">·</span>
              <span className="text-[#54635C] dark:text-[#9BB0A5]">الأفضل: {bestMoves}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#355C4A] transition-colors whitespace-nowrap"
          >
            تغيير المستوى
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة اللعب</span>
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
              أحسنت! ذاكرة حاضرة وهادئة
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
              أنهيت جميع الأزواج ({activeLevel.pairs}) في {moves} محاولة
              {bestMoves !== null ? ` · أفضل رقم مسجل: ${bestMoves}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>لعب جولة جديدة</span>
            </button>
            {levelIdx < MEMORY_LEVELS.length - 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = levelIdx + 1;
                  setLevelIdx(next);
                  startRound(next);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-white transition-colors"
              >
                انتقل للمستوى التالي
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={`grid ${activeLevel.gridClass} gap-3 max-w-2xl mx-auto`}>
          {cards.map((card) => {
            const Icon = SYMBOL_ICONS[card.symbol.id];
            const revealed = card.flipped || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardClick(card.uid)}
                disabled={revealed}
                aria-label={revealed ? card.symbol.label : 'بطاقة مغلقة'}
                className={`min-h-[82px] sm:min-h-[96px] rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 select-none ${
                  card.matched
                    ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] dark:border-[#8FAF9A] scale-[0.98]'
                    : card.flipped
                      ? 'bg-white dark:bg-[#24302A] border-[#355C4A] shadow-sm'
                      : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] hover:-translate-y-0.5'
                }`}
              >
                {revealed ? (
                  <>
                    <Icon className={`w-6 h-6 sm:w-7 sm:h-7 ${card.symbol.accentClass}`} />
                    <span className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                      {card.symbol.label}
                    </span>
                  </>
                ) : (
                  <Sparkles className="w-5 h-5 text-[#8FAF9A] opacity-75" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ==================== GAME 2: سودوكو التركيز (CALM SUDOKU) ====================
interface SudokuMove {
  r: number;
  c: number;
  prevVal: number | null;
}

const CalmSudokuGame: React.FC<{
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gridSize, setGridSize] = useState<4 | 6>(4);
  const [puzzle, setPuzzle] = useState<SudokuPuzzle>(() => generateSudokuPuzzle(4));
  const [board, setBoard] = useState<(number | null)[][]>(() =>
    puzzle.initial.map((r) => [...r])
  );
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);
  const [history, setHistory] = useState<SudokuMove[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [completedCount, setCompletedCount] = useState<number>(
    () => loadNumberStorage(`${STORAGE_KEYS.sudokuBestPrefix}count`) || 0
  );

  const startRound = useCallback(
    (sizeOverride?: 4 | 6) => {
      const targetSize = sizeOverride ?? gridSize;
      const nextPuzzle = generateSudokuPuzzle(targetSize);
      setPuzzle(nextPuzzle);
      setBoard(nextPuzzle.initial.map((r) => [...r]));
      setSelectedCell(null);
      setHistory([]);
      setHintsUsed(0);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [gridSize, muted]
  );

  // Detect rule conflicts (duplicate in row, column, or sub-box)
  const conflictMap = useMemo(() => {
    const conflicts = new Set<string>();
    const size = puzzle.size;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const val = board[r][c];
        if (val === null) continue;

        // Check row & col
        for (let k = 0; k < size; k++) {
          if (k !== c && board[r][k] === val) conflicts.add(`${r},${c}`);
          if (k !== r && board[k][c] === val) conflicts.add(`${r},${c}`);
        }
        // Check box
        const boxStartR = Math.floor(r / puzzle.boxRows) * puzzle.boxRows;
        const boxStartC = Math.floor(c / puzzle.boxCols) * puzzle.boxCols;
        for (let rr = boxStartR; rr < boxStartR + puzzle.boxRows; rr++) {
          for (let cc = boxStartC; cc < boxStartC + puzzle.boxCols; cc++) {
            if ((rr !== r || cc !== c) && board[rr][cc] === val) {
              conflicts.add(`${r},${c}`);
            }
          }
        }
      }
    }
    return conflicts;
  }, [board, puzzle]);

  const checkCompletion = useCallback(
    (nextBoard: (number | null)[][], nextConflictsCount: number) => {
      const allFilled = nextBoard.every((row) => row.every((v) => v !== null));
      if (!allFilled || nextConflictsCount > 0) return;

      // Double check every row/col/box sum & uniqueness
      const size = puzzle.size;
      for (let r = 0; r < size; r++) {
        const rowSet = new Set(nextBoard[r]);
        if (rowSet.size !== size) return;
      }
      for (let c = 0; c < size; c++) {
        const colSet = new Set(nextBoard.map((row) => row[c]));
        if (colSet.size !== size) return;
      }

      playGameTone('win', muted);
      const nextCount = completedCount + 1;
      setCompletedCount(nextCount);
      saveNumberStorage(`${STORAGE_KEYS.sudokuBestPrefix}count`, nextCount);
      onCompleteGame(
        `سودوكو ${size}×${size}`,
        `أكملت اللغز بنجاح (${hintsUsed === 0 ? 'بدون تلميحات' : `${hintsUsed} تلميحات`})`
      );
      setGameState('ROUND_SUMMARY');
    },
    [completedCount, hintsUsed, muted, onCompleteGame, puzzle.size]
  );

  const applyDigit = useCallback(
    (num: number | null) => {
      if (gameState !== 'PLAYING' || !selectedCell) return;
      const { r, c } = selectedCell;
      if (puzzle.initial[r][c] !== null) return; // Locked clue

      const prevVal = board[r][c];
      if (prevVal === num) return;

      const nextBoard = board.map((row, ri) =>
        row.map((val, ci) => (ri === r && ci === c ? num : val))
      );
      setHistory((prev) => [...prev, { r, c, prevVal }]);
      setBoard(nextBoard);
      playGameTone(num === null ? 'tap' : 'place', muted);

      // Compute conflicts synchronously on nextBoard to detect instant victory
      let hasConflict = false;
      const size = puzzle.size;
      for (let rr = 0; rr < size && !hasConflict; rr++) {
        for (let cc = 0; cc < size && !hasConflict; cc++) {
          const val = nextBoard[rr][cc];
          if (val === null) continue;
          for (let k = 0; k < size; k++) {
            if (k !== cc && nextBoard[rr][k] === val) hasConflict = true;
            if (k !== rr && nextBoard[k][cc] === val) hasConflict = true;
          }
          const bR = Math.floor(rr / puzzle.boxRows) * puzzle.boxRows;
          const bC = Math.floor(cc / puzzle.boxCols) * puzzle.boxCols;
          for (let r2 = bR; r2 < bR + puzzle.boxRows; r2++) {
            for (let c2 = bC; c2 < bC + puzzle.boxCols; c2++) {
              if ((r2 !== rr || c2 !== cc) && nextBoard[r2][c2] === val) hasConflict = true;
            }
          }
        }
      }
      if (hasConflict && num !== null) {
        playGameTone('mismatch', muted);
      }
      checkCompletion(nextBoard, hasConflict ? 1 : 0);
    },
    [board, checkCompletion, gameState, muted, puzzle, selectedCell]
  );

  // Keyboard support for desktop players
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedCell) return;
      const maxDigit = puzzle.size;
      const num = Number(e.key);
      if (Number.isInteger(num) && num >= 1 && num <= maxDigit) {
        e.preventDefault();
        applyDigit(num);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        applyDigit(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyDigit, gameState, puzzle.size, selectedCell]);

  const handleUndo = () => {
    if (history.length === 0 || gameState !== 'PLAYING') return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setBoard((prev) =>
      prev.map((row, ri) =>
        row.map((val, ci) => (ri === last.r && ci === last.c ? last.prevVal : val))
      )
    );
    playGameTone('tap', muted);
  };

  const handleHint = () => {
    if (gameState !== 'PLAYING') return;
    const candidates: { r: number; c: number }[] = [];
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (puzzle.initial[r][c] === null && board[r][c] !== puzzle.solution[r][c]) {
          candidates.push({ r, c });
        }
      }
    }
    if (candidates.length === 0) return;
    const chosen =
      selectedCell && candidates.some((x) => x.r === selectedCell.r && x.c === selectedCell.c)
        ? selectedCell
        : candidates[Math.floor(Math.random() * candidates.length)];

    const nextBoard = board.map((row, ri) =>
      row.map((val, ci) =>
        ri === chosen.r && ci === chosen.c ? puzzle.solution[chosen.r][chosen.c] : val
      )
    );
    setBoard(nextBoard);
    setSelectedCell(chosen);
    setHintsUsed((h) => h + 1);
    playGameTone('hint', muted);
    checkCompletion(nextBoard, 0);
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            التفكير المنطقي الهادئ · أرقام واضحة وتلميح ذكي
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            سودوكو التركيز
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            املأ المربعات الفارغة بحيث يظهر كل رقم مرة واحدة فقط في كل صف، وكل عمود، وكل صندوق محدد.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">اختر حجم الشبكة:</p>
          <div className="flex flex-wrap gap-2">
            {[
              { size: 4 as const, label: 'شبكة 4×4 (بسيطة وسريعة)' },
              { size: 6 as const, label: 'شبكة 6×6 (تحدي متوازن)' },
            ].map((opt) => (
              <button
                key={opt.size}
                type="button"
                onClick={() => setGridSize(opt.size)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                  gridSize === opt.size
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <span className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            ألغاز مكتملة: {completedCount}
          </span>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ اللغز</span>
          </button>
        </div>
      </div>
    );
  }

  const remainingCells = board.flat().filter((v) => v === null).length;

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-7 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-[#26332D] dark:text-white tabular-nums">
          <span>شبكة {puzzle.size}×{puzzle.size}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">المتبقي: {remainingCells}</span>
          {conflictMap.size > 0 && (
            <>
              <span className="text-[#7D8C84]" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#9B3B48] dark:text-rose-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                يوجد تكرار ({conflictMap.size})
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#355C4A] transition-colors whitespace-nowrap"
          >
            تغيير الشبكة
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>لغز جديد</span>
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
              تفكير منطقي متزن!
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
              حللت شبكة {puzzle.size}×{puzzle.size} بالكامل · التلميحات المستخدمة: {hintsUsed}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>لغز جديد</span>
            </button>
            {puzzle.size === 4 && (
              <button
                type="button"
                onClick={() => {
                  setGridSize(6);
                  startRound(6);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-white transition-colors"
              >
                جرّب شبكة 6×6
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">
          {/* Sudoku Grid (LTR so column/box math aligns cleanly) */}
          <div
            dir="ltr"
            className="grid gap-0 rounded-2xl overflow-hidden border-2 border-[#355C4A] dark:border-[#8FAF9A] bg-[#E8DDCC] dark:bg-[#2C3A33]"
            style={{
              gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            }}
          >
            {board.map((row, r) =>
              row.map((val, c) => {
                const isFixed = puzzle.initial[r][c] !== null;
                const isSelected = selectedCell?.r === r && selectedCell?.c === c;
                const hasConflict = conflictMap.has(`${r},${c}`);
                const borderRightThick =
                  (c + 1) % puzzle.boxCols === 0 && c + 1 < puzzle.size;
                const borderBottomThick =
                  (r + 1) % puzzle.boxRows === 0 && r + 1 < puzzle.size;

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => {
                      setSelectedCell({ r, c });
                      playGameTone('tap', muted);
                    }}
                    className={`w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center text-lg sm:text-xl font-extrabold tabular-nums transition-colors border border-[#E8DDCC]/80 dark:border-[#2C3A33] ${
                      borderRightThick ? 'border-r-2 border-r-[#355C4A] dark:border-r-[#8FAF9A]' : ''
                    } ${
                      borderBottomThick
                        ? 'border-b-2 border-b-[#355C4A] dark:border-b-[#8FAF9A]'
                        : ''
                    } ${
                      isSelected
                        ? 'bg-[#8FAF9A]/35 dark:bg-[#355C4A]/70 ring-2 ring-inset ring-[#355C4A] dark:ring-[#A5C3B0]'
                        : hasConflict
                          ? 'bg-[#FBF2F0] dark:bg-rose-950/60 text-[#9B3B48] dark:text-rose-200'
                          : isFixed
                            ? 'bg-[#EFE8DA] dark:bg-[#24302A] text-[#26332D] dark:text-white'
                            : 'bg-[#FDFBF7] dark:bg-[#161E1A] text-[#355C4A] dark:text-[#A5C3B0]'
                    }`}
                  >
                    {val ?? ''}
                  </button>
                );
              })
            )}
          </div>

          {/* Controls Pad */}
          <div className="w-full max-w-xs space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]">
                {selectedCell
                  ? puzzle.initial[selectedCell.r][selectedCell.c] !== null
                    ? 'هذه الخلية ثابتة، اختر خلية فارغة'
                    : 'اختر رقماً للخلية المحددة:'
                  : 'اضغط على أي خلية فارغة أولاً ثم اختر الرقم'}
              </p>

              <div
                dir="ltr"
                className={`grid ${puzzle.size === 4 ? 'grid-cols-4' : 'grid-cols-3'} gap-2`}
              >
                {Array.from({ length: puzzle.size }, (_, idx) => idx + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => applyDigit(num)}
                    disabled={!selectedCell || puzzle.initial[selectedCell.r][selectedCell.c] !== null}
                    className="min-h-[46px] rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] hover:bg-[#E7F0EA] dark:hover:bg-[#24302A] disabled:opacity-45 text-base font-extrabold text-[#26332D] dark:text-white tabular-nums transition-colors"
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="min-h-[42px] px-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] disabled:opacity-45 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center justify-center gap-1 transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>تراجع</span>
              </button>

              <button
                type="button"
                onClick={() => applyDigit(null)}
                disabled={!selectedCell || puzzle.initial[selectedCell.r][selectedCell.c] !== null}
                className="min-h-[42px] px-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] disabled:opacity-45 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center justify-center gap-1 transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>مسح</span>
              </button>

              <button
                type="button"
                onClick={handleHint}
                className="min-h-[42px] px-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] hover:border-[#355C4A] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center gap-1 transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>تلميح</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== GAME 3: صائد الكلمات (ARABIC WORD SEARCH) ====================
const ArabicWordSearchGame: React.FC<{
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [packId, setPackId] = useState<string>(WORD_SEARCH_PACKS[0].id);
  const [board, setBoard] = useState<GeneratedWordSearchBoard>(() =>
    generateWordSearchBoard(WORD_SEARCH_PACKS[0].id)
  );
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [startCell, setStartCell] = useState<{ r: number; c: number } | null>(null);
  const [hintTier, setHintTier] = useState<number>(0);
  const [hintTargetWord, setHintTargetWord] = useState<string | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [highlightedFirstCell, setHighlightedFirstCell] = useState<{ r: number; c: number } | null>(
    null
  );

  const activePack = WORD_SEARCH_PACKS.find((p) => p.id === packId) || WORD_SEARCH_PACKS[0];

  const startRound = useCallback(
    (overridePackId?: string) => {
      const targetId = overridePackId ?? packId;
      setBoard(generateWordSearchBoard(targetId));
      setFoundWords([]);
      setStartCell(null);
      setHintTier(0);
      setHintTargetWord(null);
      setHintMessage(null);
      setHighlightedFirstCell(null);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [muted, packId]
  );

  const foundCellSet = useMemo(() => {
    const set = new Set<string>();
    board.placements.forEach((p) => {
      if (foundWords.includes(p.word)) {
        p.cells.forEach((cell) => set.add(`${cell.r},${cell.c}`));
      }
    });
    return set;
  }, [board.placements, foundWords]);

  const markWordFound = (word: string) => {
    if (foundWords.includes(word)) return;
    const nextFound = [...foundWords, word];
    setFoundWords(nextFound);
    setHintTier(0);
    setHintTargetWord(null);
    setHintMessage(null);
    setHighlightedFirstCell(null);

    if (nextFound.length === board.placements.length) {
      playGameTone('win', muted);
      onCompleteGame(
        `صائد الكلمات · ${activePack.title}`,
        `عثرْتَ على كل الكلمات (${nextFound.length})`
      );
      setGameState('ROUND_SUMMARY');
    } else {
      playGameTone('match', muted);
    }
  };

  const handleCellTap = (r: number, c: number) => {
    if (gameState !== 'PLAYING') return;

    if (!startCell) {
      setStartCell({ r, c });
      playGameTone('tap', muted);
      return;
    }

    if (startCell.r === r && startCell.c === c) {
      setStartCell(null);
      return;
    }

    // Check straight line between startCell and (r, c)
    const dr = r - startCell.r;
    const dc = c - startCell.c;
    const isStraight = dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);

    if (!isStraight) {
      // Switch start cell smoothly if user tapped a new letter elsewhere
      setStartCell({ r, c });
      playGameTone('tap', muted);
      return;
    }

    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
    const stepC = dc === 0 ? 0 : dc / Math.abs(dc);

    const selectedWordChars: string[] = [];
    for (let i = 0; i <= steps; i++) {
      selectedWordChars.push(board.grid[startCell.r + stepR * i][startCell.c + stepC * i]);
    }
    const forward = selectedWordChars.join('');
    const backward = [...selectedWordChars].reverse().join('');

    const matchedPlacement = board.placements.find(
      (p) => !foundWords.includes(p.word) && (p.word === forward || p.word === backward)
    );

    if (matchedPlacement) {
      setStartCell(null);
      markWordFound(matchedPlacement.word);
    } else {
      playGameTone('mismatch', muted);
      setStartCell(null);
    }
  };

  // 4-Tier Hint System (per 2D casual games guide)
  const handleProgressiveHint = () => {
    const remaining = board.placements.filter((p) => !foundWords.includes(p.word));
    if (remaining.length === 0) return;

    const target =
      (hintTargetWord && remaining.find((p) => p.word === hintTargetWord)) || remaining[0];
    const nextTier = target.word === hintTargetWord ? Math.min(4, hintTier + 1) : 1;

    setHintTargetWord(target.word);
    setHintTier(nextTier);
    playGameTone('hint', muted);

    const firstCell = target.cells[0];
    if (nextTier === 1) {
      setHighlightedFirstCell(null);
      setHintMessage(`تلميح (1/4): كلمة «${target.word}» اتجاهها ${target.orientationLabel}.`);
    } else if (nextTier === 2) {
      setHighlightedFirstCell(null);
      setHintMessage(
        `تلميح (2/4): كلمة «${target.word}» تبدأ عند السطر ${firstCell.r + 1} · العمود ${firstCell.c + 1}.`
      );
    } else if (nextTier === 3) {
      setHighlightedFirstCell(firstCell);
      setHintMessage(`تلميح (3/4): تم تحديد الحرف الأول من كلمة «${target.word}» على اللوحة.`);
    } else {
      markWordFound(target.word);
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            المسح البصري والذكاء اللغوي · حروف كبيرة وواضحة
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            صائد الكلمات العربية
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            ابحث عن الكلمات الإيجابية في الشبكة؛ اضغط على الحرف الأول من الكلمة ثم الحرف الأخير في خط مستقيم (أفقي أو عمودي أو قطري).
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">اختر موضوع الشبكة:</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {WORD_SEARCH_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => setPackId(pack.id)}
                className={`p-3.5 rounded-2xl border text-right transition-colors ${
                  packId === pack.id
                    ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] dark:border-[#8FAF9A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                }`}
              >
                <p className="text-sm font-extrabold text-[#26332D] dark:text-white">{pack.title}</p>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">{pack.subtitle}</p>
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
            <span>ابدأ البحث</span>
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
          <span>{activePack.title}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">
            تم العثور على: {foundWords.length} / {board.placements.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gameState === 'PLAYING' && (
            <button
              type="button"
              onClick={handleProgressiveHint}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>تلميح ({hintTier}/4)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#355C4A] transition-colors whitespace-nowrap"
          >
            موضوع آخر
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>شبكة جديدة</span>
          </button>
        </div>
      </div>

      {hintMessage && gameState === 'PLAYING' && (
        <div className="p-3 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
          {hintMessage}
        </div>
      )}

      {gameState === 'ROUND_SUMMARY' ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xl font-extrabold text-[#26332D] dark:text-white">
              رائع! عين لماحة وتركيز ممتاز
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5]">
              جمعت كل كلمات «{activePack.title}» بنجاح.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ترتيب شبكة جديدة</span>
            </button>
            <button
              type="button"
              onClick={() => setGameState('TITLE_MENU')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-white transition-colors"
            >
              اختيار موضوع آخر
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 8x8 Arabic Letter Grid */}
          <div className="lg:col-span-7 flex flex-col items-center space-y-2.5">
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
              {startCell
                ? 'الآن اضغط على الحرف الأخير من الكلمة لإتمام التحديد'
                : 'اضغط على الحرف الأول من أي كلمة مطلوبة'}
            </p>
            <div className="grid grid-cols-8 gap-1.5 sm:gap-2 p-2.5 sm:p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]">
              {board.grid.map((row, r) =>
                row.map((letter, c) => {
                  const key = `${r},${c}`;
                  const isStart = startCell?.r === r && startCell?.c === c;
                  const isFound = foundCellSet.has(key);
                  const isHinted =
                    highlightedFirstCell?.r === r && highlightedFirstCell?.c === c;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCellTap(r, c)}
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl text-lg sm:text-xl font-extrabold flex items-center justify-center transition-colors select-none ${
                        isStart
                          ? 'bg-[#355C4A] text-white ring-2 ring-[#355C4A]/40'
                          : isHinted
                            ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border-2 border-amber-500'
                            : isFound
                              ? 'bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] border border-[#355C4A]/50'
                              : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#26332D] dark:text-white border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Target Word List */}
          <div className="lg:col-span-5 space-y-3">
            <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">
              الكلمات المطلوبة ({board.placements.length})
            </h4>
            <div className="space-y-2">
              {board.placements.map((p) => {
                const found = foundWords.includes(p.word);
                return (
                  <div
                    key={p.word}
                    className={`p-3 rounded-2xl border transition-colors ${
                      found
                        ? 'bg-[#E7F0EA]/70 dark:bg-[#1E3329]/60 border-[#355C4A]/40'
                        : 'bg-[#F7F3EA]/70 dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-extrabold ${
                          found
                            ? 'line-through text-[#355C4A] dark:text-[#A5C3B0]'
                            : 'text-[#26332D] dark:text-white'
                        }`}
                      >
                        {p.word}
                      </span>
                      {found && (
                        <CheckCircle2 className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">{p.clue}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== GAME 4: العقل المدبر (LOGIC CODE BREAKER) ====================
interface CodeAttempt {
  guess: number[];
  exact: number;
  misplaced: number;
}

const CodeBreakerGame: React.FC<{
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [level, setLevel] = useState<CodeBreakerLevel>('easy');
  const [secret, setSecret] = useState<number[]>(() =>
    generateSecretCode(CODE_BREAKER_CONFIGS.easy)
  );
  const [currentGuess, setCurrentGuess] = useState<number[]>([]);
  const [attempts, setAttempts] = useState<CodeAttempt[]>([]);
  const [won, setWon] = useState(false);
  const [eliminatedDigits, setEliminatedDigits] = useState<number[]>([]);

  const config = CODE_BREAKER_CONFIGS[level];

  const startRound = useCallback(
    (overrideLevel?: CodeBreakerLevel) => {
      const targetCfg = CODE_BREAKER_CONFIGS[overrideLevel ?? level];
      setSecret(generateSecretCode(targetCfg));
      setCurrentGuess([]);
      setAttempts([]);
      setWon(false);
      setEliminatedDigits([]);
      setGameState('PLAYING');
      playGameTone('tap', muted);
    },
    [level, muted]
  );

  const digitPool = useMemo(() => {
    const arr: number[] = [];
    for (let d = config.minDigit; d <= config.maxDigit; d++) arr.push(d);
    return arr;
  }, [config.maxDigit, config.minDigit]);

  const handleDigitPress = (d: number) => {
    if (gameState !== 'PLAYING') return;
    if (currentGuess.length >= config.length) return;
    if (currentGuess.includes(d)) return; // Unique digits only
    playGameTone('place', muted);
    setCurrentGuess((prev) => [...prev, d]);
  };

  const handleBackspace = () => {
    if (currentGuess.length === 0) return;
    playGameTone('tap', muted);
    setCurrentGuess((prev) => prev.slice(0, -1));
  };

  const handleSubmitGuess = () => {
    if (currentGuess.length !== config.length || gameState !== 'PLAYING') return;
    const result = evaluateCodeGuess(secret, currentGuess);
    const nextAttempts = [...attempts, { guess: currentGuess, ...result }];
    setAttempts(nextAttempts);
    setCurrentGuess([]);

    if (result.exact === config.length) {
      setWon(true);
      setGameState('ROUND_SUMMARY');
      playGameTone('win', muted);
      onCompleteGame(
        'العقل المدبر (فك الشفرة)',
        `فككت الشفرة السرية في ${nextAttempts.length} محاولات`
      );
    } else if (nextAttempts.length >= config.maxAttempts) {
      setWon(false);
      setGameState('ROUND_SUMMARY');
      playGameTone('mismatch', muted);
    } else if (result.exact > 0 || result.misplaced > 0) {
      playGameTone('match', muted);
    } else {
      playGameTone('tap', muted);
    }
  };

  const toggleEliminated = (d: number) => {
    setEliminatedDigits((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            الاستنتاج المنطقي والتحليل · أرقام بدون تكرار
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            العقل المدبر — فك الشفرة السرية
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            اكتشف الرقم السري المكوّن من أرقام غير مكررة. بعد كل محاولة ستظهر لك النتيجة: كم رقماً في مكانه الصحيح، وكم رقماً صحيحاً لكنه في خانة أخرى.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">اختر صعوبة الشفرة:</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CODE_BREAKER_CONFIGS) as CodeBreakerLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                  level === lvl
                    ? 'bg-[#355C4A] text-white border-[#355C4A]'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                }`}
              >
                {CODE_BREAKER_CONFIGS[lvl].label}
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
            <span>ابدأ فك الشفرة</span>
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
          <span>{config.label}</span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">
            المحاولات: {attempts.length} / {config.maxAttempts}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#355C4A] transition-colors whitespace-nowrap"
          >
            تغيير المستوى
          </button>
          <button
            type="button"
            onClick={() => startRound()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>شفرة جديدة</span>
          </button>
        </div>
      </div>

      {gameState === 'ROUND_SUMMARY' ? (
        <div className="py-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
            {won ? <Award className="w-7 h-7" /> : <KeyRound className="w-7 h-7" />}
          </div>
          <div className="space-y-1.5">
            <h4 className="text-xl font-extrabold text-[#26332D] dark:text-white">
              {won ? 'أحسنت! استنتاج منطقي بارع' : 'انتهت محاولات هذه الجولة'}
            </h4>
            <p className="text-sm text-[#54635C] dark:text-[#9BB0A5]">
              {won
                ? `وصلت إلى الشفرة السرية خلال ${attempts.length} محاولات.`
                : 'لا بأس، كل جولة تدرب ذهنك على التحليل المنطقي.'}
            </p>
            <div dir="ltr" className="flex items-center justify-center gap-2 pt-2">
              {secret.map((d, idx) => (
                <span
                  key={idx}
                  className="w-11 h-11 rounded-xl bg-[#355C4A] text-white font-extrabold text-lg flex items-center justify-center tabular-nums"
                >
                  {d}
                </span>
              ))}
            </div>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>لعب جولة جديدة</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Input & Keypad */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
              <p className="text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]">
                تخمينك الحالي ({config.length} أرقام مختلفة):
              </p>

              <div dir="ltr" className="flex items-center justify-center gap-2.5">
                {Array.from({ length: config.length }, (_, idx) => {
                  const val = currentGuess[idx];
                  return (
                    <div
                      key={idx}
                      className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-xl font-extrabold tabular-nums ${
                        val !== undefined
                          ? 'bg-white dark:bg-[#1B2420] border-[#355C4A] text-[#26332D] dark:text-white'
                          : 'bg-[#FDFBF7]/60 dark:bg-[#1B2420]/50 border-dashed border-[#C5B9A5] dark:border-[#3A4A42] text-[#7D8C84]'
                      }`}
                    >
                      {val !== undefined ? val : '•'}
                    </div>
                  );
                })}
              </div>

              {/* Number Pad */}
              <div dir="ltr" className="grid grid-cols-5 gap-2 pt-2">
                {digitPool.map((d) => {
                  const used = currentGuess.includes(d);
                  const crossed = eliminatedDigits.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDigitPress(d)}
                      disabled={used || currentGuess.length >= config.length}
                      className={`min-h-[44px] rounded-xl border text-base font-extrabold tabular-nums transition-colors ${
                        used
                          ? 'bg-[#355C4A] text-white border-[#355C4A] opacity-60'
                          : crossed
                            ? 'bg-[#EFE8DA]/60 dark:bg-[#1B2420] text-[#7D8C84] line-through border-[#E8DDCC] dark:border-[#2C3A33]'
                            : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#26332D] dark:text-white border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleBackspace}
                  disabled={currentGuess.length === 0}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] disabled:opacity-45 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center gap-1.5"
                >
                  <Delete className="w-4 h-4" />
                  <span>مسح</span>
                </button>
                <button
                  type="button"
                  onClick={handleSubmitGuess}
                  disabled={currentGuess.length !== config.length}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-45 text-white text-xs font-bold transition-colors"
                >
                  تحقق من التخمين
                </button>
              </div>
            </div>

            {/* Logical Scratchpad to mark excluded digits */}
            <div className="p-3.5 rounded-2xl bg-[#F7F3EA]/70 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2">
              <p className="text-[11px] font-bold text-[#54635C] dark:text-[#9BB0A5]">
                مسودة الاستبعاد (اضغط على أي رقم لتحديد استبعاده ذهنياً):
              </p>
              <div dir="ltr" className="flex flex-wrap gap-1.5">
                {digitPool.map((d) => {
                  const crossed = eliminatedDigits.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleEliminated(d)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold border tabular-nums transition-colors ${
                        crossed
                          ? 'bg-[#E8DDCC] dark:bg-[#2C3A33] text-[#7D8C84] line-through border-[#D6C8B2]'
                          : 'bg-white dark:bg-[#1B2420] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Attempts History */}
          <div className="lg:col-span-7 space-y-2.5">
            <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">
              سجل المحاولات السابقة
            </h4>

            {attempts.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#F7F3EA]/70 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                أدخل أول تخمين على اليمين لمعرفة عدد الأرقام الصحيحة في مكانها وعدد الأرقام الصحيحة في خانة مختلفة.
              </div>
            ) : (
              <div className="space-y-2 max-h-[360px] overflow-y-auto pl-1">
                {[...attempts].reverse().map((att, revIdx) => {
                  const attemptNum = attempts.length - revIdx;
                  return (
                    <div
                      key={attemptNum}
                      className="p-3 rounded-2xl bg-[#F7F3EA]/80 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-[#7D8C84] tabular-nums">
                          #{attemptNum}
                        </span>
                        <div dir="ltr" className="flex items-center gap-1.5">
                          {att.guess.map((d, i) => (
                            <span
                              key={i}
                              className="w-8 h-9 rounded-lg bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-center text-sm font-extrabold text-[#26332D] dark:text-white tabular-nums"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                        <span className="text-[#355C4A] dark:text-[#A5C3B0]">
                          ✓ بمكانه: {att.exact}
                        </span>
                        <span className="text-[#7D8C84]" aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-300">
                          ↔ بمكان آخر: {att.misplaced}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== MAIN HUB COMPONENT ====================
const GAME_CATEGORY_FILTERS: { id: GameCategoryFilter; label: string }[] = [
  { id: 'all', label: 'كل الألعاب (11)' },
  { id: 'psych_games', label: 'ألعاب نفسية (3)' },
  { id: 'sort_diff', label: 'الاختلافات والترتيب' },
  { id: 'focus_logic', label: 'تركيز ومنطق وترميز' },
  { id: 'memory_words', label: 'ذاكرة وكلمات' },
];

const GAME_TABS: {
  id: BrainGameId;
  category: Exclude<GameCategoryFilter, 'all'>;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'thought_lab',
    category: 'psych_games',
    title: 'مختبر الأفكار الهادئة',
    subtitle: 'تصنيف الأفكار وإعادة صياغتها',
    icon: Sparkles,
  },
  {
    id: 'emotion_decoder',
    category: 'psych_games',
    title: 'بوصلة الشعور والاحتياج',
    subtitle: 'فهم الرسائل خلف المشاعر',
    icon: HeartHandshake,
  },
  {
    id: 'values_compass',
    category: 'psych_games',
    title: 'بوصلة القيم والأولويات',
    subtitle: 'اكتشف أهم 3 قيم اليوم',
    icon: Compass,
  },
  {
    id: 'spot_diff',
    category: 'sort_diff',
    title: 'اكتشف الاختلافات',
    subtitle: '4 مشاهد · 6 فروق',
    icon: Eye,
  },
  {
    id: 'sort_tubes',
    category: 'sort_diff',
    title: 'فرز وترتيب القوارير',
    subtitle: 'ترتيب الألوان والرموز',
    icon: FlaskConical,
  },
  {
    id: 'sliding_sort',
    category: 'sort_diff',
    title: 'الترتيب المنزلق',
    subtitle: 'تنظيم اللوحة 3×3 و4×4',
    icon: LayoutGrid,
  },
  {
    id: 'focus_arena',
    category: 'focus_logic',
    title: 'تحدي التركيز وشولت',
    subtitle: 'مصفوفة ومراقبة الأرقام',
    icon: Zap,
  },
  {
    id: 'code_breaker',
    category: 'focus_logic',
    title: 'العقل المدبر',
    subtitle: 'فك الشفرة والترميز',
    icon: KeyRound,
  },
  {
    id: 'sudoku',
    category: 'focus_logic',
    title: 'سودوكو التركيز',
    subtitle: 'ألغاز الأرقام المنطقية',
    icon: Grid3X3,
  },
  {
    id: 'memory',
    category: 'memory_words',
    title: 'ذاكرة الطبيعة',
    subtitle: 'مطابقة البطاقات',
    icon: Brain,
  },
  {
    id: 'word_search',
    category: 'memory_words',
    title: 'صائد الكلمات',
    subtitle: 'شبكة الحروف العربية',
    icon: Search,
  },
];

export const BrainGamesHub: React.FC<BrainGamesHubProps> = ({
  onRecordGameNote,
  onSaveReflectionNote,
  onOpenRelaxation,
}) => {
  const [activeGame, setActiveGame] = useState<BrainGameId>('spot_diff');
  const [categoryFilter, setCategoryFilter] = useState<GameCategoryFilter>('all');
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_KEYS.muted) === 'true';
  });
  const [totalCompleted, setTotalCompleted] = useState<number>(
    () => loadNumberStorage(STORAGE_KEYS.completedTotal) || 0
  );
  const [recentBanner, setRecentBanner] = useState<string | null>(null);

  const visibleGames = useMemo(
    () =>
      categoryFilter === 'all'
        ? GAME_TABS
        : GAME_TABS.filter((g) => g.category === categoryFilter),
    [categoryFilter]
  );

  const toggleMuted = () => {
    setMuted((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEYS.muted, String(next));
      }
      return next;
    });
  };

  const handleCompleteGame = useCallback(
    (gameTitle: string, summary: string) => {
      setTotalCompleted((prev) => {
        const next = prev + 1;
        saveNumberStorage(STORAGE_KEYS.completedTotal, next);
        return next;
      });
      setRecentBanner(`أحسنت! ${gameTitle}: ${summary}`);
      onRecordGameNote?.(gameTitle, summary);
      window.setTimeout(() => setRecentBanner(null), 5000);
    },
    [onRecordGameNote]
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">
            ألعاب الذكاء والألعاب النفسية الهادئة
          </h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            11 لعبة متنوعة للوعي النفسي وتنشيط التركيز والترتيب والملاحظة · جولات مكتملة: {totalCompleted}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={toggleMuted}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#7D8C84]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0]" />
            )}
            <span>{muted ? 'الصوت مكتوم' : 'صوت اللعب مفعل'}</span>
          </button>

          {onOpenRelaxation && (
            <button
              type="button"
              onClick={onOpenRelaxation}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>استمع للموسيقى الهادئة</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E8DDCC]/60 dark:bg-[#1B2420] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] w-fit max-w-full">
        {GAME_CATEGORY_FILTERS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategoryFilter(cat.id);
              const nextVisible =
                cat.id === 'all' ? GAME_TABS : GAME_TABS.filter((g) => g.category === cat.id);
              if (!nextVisible.some((g) => g.id === activeGame) && nextVisible.length > 0) {
                setActiveGame(nextVisible[0].id);
              }
            }}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              categoryFilter === cat.id
                ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                : 'text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Game Switcher Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {visibleGames.map((game) => {
          const Icon = game.icon;
          const active = activeGame === game.id;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                setActiveGame(game.id);
                playGameTone('tap', muted);
              }}
              className={`min-h-[60px] p-3.5 rounded-2xl border text-right flex items-center gap-3 transition-colors ${
                active
                  ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                  : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#26332D] dark:text-white border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active
                    ? 'bg-white/15 text-white'
                    : 'bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0]'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold truncate">{game.title}</p>
                <p
                  className={`text-[11px] truncate ${
                    active ? 'text-[#D7E6DC]' : 'text-[#54635C] dark:text-[#9BB0A5]'
                  }`}
                >
                  {game.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {recentBanner && (
        <div className="p-3.5 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{recentBanner}</span>
        </div>
      )}

      {/* Active Game Area */}
      {activeGame === 'thought_lab' && (
        <ThoughtLabGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'emotion_decoder' && (
        <EmotionDecoderGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'values_compass' && (
        <ValuesCompassGame
          muted={muted}
          onCompleteGame={handleCompleteGame}
          onSaveReflection={onSaveReflectionNote}
        />
      )}
      {activeGame === 'spot_diff' && (
        <SpotDifferencesGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'sort_tubes' && (
        <SortTubesGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'sliding_sort' && (
        <SlidingSortGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'focus_arena' && (
        <FocusArenaGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'memory' && (
        <MemoryMatchGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'sudoku' && (
        <CalmSudokuGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'word_search' && (
        <ArabicWordSearchGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
      {activeGame === 'code_breaker' && (
        <CodeBreakerGame muted={muted} onCompleteGame={handleCompleteGame} />
      )}
    </div>
  );
};
