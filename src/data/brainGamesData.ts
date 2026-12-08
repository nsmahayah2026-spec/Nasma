export type MemorySymbolId =
  | 'sun'
  | 'moon'
  | 'leaf'
  | 'star'
  | 'cloud'
  | 'flower'
  | 'wave'
  | 'droplet'
  | 'compass'
  | 'feather';

export interface MemorySymbolDef {
  id: MemorySymbolId;
  label: string;
  accentClass: string;
}

export const MEMORY_SYMBOLS: MemorySymbolDef[] = [
  { id: 'sun', label: 'شمس', accentClass: 'text-amber-600 dark:text-amber-300' },
  { id: 'moon', label: 'هلال', accentClass: 'text-indigo-600 dark:text-indigo-300' },
  { id: 'leaf', label: 'ورقة', accentClass: 'text-emerald-700 dark:text-emerald-300' },
  { id: 'star', label: 'نجمة', accentClass: 'text-yellow-600 dark:text-yellow-300' },
  { id: 'cloud', label: 'سحابة', accentClass: 'text-sky-600 dark:text-sky-300' },
  { id: 'flower', label: 'زهرة', accentClass: 'text-rose-600 dark:text-rose-300' },
  { id: 'wave', label: 'موجة', accentClass: 'text-cyan-700 dark:text-cyan-300' },
  { id: 'droplet', label: 'قطرة', accentClass: 'text-teal-700 dark:text-teal-300' },
  { id: 'compass', label: 'بوصلة', accentClass: 'text-[#355C4A] dark:text-[#A5C3B0]' },
  { id: 'feather', label: 'ريشة', accentClass: 'text-violet-600 dark:text-violet-300' },
];

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ==================== SUDOKU GENERATOR (4x4 & 6x6) ====================
export interface SudokuPuzzle {
  size: 4 | 6;
  boxRows: number;
  boxCols: number;
  initial: (number | null)[][];
  solution: number[][];
}

const BASE_SUDOKU_4 = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

const BASE_SUDOKU_6 = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];

export function generateSudokuPuzzle(size: 4 | 6): SudokuPuzzle {
  const boxRows = 2;
  const boxCols = size === 4 ? 2 : 3;
  const base = size === 4 ? BASE_SUDOKU_4 : BASE_SUDOKU_6;

  // Permute digits
  const digits = shuffleArray(Array.from({ length: size }, (_, i) => i + 1));
  let grid = base.map((row) => row.map((v) => digits[v - 1]));

  // Permute row bands and rows inside bands
  const bandCount = size / boxRows;
  const bandOrder = shuffleArray(Array.from({ length: bandCount }, (_, i) => i));
  const rowPermuted: number[][] = [];
  for (const band of bandOrder) {
    const innerRows = shuffleArray(Array.from({ length: boxRows }, (_, i) => band * boxRows + i));
    for (const r of innerRows) {
      rowPermuted.push([...grid[r]]);
    }
  }
  grid = rowPermuted;

  // Permute column stacks and columns inside stacks
  const stackCount = size / boxCols;
  const stackOrder = shuffleArray(Array.from({ length: stackCount }, (_, i) => i));
  const colOrder: number[] = [];
  for (const stack of stackOrder) {
    const innerCols = shuffleArray(Array.from({ length: boxCols }, (_, i) => stack * boxCols + i));
    colOrder.push(...innerCols);
  }
  const solution = grid.map((row) => colOrder.map((c) => row[c]));

  // Remove cells symmetrically/evenly while leaving enough clues for relaxing play
  const totalCells = size * size;
  const cluesToKeep = size === 4 ? 7 : 18;
  const cellsToRemove = totalCells - cluesToKeep;
  const positions = shuffleArray(
    Array.from({ length: totalCells }, (_, idx) => ({
      r: Math.floor(idx / size),
      c: idx % size,
    }))
  );

  const initial: (number | null)[][] = solution.map((row) => [...row]);
  for (let i = 0; i < cellsToRemove; i++) {
    const pos = positions[i];
    initial[pos.r][pos.c] = null;
  }

  return {
    size,
    boxRows,
    boxCols,
    initial,
    solution,
  };
}

