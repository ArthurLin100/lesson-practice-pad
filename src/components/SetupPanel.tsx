import React from 'react';
import type {
  CurriculumDocument,
  CurriculumManifest,
  CurriculumUnit,
  Difficulty,
  MathStyle,
  PracticeLogEntry,
  SubjectId,
} from '../types/quiz';
import type { ZeroTokenStats } from '../generators/quizAssembler';
import { PracticeStatsStrip } from './PracticeStatsStrip';

interface SetupPanelProps {
  manifest: CurriculumManifest;
  curriculum: CurriculumDocument | null;
  loadingCurriculum: boolean;
  grade: number;
  semester: 1 | 2;
  subject: SubjectId;
  startUnitIdx: number;
  endUnitIdx: number;
  selectedSubtopics: string[];
  questionCount: number;
  difficulty: Difficulty;
  mathStyle: MathStyle;
  customNote: string;
  zeroTokenStats: ZeroTokenStats | null;
  practiceLogs: PracticeLogEntry[];
  hasSavedHistory: boolean;
  generatingAi: boolean;
  onSelectGrade: (g: number) => void;
  onSelectSemester: (s: 1 | 2) => void;
  onSelectSubject: (sub: SubjectId) => void;
  onChangeRange: (startIdx: number, endIdx: number) => void;
  onToggleSubtopic: (key: string) => void;
  onChangeCount: (count: number) => void;
  onChangeDifficulty: (diff: Difficulty) => void;
  onChangeMathStyle: (style: MathStyle) => void;
  onChangeNote: (note: string) => void;
  onQuickWarmup: () => void;
  onStartZeroTokenQuiz: () => void;
  onStartAiQuiz: () => void;
  onResetSeenHistory: () => void;
}

