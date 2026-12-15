import type {
  GeminiSettings,
  PracticeLogEntry,
  QuizQuestion,
  SubjectId,
  WrongQuestionRecord,
} from '../types/quiz';

const KEYS = {
  SETTINGS: 'lpp_gemini_settings_v1',
  AI_POOL: 'lpp_ai_question_pool_v1',
  SEEN_IDS: 'lpp_seen_question_ids_v1',
  WRONG_BOOK: 'lpp_wrong_book_v1',
  PRACTICE_LOGS: 'lpp_practice_logs_v1',
  PREFS: 'lpp_ui_prefs_v1',
};

export interface UiPreferences {
  grade: number;
  semester: 1 | 2;
  subject: SubjectId;
  startUnitIdx: number;
  endUnitIdx: number;
  hasSavedHistory: boolean;
}

const VALID_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-4-neon',
]);

export function loadGeminiSettings(): GeminiSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      const model = VALID_MODELS.has(parsed.model)
        ? (parsed.model as GeminiSettings['model'])
        : 'gemini-3.5-flash-lite';
      return {
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
        model,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { apiKey: '', model: 'gemini-3.5-flash-lite' };
}

export function saveGeminiSettings(settings: GeminiSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

/**
 * 支援家長透過 #key=AIza... 書籤傳送到小孩平板，點開自動寫入 localStorage 並清除網址列 Hash
 */
export function consumeApiKeyFromUrlHash(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash;
  if (!hash || !hash.includes('key=')) return false;

  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const incomingKey = params.get('key')?.trim();
  if (!incomingKey) return false;

  const current = loadGeminiSettings();
  saveGeminiSettings({ ...current, apiKey: incomingKey });
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return true;
}

/**
 * 讀取上次使用的科目與單元進度；若本機尚無任何紀錄，預設回傳最簡單的一年級上學期數學第 1 單元
 */
export function loadUiPrefs(): UiPreferences {
  try {
    const raw = localStorage.getItem(KEYS.PREFS);
    if (raw) {
      const p = JSON.parse(raw);
      const start = Number.isInteger(p.startUnitIdx) && p.startUnitIdx >= 0 ? p.startUnitIdx : 0;
      const end = Number.isInteger(p.endUnitIdx) && p.endUnitIdx >= start ? p.endUnitIdx : start;
      return {
        grade: Number(p.grade) || 1,
        semester: p.semester === 2 ? 2 : 1,
        subject: p.subject || 'math',
        startUnitIdx: start,
        endUnitIdx: end,
        hasSavedHistory: true,
      };
    }
  } catch {
    // ignore
  }
  return {
    grade: 1,
    semester: 1,
    subject: 'math',
    startUnitIdx: 0,
    endUnitIdx: 0,
    hasSavedHistory: false,
  };
}

export function saveUiPrefs(prefs: Omit<UiPreferences, 'hasSavedHistory'>): void {
  localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
}

// ==================== 本機 AI 題庫快取池（花過一次 Token 永久重用） ====================

export function loadAiCachedPool(): QuizQuestion[] {
  try {
    const raw = localStorage.getItem(KEYS.AI_POOL);
    return raw ? (JSON.parse(raw) as QuizQuestion[]) : [];
  } catch {
    return [];
  }
}

export function appendToAiCachedPool(newQuestions: QuizQuestion[]): number {
  const existing = loadAiCachedPool();
  const seenStems = new Set(existing.map((q) => `${q.grade}-${q.semester}-${q.subject}-${q.question.trim()}`));
  let added = 0;

  for (const q of newQuestions) {
    const signature = `${q.grade}-${q.semester}-${q.subject}-${q.question.trim()}`;
    if (!seenStems.has(signature)) {
      seenStems.add(signature);
      existing.push({ ...q, source: 'ai_cached' });
      added++;
    }
  }
  localStorage.setItem(KEYS.AI_POOL, JSON.stringify(existing));
  return added;
}

export function exportAiPoolAsJsonBlob(): string {
  const pool = loadAiCachedPool();
  return JSON.stringify(pool, null, 2);
}

// ==================== 已做過題目追蹤（優先抽還沒寫過的題） ====================

export function loadSeenQuestionIds(): Set<string> {
  try {
    const raw = localStorage.getItem(KEYS.SEEN_IDS);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

export function markQuestionsSeen(ids: string[]): void {
  const current = loadSeenQuestionIds();
  ids.forEach((id) => current.add(id));
  // 保留最近 5000 筆作答紀錄避免無限膨脹
  const arr = Array.from(current).slice(-5000);
  localStorage.setItem(KEYS.SEEN_IDS, JSON.stringify(arr));
}

export function clearSeenQuestionIds(): void {
  localStorage.removeItem(KEYS.SEEN_IDS);
}

// ==================== 本機錯題本 ====================

export function loadWrongBook(): WrongQuestionRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.WRONG_BOOK);
    return raw ? (JSON.parse(raw) as WrongQuestionRecord[]) : [];
  } catch {
    return [];
  }
}

