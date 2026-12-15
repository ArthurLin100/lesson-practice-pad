import React, { useState } from 'react';
import type { WrongQuestionRecord } from '../types/quiz';

interface WrongBookProps {
  records: WrongQuestionRecord[];
  generatingAi: boolean;
  onPracticeExactWrong: (selected: WrongQuestionRecord[]) => void;
  onGenerateAiSimilar: (selected: WrongQuestionRecord[]) => void;
  onRemoveRecord: (recordId: string) => void;
  onClearAll: () => void;
}

export const WrongBook: React.FC<WrongBookProps> = ({
  records,
  generatingAi,
  onPracticeExactWrong,
  onGenerateAiSimilar,
  onRemoveRecord,
  onClearAll,
}) => {
  const [filterGrade, setFilterGrade] = useState<number | 'all'>('all');

  const filtered =
    filterGrade === 'all'
      ? records
      : records.filter((r) => r.question.grade === filterGrade);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold tracking-wider text-blue-600 uppercase">
            LOCALSTORAGE · 本機錯題紀錄
          </div>
          <h2 className="mt-0.5 text-lg font-bold text-slate-800">
            📕 錯題複習本（不需登入，自動保存在此裝置）
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterGrade}
            onChange={(e) =>
              setFilterGrade(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">全部年級 ({records.length})</option>
            <option value={1}>一年級</option>
            <option value={2}>二年級</option>
            <option value={5}>五年級</option>
            <option value={6}>六年級</option>
          </select>

          {filtered.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onPracticeExactWrong(filtered)}
                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                ⚡ 直接重測這 {filtered.length} 題 (0 Token)
              </button>
              <button
                type="button"
                disabled={generatingAi}
                onClick={() => onGenerateAiSimilar(filtered)}
                className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {generatingAi ? '⏳ 生成中...' : '✨ AI 針對弱點出變形題'}
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                清空
              </button>
            </>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
          目前沒有錯題紀錄！作答交卷後，答錯的題目會自動收錄到這裡方便考前複習。
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rec) => {
            const q = rec.question;
            return (
              <div
                key={rec.recordId}
                className="rounded-xl border border-slate-200 bg-slate-50/40 p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-blue-100 px-2 py-0.5 font-bold text-blue-800">
                      {q.grade}年級{q.semester === 1 ? '上' : '下'} · {q.subjectLabel}
                    </span>
                    <span className="rounded bg-slate-200/80 px-2 py-0.5 font-semibold text-slate-700">
                      {q.unitTitle}
                    </span>
                    <span className="text-slate-400">
                      答錯 {rec.wrongCount} 次 · 最近：{rec.lastWrongAt}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveRecord(rec.recordId)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    ✔ 已學會移除
                  </button>
                </div>

                <div className="quiz-text mb-2 text-base font-bold text-slate-800">{q.question}</div>

                <div className="text-xs sm:text-sm">
                  <span className="font-semibold text-rose-600">
                    ✘ 上次作答：{rec.userAnswer || '（未填寫）'}
                  </span>
                  <span className="mx-2 text-slate-300">|</span>
                  <span className="font-bold text-emerald-700">
                    ✔ 正確答案：{q.answer}
                    {q.unitSuffix ? ` ${q.unitSuffix}` : ''}
                  </span>
                </div>

                <div className="quiz-text mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  💡 解析：{q.explanation}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
