import type {
  GeminiSettings,
  QuizQuestion,
  SubjectId,
  WrongQuestionRecord,
} from '../types/quiz';

const KEYS = {
  SETTINGS: 'lpp_gemini_settings_v1',
  AI_POOL: 'lpp_ai_question_pool_v1',
  SEEN_IDS: 'lpp_seen_question_ids_v1',
  WRONG_BOOK: 'lpp_wrong_book_v1',
  PREFS: 'lpp_ui_prefs_v1',
};

export interface UiPreferences {
  grade: number;
  semester: 1 | 2;
  subject: SubjectId;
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

export function loadUiPrefs(): UiPreferences {
  try {
    const raw = localStorage.getItem(KEYS.PREFS);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        grade: Number(p.grade) || 5,
        semester: p.semester === 2 ? 2 : 1,
        subject: p.subject || 'math',
      };
    }
  } catch {
    // ignore
  }
  return { grade: 5, semester: 1, subject: 'math' };
}

export function saveUiPrefs(prefs: UiPreferences): void {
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