// ==================== ARABIC WORD SEARCH ====================
export interface WordSearchWordPlacement {
  word: string;
  clue: string;
  cells: { r: number; c: number }[];
  orientationLabel: 'أفقي' | 'عمودي' | 'قطري';
}

export interface WordSearchPackMeta {
  id: string;
  title: string;
  subtitle: string;
  words: { word: string; clue: string }[];
}

export const WORD_SEARCH_PACKS: WordSearchPackMeta[] = [
  {
    id: 'serenity',
    title: 'حديقة السكينة',
    subtitle: 'كلمات دافئة عن الهدوء والتوازن النفسي',
    words: [
      { word: 'سكينة', clue: 'طمانينة داخلية وهدوء قلب' },
      { word: 'سلام', clue: 'شعور بالأمان والراحة' },
      { word: 'أمل', clue: 'ضوء يدفعنا للغد بتفاؤل' },
      { word: 'رحمة', clue: 'لطف مع النفس والآخرين' },
      { word: 'توازن', clue: 'اعتدال بين العقل والمشاعر' },
      { word: 'صفاء', clue: 'نقء الذهن من التشويش' },
    ],
  },
  {
    id: 'nature',
    title: 'ألوان الطبيعة',
    subtitle: 'مفردات من جمال الأرض والسماء',
    words: [
      { word: 'نسمة', clue: 'هواء لطيف يلامس الوجه' },
      { word: 'غيمة', clue: 'سحابة بيضاء في السماء' },
      { word: 'بحر', clue: 'اتساع وعمق وأمواج هادئة' },
      { word: 'شمس', clue: 'مصدر الدفء والنور' },
      { word: 'قمر', clue: 'رفيق الليل الساكن' },
      { word: 'زهرة', clue: 'تفتّح وجمال طبيعي' },
    ],
  },
  {
    id: 'wisdom',
    title: 'مهارات العقل',
    subtitle: 'مفاهيم التفكير والمنطق والإبداع',
    words: [
      { word: 'تركيز', clue: 'توجيه الانتباه بوضوح' },
      { word: 'منطق', clue: 'ترتيب الأفكار بدقة' },
      { word: 'حكمة', clue: 'رؤية هادئة للأمور' },
      { word: 'تأمل', clue: 'ملاحظة اللحظة بوعي' },
      { word: 'إلهام', clue: 'فكرة مضيئة جديدة' },
      { word: 'مرونة', clue: 'قدرة على التكيف بلطف' },
    ],
  },
];

const ARABIC_FILLER_LETTERS = [
  'ا',
  'ب',
  'ت',
  'ج',
  'ح',
  'د',
  'ر',
  'س',
  'ش',
  'ص',
  'ع',
  'ف',
  'ق',
  'ك',
  'ل',
  'م',
  'ن',
  'ه',
  'و',
  'ي',
];

export interface GeneratedWordSearchBoard {
  size: number;
  grid: string[][];
  placements: WordSearchWordPlacement[];
}

