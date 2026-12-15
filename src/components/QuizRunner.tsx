import React from 'react';
import type { QuizQuestion } from '../types/quiz';

interface QuizRunnerProps {
  scopeLabel: string;
  questions: QuizQuestion[];
  answers: Record<string, string>;
  graded: boolean;
  gardenRewardMsg?: string | null;
  onSelectAnswer: (questionId: string, val: string) => void;
  onSubmitQuiz: () => void;
  onRetrySameQuiz: () => void;
  onBackToSetup: () => void;
  onRegenerateZeroToken: () => void;
}

/**
 * 將全形數字、空白與分數斜線正規化後再比對答案（100% 前端批改，0 Token）
 */
export function isAnswerCorrect(q: QuizQuestion, rawUserAns: string | undefined): boolean {
  if (!rawUserAns) return false;
  const normalize = (s: string) =>
    s
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/／/g, '/')
      .replace(/％/g, '%')
      .replace(/\s+/g, '')
      .toLowerCase();

  return normalize(rawUserAns) === normalize(q.answer);
}

const SOURCE_BADGE: Record<QuizQuestion['source'], string> = {
  builtin_formula: '動態公式題 · 0 Token',
  builtin_table: '內建知識庫 · 0 Token',
  builtin_static: '內建精選題 · 0 Token',
  ai_cached: '本機 AI 快取 · 0 Token',
  ai_live: 'Gemini 即時新題',
};

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  scopeLabel,
  questions,
  answers,
  graded,
  gardenRewardMsg,
  onSelectAnswer,
  onSubmitQuiz,
  onRetrySameQuiz,
  onBackToSetup,
  onRegenerateZeroToken,
}) => {
  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <div className="mb-2 text-lg font-bold text-slate-700">目前還沒有產生試卷喔！</div>
        <p className="mb-5 text-sm text-slate-500">請先到「1. 出題設定」選擇單元範圍並點選出題按鈕。</p>
        <button
          type="button"
          onClick={onBackToSetup}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          前往出題設定
        </button>
      </div>
    );
  }

  const correctCount = questions.filter((q) => isAnswerCorrect(q, answers[q.id])).length;
  const score = Math.round((correctCount / questions.length) * 100);
  const answeredCount = questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-bold text-blue-800 sm:text-sm">
          {scopeLabel}
        </div>
        <div className="text-xs font-medium text-slate-500">
          已作答 {answeredCount} / {questions.length} 題
        </div>
      </div>

      {graded && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
          <div>
            <div className="text-xs font-bold text-blue-800">
              {correctCount === questions.length
                ? '🎉 太厲害了！全部答對滿分！'
                : '批改完成！答錯的題目已自動收錄至「錯題本」'}
            </div>
            <div className="mt-1 text-2xl font-extrabold text-blue-700 sm:text-3xl">
              得分：{score} 分（答對 {correctCount} / {questions.length} 題）
            </div>
            {gardenRewardMsg && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                {gardenRewardMsg}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onRetrySameQuiz}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              🔄 重寫本卷
            </button>
            <button
              type="button"
              onClick={onRegenerateZeroToken}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 sm:text-sm"
            >
              ⚡ 同範圍再抽一卷 (0 Token)
            </button>
            <button
              type="button"
              onClick={onBackToSetup}
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 sm:text-sm"
            >
              ⚙️ 調整範圍
            </button>
          </div>
        </div>
      )}

      {/* 題目卡片列表（外層套用 quiz-text 支援一年級懶載入注音字型） */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const userAns = answers[q.id] || '';
          const ok = isAnswerCorrect(q, userAns);
          const cardBorder = !graded
            ? 'border-slate-200 bg-white'
            : ok
              ? 'border-emerald-400 bg-emerald-50/20'
              : 'border-rose-300 bg-rose-50/20';

          const typeLabel =
            q.type === 'single_choice'
              ? '單選題'
              : q.type === 'true_false'
                ? '是非題'
                : '填充計算題';

          return (
            <div
              key={q.id}
              className={`rounded-2xl border-2 p-5 shadow-xs transition sm:p-6 ${cardBorder}`}
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold">
                  第 {idx + 1} 題 · {q.unitTitle}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                    {typeLabel}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-400">
                    {SOURCE_BADGE[q.source]}
                  </span>
                </div>
              </div>

              <div className="quiz-text quiz-stem mb-4 text-lg font-bold text-slate-800 sm:text-xl">
                {q.question}
              </div>

              {q.options && q.options.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const isPicked = userAns === opt;
                    const isCorrectOpt = opt === q.answer;

                    let btnStyle =
                      'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40';
                    let badgeStyle = 'bg-slate-100 text-slate-600';

                    if (!graded && isPicked) {
                      btnStyle = 'border-blue-600 bg-blue-50 font-semibold text-blue-900';
                      badgeStyle = 'bg-blue-600 text-white';
                    } else if (graded) {
                      if (isCorrectOpt) {
                        btnStyle = 'border-emerald-600 bg-emerald-50 font-bold text-emerald-950';
                        badgeStyle = 'bg-emerald-600 text-white';
                      } else if (isPicked) {
                        btnStyle = 'border-rose-500 bg-rose-50 text-rose-900';
                        badgeStyle = 'bg-rose-500 text-white';
                      }
                    }

                    return (
                      <button
                        key={`${q.id}_opt_${oi}`}
                        type="button"
                        disabled={graded}
                        onClick={() => onSelectAnswer(q.id, opt)}
                        className={`quiz-text quiz-option flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-base transition ${btnStyle}`}
                      >
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-sans text-xs font-bold ${badgeStyle}`}
                        >
                          {letters[oi] || oi + 1}
                        </span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="quiz-text text-sm font-semibold text-slate-600">答案：</span>
                  <input
                    type="text"
                    name={`quiz_fill_${q.id}`}
                    autoComplete="off"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-form-type="other"
                    inputMode="decimal"
                    disabled={graded}
                    value={userAns}
                    onChange={(e) => onSelectAnswer(q.id, e.target.value)}
                    placeholder="請輸入答案"
                    className="w-44 rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2 text-lg font-bold text-slate-800 focus:border-blue-600 focus:outline-none disabled:bg-slate-100"
                  />
                  {q.unitSuffix && (
                    <span className="quiz-text text-base font-semibold text-slate-700">
                      {q.unitSuffix}
                    </span>
                  )}
                  {graded && (
                    <span
                      className={`ml-2 text-sm font-bold ${
                        ok ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {ok
                        ? '✔ 答對了！'
                        : `✘ 正確答案：${q.answer}${q.unitSuffix ? ' ' + q.unitSuffix : ''}`}
                    </span>
                  )}
                </div>
              )}

              {graded && (
                <div className="quiz-text mt-4 rounded-xl border-l-4 border-blue-600 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 sm:text-base">
                  <strong className="text-blue-800">💡 白話詳解：</strong>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!graded && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onSubmitQuiz}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-4 text-lg font-bold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-indigo-700"
          >
            ✅ 交卷批改並看詳解
          </button>
        </div>
      )}
    </div>
  );
};
