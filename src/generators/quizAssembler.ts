import type {
  CurriculumDocument,
  CurriculumUnit,
  MathStyle,
  QuizQuestion,
} from '../types/quiz';
import { getUnitExpandedStaticPool } from './knowledgeExpander';
import { generateParametricMathQuestions } from './mathGenerator';
import { loadAiCachedPool, loadSeenQuestionIds } from '../services/storage';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface ZeroTokenStats {
  staticAndTableCount: number;
  aiCachedCount: number;
  unseenCount: number;
  hasInfiniteFormula: boolean;
}

/**
 * 計算目前選定單元範圍內的本機 0-Token 可用題庫規模
 */
export function getScopeZeroTokenStats(
  doc: CurriculumDocument,
  selectedUnits: CurriculumUnit[],
  mathStyle: MathStyle
): ZeroTokenStats {
  const unitSet = new Set(selectedUnits.map((u) => u.unitNumber));
  const seenIds = loadSeenQuestionIds();

  let expandedPool = selectedUnits.flatMap((u) => getUnitExpandedStaticPool(doc, u));
  if (doc.subject === 'math' && mathStyle !== 'mixed') {
    const targetCat = mathStyle === 'calc_only' ? 'calc' : 'word';
    expandedPool = expandedPool.filter((q) => !q.mathCategory || q.mathCategory === targetCat);
  }

  const aiCached = loadAiCachedPool().filter(
    (q) =>
      q.grade === doc.grade &&
      q.semester === doc.semester &&
      q.subject === doc.subject &&
      unitSet.has(q.unitNumber) &&
      (doc.subject !== 'math' ||
        mathStyle === 'mixed' ||
        !q.mathCategory ||
        q.mathCategory === (mathStyle === 'calc_only' ? 'calc' : 'word'))
  );

  const combined = [...expandedPool, ...aiCached];
  const unseenCount = combined.filter((q) => !seenIds.has(q.id)).length;

  return {
    staticAndTableCount: expandedPool.length,
    aiCachedCount: aiCached.length,
    unseenCount,
    hasInfiniteFormula: doc.subject === 'math' && (doc.grade === 1 || doc.grade === 5),
  };
}

/**
 * 0-Token 秒出練習題組卷引擎：
 * - 數學科：動態公式即時運算題為主（每次數字不重複），搭配還沒做過的內建觀念題與本機快取題
 * - 自然 / 社會 / 生活：優先從「還沒做過」的內建靜態題＋知識表展開題＋AI快取池均勻抽取各單元題目
 */
export function assembleZeroTokenQuiz(params: {
  doc: CurriculumDocument;
  selectedUnits: CurriculumUnit[];
  count: number;
  mathStyle: MathStyle;
}): QuizQuestion[] {
  const { doc, selectedUnits, count, mathStyle } = params;
  const unitSet = new Set(selectedUnits.map((u) => u.unitNumber));
  const seenIds = loadSeenQuestionIds();

  let staticPool = selectedUnits.flatMap((u) => getUnitExpandedStaticPool(doc, u));
  const aiCached = loadAiCachedPool().filter(
    (q) =>
      q.grade === doc.grade &&
      q.semester === doc.semester &&
      q.subject === doc.subject &&
      unitSet.has(q.unitNumber)
  );

  let candidatePool = [...staticPool, ...aiCached];

  if (doc.subject === 'math' && mathStyle !== 'mixed') {
    const want = mathStyle === 'calc_only' ? 'calc' : 'word';
    candidatePool = candidatePool.filter((q) => q.mathCategory === want);
  }

  // 數學科：75%~100% 由動態公式產生器即時算出全新數字題（純計算題時 85% 以上直接走公式）
  if (doc.subject === 'math' && (doc.grade === 1 || doc.grade === 5)) {
    const unseenStatic = shuffleArray(candidatePool.filter((q) => !seenIds.has(q.id)));
    const staticQuota = Math.min(unseenStatic.length, Math.floor(count * 0.25));
    const formulaQuota = count - staticQuota;
    const formulaItems = generateParametricMathQuestions(doc, selectedUnits, formulaQuota, mathStyle);
    return shuffleArray([...formulaItems, ...unseenStatic.slice(0, staticQuota)]).slice(0, count);
  }

  // 自然 / 社會 / 生活：優先抽「未做過」且各單元平均分配，若全數刷完一輪則自動洗牌重抽
  const unseen = shuffleArray(candidatePool.filter((q) => !seenIds.has(q.id)));
  const seen = shuffleArray(candidatePool.filter((q) => seenIds.has(q.id)));

  // 依單元輪流抽取確保跨單元平衡
  const byUnit = new Map<number, QuizQuestion[]>();
  for (const u of selectedUnits) {
    byUnit.set(u.unitNumber, []);
  }
  for (const q of [...unseen, ...seen]) {
    byUnit.get(q.unitNumber)?.push(q);
  }

  const picked: QuizQuestion[] = [];
  const usedStems = new Set<string>();
  let cursor = 0;
  let safety = 0;

  while (picked.length < count && safety < candidatePool.length + 50) {
    safety++;
    const u = selectedUnits[cursor % selectedUnits.length];
    cursor++;
    const bucket = byUnit.get(u.unitNumber);
    if (!bucket || bucket.length === 0) continue;
    const nextQ = bucket.shift()!;
    if (usedStems.has(nextQ.question)) continue;
    usedStems.add(nextQ.question);
    picked.push(nextQ);
  }

  return shuffleArray(picked);
}