export const SetupPanel: React.FC<SetupPanelProps> = ({
  manifest,
  curriculum,
  loadingCurriculum,
  grade,
  semester,
  subject,
  startUnitIdx,
  endUnitIdx,
  selectedSubtopics,
  questionCount,
  difficulty,
  mathStyle,
  customNote,
  zeroTokenStats,
  practiceLogs,
  hasSavedHistory,
  generatingAi,
  onSelectGrade,
  onSelectSemester,
  onSelectSubject,
  onChangeRange,
  onToggleSubtopic,
  onChangeCount,
  onChangeDifficulty,
  onChangeMathStyle,
  onChangeNote,
  onQuickWarmup,
  onStartZeroTokenQuiz,
  onStartAiQuiz,
  onResetSeenHistory,
}) => {
  const activeGradeMeta = manifest.grades.find((g) => g.grade === grade) || manifest.grades[0];
  const units: CurriculumUnit[] = curriculum?.units || [];
  const activeUnits = units.slice(startUnitIdx, endUnitIdx + 1);
  const prefixLabel = curriculum?.unitPrefix || '單元';

  const warmupRangeText =
    activeUnits.length === 0
      ? '載入中...'
      : activeUnits.length === 1
        ? `第 ${activeUnits[0].unitNumber} ${prefixLabel}（${activeUnits[0].title}）`
        : `第 ${activeUnits[0].unitNumber}～${activeUnits[activeUnits.length - 1].unitNumber} ${prefixLabel}`;

  return (
    <div className="space-y-4">
      {/* 精巧版「數字＋近 14 天趨勢折線圖」合一區塊 */}
      <PracticeStatsStrip
        logs={practiceLogs}
        availableGrades={manifest.grades.filter((g) => g.available)}
      />

      {/* 🚀 一鍵暖身快練列（5 題純是非／選擇、依上次進度或預設一年級最基礎單元） */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50/90 to-orange-50/80 px-4 py-3 shadow-2xs sm:px-5">
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-amber-950">
            🔥 暖身快練 · 5 題是非／選擇（免打字秒出）
          </div>
          <div className="mt-0.5 truncate text-xs text-amber-800/90">
            {hasSavedHistory ? '依上次設定：' : '尚無紀錄（預設最基礎入門）：'}
            <span className="font-semibold">
              {grade}年級{semester === 1 ? '上' : '下'} · {curriculum?.subjectLabel || ''} ·{' '}
              {warmupRangeText}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={!curriculum || loadingCurriculum || generatingAi}
          onClick={onQuickWarmup}
          className="shrink-0 cursor-pointer rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm shadow-orange-500/20 transition hover:from-amber-600 hover:to-orange-600 disabled:opacity-50"
        >
          🚀 一鍵出題（5 題）
        </button>
      </div>

      {/* STEP 1：年級、學期、科目 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-1.5 text-xs font-bold tracking-wider text-blue-600 uppercase">
          STEP 1 · 選擇年級、學期與科目
        </div>
        <h2 className="mb-4 text-lg font-bold text-slate-800">今天要幫哪個年級出題？</h2>

        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
          {manifest.grades.map((g) => {
            const isSelected = g.grade === grade;
            return (
              <button
                key={g.grade}
                type="button"
                disabled={!g.available}
                onClick={() => g.available && onSelectGrade(g.grade)}
                title={g.available ? `${g.label}（已內建）` : '保留擴充彈性：於 public/curricula 放入 JSON 即可啟用'}
                className={`rounded-xl border-2 px-2 py-3 text-center transition ${
                  !g.available
                    ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 opacity-60'
                    : isSelected
                      ? 'border-blue-600 bg-blue-50/80 font-bold text-blue-700 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                <div className="text-sm sm:text-base">{g.label}</div>
                <div className={`mt-0.5 text-[11px] ${isSelected ? 'text-blue-600' : 'text-slate-400'}`}>
                  {g.available ? `${manifest.academicYear} ${manifest.publisher}已內建` : '預留擴充'}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-500">學期</div>
            <div className="flex gap-2">
              {([1, 2] as const).map((sem) => {
                const selected = semester === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => onSelectSemester(sem)}
                    className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    {sem === 1 ? '上學期' : '下學期'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <div className="mb-2 text-xs font-semibold text-slate-500">
              科目（依年級課綱自動切換）
            </div>
            <div className="flex flex-wrap gap-2">
              {activeGradeMeta.subjects.map((sub) => {
                const selected = subject === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onSelectSubject(sub.id)}
                    className={`min-w-[110px] flex-1 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    {sub.icon} {sub.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2：指定第幾課到第幾課 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-1.5 text-xs font-bold tracking-wider text-blue-600 uppercase">
          STEP 2 · 指定第幾{prefixLabel}到第幾{prefixLabel}
        </div>
        <h2 className="mb-4 text-lg font-bold text-slate-800">選擇考試或複習範圍</h2>

        {loadingCurriculum || !curriculum ? (
          <div className="py-8 text-center text-sm text-slate-500">正在讀取課綱與內建題庫...</div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-sm font-medium text-slate-600">從</span>
              <select
                value={startUnitIdx}
                onChange={(e) => {
                  const nextStart = Number(e.target.value);
                  onChangeRange(nextStart, Math.max(nextStart, endUnitIdx));
                }}
                className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                {units.map((u, idx) => (
                  <option key={u.unitNumber} value={idx}>
                    第 {u.unitNumber} {prefixLabel}：{u.title}
                  </option>
                ))}
              </select>
              <span className="text-sm font-medium text-slate-600">到</span>
              <select
                value={endUnitIdx}
                onChange={(e) => {
                  const nextEnd = Number(e.target.value);
                  onChangeRange(Math.min(startUnitIdx, nextEnd), nextEnd);
                }}
                className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                {units.map((u, idx) => (
                  <option key={u.unitNumber} value={idx}>
                    第 {u.unitNumber} {prefixLabel}：{u.title}
                  </option>
                ))}
              </select>
            </div>

            {/* 快速範圍捷徑 */}
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChangeRange(0, 0)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600"
              >
                ⚡ 只練第 1 {prefixLabel}
              </button>
              <button
                type="button"
                onClick={() => onChangeRange(0, Math.floor((units.length - 1) / 2))}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600"
              >
                ⚡ 前半學期（期中考範圍）
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeRange(Math.floor(units.length / 2), Math.max(0, units.length - 1))
                }
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600"
              >
                ⚡ 後半學期（期末考範圍）
              </button>
              <button
                type="button"
                onClick={() => onChangeRange(0, Math.max(0, units.length - 1))}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600"
              >
                ⚡ 全學期總複習
              </button>
            </div>

            {/* 小節勾選清單 */}
            <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="mb-2 text-xs font-bold text-slate-500">
                📋 本次納入出題的小節重點（若某小節老師還沒教到，可取消勾選供 AI 出題參考）
              </div>
              <div className="space-y-3">
                {activeUnits.map((u) => (
                  <div key={u.unitNumber}>
                    <div className="mb-1.5 text-sm font-bold text-slate-700">
                      第 {u.unitNumber} {prefixLabel}：{u.title}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {u.subtopics.map((sub) => {
                        const key = `${u.unitNumber}:${sub}`;
                        const checked = selectedSubtopics.includes(key);
                        return (
                          <label
                            key={key}
                            className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleSubtopic(key)}
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span>{sub}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              name="quiz_custom_note"
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              data-form-type="other"
              value={customNote}
              onChange={(e) => onChangeNote(e.target.value)}
              placeholder="選填 AI 出題補充備註：例如「這次月考老師強調公因數分裝應用題，數字不要太大」"
              className="mt-3 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </>
        )}
      </div>

      {/* STEP 3：題數、數學題目形式與雙出題按鈕 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-3 text-xs font-bold tracking-wider text-blue-600 uppercase">
          STEP 3 · 題數、題型與難度
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-500">出題數量</div>
            <div className="flex gap-2">
              {[5, 10, 15, 20].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onChangeCount(cnt)}
                  className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-semibold transition ${
                    questionCount === cnt
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {cnt} 題
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-500">難度設定（AI 新題適用）</div>
            <div className="flex gap-2">
              {(
                [
                  { id: 'basic', label: '基礎練習' },
                  { id: 'exam', label: '月考模擬' },
                  { id: 'advanced', label: '素養進階' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onChangeDifficulty(d.id)}
                  className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-semibold transition ${
                    difficulty === d.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 僅數學科顯示：可指定「只出純計算題、不出應用題」 */}
        {subject === 'math' && (
          <div className="mt-4 border-t border-dashed border-slate-200 pt-4">
            <div className="mb-2 text-xs font-semibold text-slate-500">
              🔢 數學題目形式（僅數學科顯示）
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {(
                [
                  {
                    id: 'mixed',
                    title: '計算＋應用混合',
                    sub: '貼近學校月考比例',
                  },
                  {
                    id: 'calc_only',
                    title: '純計算題（不出應用題）',
                    sub: '直球算式 · 0 Token 秒出',
                  },
                  {
                    id: 'word_only',
                    title: '專練文字應用題',
                    sub: '訓練讀懂題意與列式',
                  },
                ] as const
              ).map((item) => {
                const selected = mathStyle === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeMathStyle(item.id)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-center transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50 font-bold text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <div className="text-sm">{item.title}</div>
                    <div className={`mt-0.5 text-[11px] ${selected ? 'text-blue-600' : 'text-slate-400'}`}>
                      {item.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 本範圍免額度題庫量即時提示 */}
        {zeroTokenStats && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
            <div>
              💡 目前勾選範圍內建題庫：
              {zeroTokenStats.hasInfiniteFormula ? (
                <strong className="ml-1">
                  動態隨機算式無限題 ＋ 觀念題 {zeroTokenStats.staticAndTableCount + zeroTokenStats.aiCachedCount} 題
                </strong>
              ) : (
                <strong className="ml-1">
                  共 {zeroTokenStats.staticAndTableCount + zeroTokenStats.aiCachedCount} 題（其中尚未做過{' '}
                  {zeroTokenStats.unseenCount} 題）
                </strong>
              )}
            </div>
            {!zeroTokenStats.hasInfiniteFormula &&
              zeroTokenStats.unseenCount === 0 &&
              zeroTokenStats.staticAndTableCount > 0 && (
                <button
                  type="button"
                  onClick={onResetSeenHistory}
                  className="underline hover:text-emerald-700"
                >
                  重置已做紀錄重新刷一輪
                </button>
              )}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={generatingAi || !curriculum}
            onClick={onStartZeroTokenQuiz}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3.5 text-base font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50"
          >
            ⚡ 秒出練習題（內建／公式 0 Token）
          </button>

          <button
            type="button"
            disabled={generatingAi || !curriculum}
            onClick={onStartAiQuiz}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3.5 text-base font-bold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
          >
            {generatingAi ? '⏳ Gemini 正在命題中...' : '✨ AI 產生新題（Gemini）'}
          </button>
        </div>
      </div>
    </div>
  );
};