export function recordWrongAnswers(
  items: { question: QuizQuestion; userAnswer: string }[]
): WrongQuestionRecord[] {
  if (items.length === 0) return loadWrongBook();
  const list = loadWrongBook();
  const now = new Date().toISOString().slice(0, 10);

  for (const { question, userAnswer } of items) {
    const key = `${question.grade}-${question.semester}-${question.subject}-${question.question.trim()}`;
    const existing = list.find(
      (r) =>
        `${r.question.grade}-${r.question.semester}-${r.question.subject}-${r.question.question.trim()}` ===
        key
    );
    if (existing) {
      existing.userAnswer = userAnswer;
      existing.wrongCount += 1;
      existing.lastWrongAt = now;
    } else {
      list.unshift({
        recordId: `wrong_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        question,
        userAnswer,
        wrongCount: 1,
        lastWrongAt: now,
      });
    }
  }

  localStorage.setItem(KEYS.WRONG_BOOK, JSON.stringify(list));
  return list;
}

export function removeWrongRecord(recordId: string): WrongQuestionRecord[] {
  const next = loadWrongBook().filter((r) => r.recordId !== recordId);
  localStorage.setItem(KEYS.WRONG_BOOK, JSON.stringify(next));
  return next;
}

export function clearWrongBook(): void {
  localStorage.removeItem(KEYS.WRONG_BOOK);
}

// ==================== 本機每日練習題數紀錄（純練習量與連續天數） ====================

export function toLocalDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadPracticeLogs(): PracticeLogEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.PRACTICE_LOGS);
    return raw ? (JSON.parse(raw) as PracticeLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordPracticeQuestions(
  questions: Pick<QuizQuestion, 'grade'>[],
  now: Date = new Date()
): PracticeLogEntry[] {
  if (questions.length === 0) return loadPracticeLogs();
  const dateKey = toLocalDateKey(now);
  const logs = loadPracticeLogs();

  for (const q of questions) {
    const existing = logs.find((item) => item.date === dateKey && item.grade === q.grade);
    if (existing) {
      existing.count += 1;
    } else {
      logs.push({ date: dateKey, grade: q.grade, count: 1 });
    }
  }

  localStorage.setItem(KEYS.PRACTICE_LOGS, JSON.stringify(logs));
  return logs;
}

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  count: number;
  isToday: boolean;
}

export interface ComputedPracticeStats {
  todayCount: number;
  streakDays: number;
  totalCount: number;
  activeDaysCount: number;
  totalDrops: number;
  peakDailyCount: number;
  dailySeries: DailySeriesPoint[];
}

export function computePracticeStats(
  logs: PracticeLogEntry[],
  gradeFilter: 'all' | number,
  now: Date = new Date()
): ComputedPracticeStats {
  const filtered =
    gradeFilter === 'all' ? logs : logs.filter((item) => item.grade === gradeFilter);

  const byDate = new Map<string, number>();
  let totalCount = 0;
  for (const item of filtered) {
    byDate.set(item.date, (byDate.get(item.date) || 0) + item.count);
    totalCount += item.count;
  }

  let activeDaysCount = 0;
  for (const cnt of byDate.values()) {
    if (cnt > 0) activeDaysCount += 1;
  }
  // 1題 = 1滴露水；每個有練習的日子額外獎勵「每日陽光 +10滴露水」
  const totalDrops = totalCount + activeDaysCount * 10;

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);
  const todayCount = byDate.get(todayKey) || 0;

  // 計算連續練習天數（若今天尚未作答但昨天有作答，保留進行中的連續紀錄不歸零）
  let streakDays = 0;
  const cursor = new Date(todayStart);
  if ((byDate.get(toLocalDateKey(cursor)) || 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((byDate.get(toLocalDateKey(cursor)) || 0) > 0) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // 產生近 14 天趨勢序列（由舊到新）
  const dailySeries: DailySeriesPoint[] = [];
  let peakDailyCount = 0;
  for (let offset = 13; offset >= 0; offset--) {
    const d = new Date(todayStart);
    d.setDate(d.getDate() - offset);
    const key = toLocalDateKey(d);
    const cnt = byDate.get(key) || 0;
    if (cnt > peakDailyCount) peakDailyCount = cnt;

    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dailySeries.push({
      dateKey: key,
      label: offset === 0 ? '今天' : `${mm}/${dd}`,
      count: cnt,
      isToday: offset === 0,
    });
  }

  return {
    todayCount,
    streakDays,
    totalCount,
    activeDaysCount,
    totalDrops,
    peakDailyCount,
    dailySeries,
  };
}