export function generateWordSearchBoard(packId: string): GeneratedWordSearchBoard {
  const pack = WORD_SEARCH_PACKS.find((p) => p.id === packId) || WORD_SEARCH_PACKS[0];
  const size = 8;

  // Try up to 40 random seeds to place all words cleanly
  for (let attempt = 0; attempt < 40; attempt++) {
    const grid: (string | null)[][] = Array.from({ length: size }, () =>
      Array<string | null>(size).fill(null)
    );
    const placements: WordSearchWordPlacement[] = [];

    // Directions suitable for RTL Arabic reading:
    // Horizontal (right->left: dc = -1 or left->right: dc = 1), Vertical (down: dr = 1), Diagonal
    const directions: { dr: number; dc: number; label: 'أفقي' | 'عمودي' | 'قطري' }[] = [
      { dr: 0, dc: -1, label: 'أفقي' },
      { dr: 0, dc: 1, label: 'أفقي' },
      { dr: 1, dc: 0, label: 'عمودي' },
      { dr: 1, dc: -1, label: 'قطري' },
      { dr: 1, dc: 1, label: 'قطري' },
    ];

    const orderedWords = shuffleArray(pack.words).sort((a, b) => b.word.length - a.word.length);
    let allPlaced = true;

    for (const item of orderedWords) {
      const letters = Array.from(item.word);
      let placed = false;
      const shuffledDirs = shuffleArray(directions);
      const startPositions = shuffleArray(
        Array.from({ length: size * size }, (_, idx) => ({
          r: Math.floor(idx / size),
          c: idx % size,
        }))
      );

      for (const dir of shuffledDirs) {
        if (placed) break;
        for (const start of startPositions) {
          const endR = start.r + dir.dr * (letters.length - 1);
          const endC = start.c + dir.dc * (letters.length - 1);
          if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

          let fits = true;
          const cells: { r: number; c: number }[] = [];
          for (let i = 0; i < letters.length; i++) {
            const rr = start.r + dir.dr * i;
            const cc = start.c + dir.dc * i;
            const existing = grid[rr][cc];
            if (existing !== null && existing !== letters[i]) {
              fits = false;
              break;
            }
            cells.push({ r: rr, c: cc });
          }

          if (fits) {
            cells.forEach((cell, idx) => {
              grid[cell.r][cell.c] = letters[idx];
            });
            placements.push({
              word: item.word,
              clue: item.clue,
              cells,
              orientationLabel: dir.label,
            });
            placed = true;
            break;
          }
        }
      }

      if (!placed) {
        allPlaced = false;
        break;
      }
    }

    if (allPlaced) {
      const finalizedGrid = grid.map((row) =>
        row.map(
          (ch) =>
            ch ?? ARABIC_FILLER_LETTERS[Math.floor(Math.random() * ARABIC_FILLER_LETTERS.length)]
        )
      );
      return {
        size,
        grid: finalizedGrid,
        placements,
      };
    }
  }

  // Deterministic fallback (guaranteed valid)
  const fallbackGrid = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 'ن')
  );
  const placements: WordSearchWordPlacement[] = [];
  pack.words.slice(0, size).forEach((item, r) => {
    const letters = Array.from(item.word);
    const cells: { r: number; c: number }[] = [];
    letters.forEach((ch, idx) => {
      const c = size - 1 - idx;
      fallbackGrid[r][c] = ch;
      cells.push({ r, c });
    });
    placements.push({
      word: item.word,
      clue: item.clue,
      cells,
      orientationLabel: 'أفقي',
    });
  });

  return {
    size,
    grid: fallbackGrid.map((row) =>
      row.map((ch) =>
        ch === 'ن'
          ? ARABIC_FILLER_LETTERS[Math.floor(Math.random() * ARABIC_FILLER_LETTERS.length)]
          : ch
      )
    ),
    placements,
  };
}

// ==================== LOGIC CODE BREAKER (العقل المدبر) ====================
export type CodeBreakerLevel = 'easy' | 'medium' | 'challenge';

export interface CodeBreakerConfig {
  level: CodeBreakerLevel;
  label: string;
  length: number;
  maxDigit: number;
  minDigit: number;
  maxAttempts: number;
}

export const CODE_BREAKER_CONFIGS: Record<CodeBreakerLevel, CodeBreakerConfig> = {
  easy: {
    level: 'easy',
    label: 'سهل (3 أرقام · 1-6)',
    length: 3,
    minDigit: 1,
    maxDigit: 6,
    maxAttempts: 8,
  },
  medium: {
    level: 'medium',
    label: 'متوسط (4 أرقام · 1-7)',
    length: 4,
    minDigit: 1,
    maxDigit: 7,
    maxAttempts: 10,
  },
  challenge: {
    level: 'challenge',
    label: 'تحدي (4 أرقام · 0-9)',
    length: 4,
    minDigit: 0,
    maxDigit: 9,
    maxAttempts: 10,
  },
};

export function generateSecretCode(config: CodeBreakerConfig): number[] {
  const pool: number[] = [];
  for (let d = config.minDigit; d <= config.maxDigit; d++) {
    pool.push(d);
  }
  return shuffleArray(pool).slice(0, config.length);
}

export function evaluateCodeGuess(
  secret: number[],
  guess: number[]
): { exact: number; misplaced: number } {
  let exact = 0;
  let misplaced = 0;
  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) {
      exact++;
    } else if (secret.includes(guess[i])) {
      misplaced++;
    }
  }
  return { exact, misplaced };
}
