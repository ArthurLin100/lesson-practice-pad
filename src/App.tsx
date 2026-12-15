import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CurriculumDocument,
  CurriculumManifest,
  Difficulty,
  GeminiSettings,
  MathStyle,
  PracticeLogEntry,
  QuizQuestion,
  SubjectId,
  WrongQuestionRecord,
} from './types/quiz';
import { fetchCurriculumDocument, fetchManifest } from './services/curriculumLoader';
import { ensureZhuyinFontLoaded } from './services/fontLoader';
import { generateQuizWithGemini } from './services/gemini';
import {
  appendToAiCachedPool,
  clearSeenQuestionIds,
  clearWrongBook,
  computePracticeStats,
  consumeApiKeyFromUrlHash,
  loadGeminiSettings,
  loadPracticeLogs,
  loadUiPrefs,
  loadWrongBook,
  markQuestionsSeen,
  recordPracticeQuestions,
  recordWrongAnswers,
  removeWrongRecord,
  saveGeminiSettings,
  saveUiPrefs,
} from './services/storage';
import { computeGardenProgress } from './components/PlantGardenSvg';
import { assembleZeroTokenQuiz, getScopeZeroTokenStats } from './generators/quizAssembler';
import { SetupPanel } from './components/SetupPanel';
import { isAnswerCorrect, QuizRunner } from './components/QuizRunner';
import { WrongBook } from './components/WrongBook';
import { ApiKeyModal } from './components/ApiKeyModal';

type TabKey = 'setup' | 'quiz' | 'wrong';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('setup');
  const [manifest, setManifest] = useState<CurriculumManifest | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumDocument | null>(null);
  const [loadingCurriculum, setLoadingCurriculum] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const initialPrefs = useMemo(() => loadUiPrefs(), []);
  const [hasSavedHistory, setHasSavedHistory] = useState<boolean>(
    initialPrefs.hasSavedHistory
  );
  const restoredInitialRangeRef = useRef<boolean>(false);
  const isWarmupQuizRef = useRef<boolean>(false);

  const [grade, setGrade] = useState<number>(initialPrefs.grade);
  const [semester, setSemester] = useState<1 | 2>(initialPrefs.semester);
  const [subject, setSubject] = useState<SubjectId>(initialPrefs.subject);

  const [zhuyinEnabled, setZhuyinEnabled] = useState<boolean>(initialPrefs.grade <= 2);
  const [zhuyinLoading, setZhuyinLoading] = useState<boolean>(false);

  const [startUnitIdx, setStartUnitIdx] = useState<number>(initialPrefs.startUnitIdx);
  const [endUnitIdx, setEndUnitIdx] = useState<number>(initialPrefs.endUnitIdx);
  const [selectedSubtopics, setSelectedSubtopics] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('exam');
  const [mathStyle, setMathStyle] = useState<MathStyle>('mixed');
  const [customNote, setCustomNote] = useState<string>('');
  const [statsRefreshTick, setStatsRefreshTick] = useState<number>(0);

  const [quizScopeLabel, setQuizScopeLabel] = useState<string>('');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState<boolean>(false);
  const [gardenRewardMsg, setGardenRewardMsg] = useState<string | null>(null);
  const [generatingAi, setGeneratingAi] = useState<boolean>(false);

  const [wrongRecords, setWrongRecords] = useState<WrongQuestionRecord[]>(() => loadWrongBook());
  const [practiceLogs, setPracticeLogs] = useState<PracticeLogEntry[]>(() => loadPracticeLogs());
  const [geminiSettings, setGeminiSettings] = useState<GeminiSettings>(() => loadGeminiSettings());
  const [settingsModalOpen, setSettingsModalOpen] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // 初始化：檢查網址 #key=... 自動匯入，並載入 manifest.json
  useEffect(() => {
    if (consumeApiKeyFromUrlHash()) {
      setGeminiSettings(loadGeminiSettings());
      showToast('🔑 已從專屬連結自動匯入 Gemini API Key 並清除網址！');
    }

    fetchManifest()
      .then((m) => setManifest(m))
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : String(err)));
  }, []);

  // 當注音模式開啟時才懶載入 BpmfIansui 字型（五年級預設關閉，0 流量負擔）
  useEffect(() => {
    if (!zhuyinEnabled) return;
    let cancelled = false;
    setZhuyinLoading(true);
    ensureZhuyinFontLoaded().finally(() => {
      if (!cancelled) setZhuyinLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [zhuyinEnabled]);

  // 切換年級、學期、科目時按需載入對應的課綱 JSON
  useEffect(() => {
    if (!manifest) return;
    const gradeEntry = manifest.grades.find((g) => g.grade === grade && g.available) || manifest.grades.find((g) => g.available)!;
    if (gradeEntry.grade !== grade) {
      setGrade(gradeEntry.grade);
      return;
    }

    let subEntry = gradeEntry.subjects.find((s) => s.id === subject);
    if (!subEntry) {
      subEntry = gradeEntry.subjects[0];
      setSubject(subEntry.id);
      return;
    }

    const relPath = subEntry.semesters[semester];
    if (!relPath) {
      setCurriculum(null);
      setLoadingCurriculum(false);
      return;
    }

    setLoadingCurriculum(true);
    setErrorMsg(null);

    fetchCurriculumDocument(relPath)
      .then((doc) => {
        setCurriculum(doc);
        const maxIdx = Math.max(0, doc.units.length - 1);
        let nextStart = 0;
        let nextEnd = Math.min(2, maxIdx);

        if (!restoredInitialRangeRef.current) {
          restoredInitialRangeRef.current = true;
          if (initialPrefs.hasSavedHistory) {
            nextStart = Math.min(initialPrefs.startUnitIdx, maxIdx);
            nextEnd = Math.min(Math.max(nextStart, initialPrefs.endUnitIdx), maxIdx);
          } else {
            // 全新裝置無紀錄時，預設鎖定最基礎的一年級上學期第 1 單元
            nextStart = 0;
            nextEnd = 0;
          }
        } else {
          saveUiPrefs({
            grade,
            semester,
            subject,
            startUnitIdx: nextStart,
            endUnitIdx: nextEnd,
          });
          setHasSavedHistory(true);
        }

        setStartUnitIdx(nextStart);
        setEndUnitIdx(nextEnd);
        const initialSubs = doc.units
          .slice(nextStart, nextEnd + 1)
          .flatMap((u) => u.subtopics.map((s) => `${u.unitNumber}:${s}`));
        setSelectedSubtopics(initialSubs);
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        setLoadingCurriculum(false);
      });
  }, [manifest, grade, semester, subject, initialPrefs]);

  const handleSelectGrade = (nextGrade: number) => {
    setGrade(nextGrade);
    const meta = manifest?.grades.find((g) => g.grade === nextGrade);
    if (meta) {
      setZhuyinEnabled(meta.defaultZhuyin);
      if (!meta.subjects.some((s) => s.id === subject)) {
        setSubject(meta.subjects[0].id);
      }
    }
  };

  const handleChangeRange = (nextStart: number, nextEnd: number) => {
    setStartUnitIdx(nextStart);
    setEndUnitIdx(nextEnd);
    saveUiPrefs({
      grade,
      semester,
      subject,
      startUnitIdx: nextStart,
      endUnitIdx: nextEnd,
    });
    setHasSavedHistory(true);
    if (curriculum) {
      const subs = curriculum.units
        .slice(nextStart, nextEnd + 1)
        .flatMap((u) => u.subtopics.map((s) => `${u.unitNumber}:${s}`));
      setSelectedSubtopics(subs);
    }
  };

  const handleToggleSubtopic = (key: string) => {
    setSelectedSubtopics((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const selectedUnits = useMemo(() => {
    if (!curriculum) return [];
    return curriculum.units.slice(startUnitIdx, endUnitIdx + 1);
  }, [curriculum, startUnitIdx, endUnitIdx]);

  const zeroTokenStats = useMemo(() => {
    void statsRefreshTick;
    if (!curriculum || selectedUnits.length === 0) return null;
    return getScopeZeroTokenStats(curriculum, selectedUnits, mathStyle);
  }, [curriculum, selectedUnits, mathStyle, statsRefreshTick]);

  const buildScopeTitle = (modeTag: string) => {
    if (!curriculum || selectedUnits.length === 0) return modeTag;
    const firstU = selectedUnits[0].unitNumber;
    const lastU = selectedUnits[selectedUnits.length - 1].unitNumber;
    const rangeStr =
      firstU === lastU
        ? `第 ${firstU} ${curriculum.unitPrefix}`
        : `第 ${firstU}～${lastU} ${curriculum.unitPrefix}`;
    const styleStr =
      curriculum.subject === 'math'
        ? mathStyle === 'calc_only'
          ? ' · 純計算題'
          : mathStyle === 'word_only'
            ? ' · 應用題'
            : ''
        : '';
    return `📘 ${curriculum.grade}年級${curriculum.semester === 1 ? '上' : '下'} · ${curriculum.publisher}${curriculum.subjectLabel} · ${rangeStr}${styleStr}（${modeTag}）`;
  };

  const launchQuiz = (questions: QuizQuestion[], label: string) => {
    setQuizQuestions(questions);
    setQuizScopeLabel(label);
    setUserAnswers({});
    setGraded(false);
    setGardenRewardMsg(null);
    setActiveTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistCurrentScope = () => {
    saveUiPrefs({
      grade,
      semester,
      subject,
      startUnitIdx,
      endUnitIdx,
    });
    setHasSavedHistory(true);
  };

  const handleQuickWarmup = () => {
    if (!curriculum || selectedUnits.length === 0) return;
    setErrorMsg(null);
    isWarmupQuizRef.current = true;
    persistCurrentScope();
    const qs = assembleZeroTokenQuiz({
      doc: curriculum,
      selectedUnits,
      count: 5,
      mathStyle: 'mixed',
      choiceAndTrueFalseOnly: true,
    });
    const firstU = selectedUnits[0].unitNumber;
    const lastU = selectedUnits[selectedUnits.length - 1].unitNumber;
    const rangeStr =
      firstU === lastU
        ? `第 ${firstU} ${curriculum.unitPrefix}`
        : `第 ${firstU}～${lastU} ${curriculum.unitPrefix}`;
    launchQuiz(
      qs,
      `🔥 暖身 5 題 · ${curriculum.grade}年級${curriculum.semester === 1 ? '上' : '下'} · ${curriculum.publisher}${curriculum.subjectLabel} · ${rangeStr}`
    );
  };

  const handleStartZeroTokenQuiz = () => {
    if (!curriculum || selectedUnits.length === 0) return;
    setErrorMsg(null);
    isWarmupQuizRef.current = false;
    persistCurrentScope();
    const qs = assembleZeroTokenQuiz({
      doc: curriculum,
      selectedUnits,
      count: questionCount,
      mathStyle,
    });
    launchQuiz(qs, buildScopeTitle('0 Token 內建／公式題'));
  };

  const handleStartAiQuiz = async () => {
    if (!curriculum || selectedUnits.length === 0) return;
    if (!geminiSettings.apiKey.trim()) {
      setSettingsModalOpen(true);
      return;
    }
    setErrorMsg(null);
    isWarmupQuizRef.current = false;
    persistCurrentScope();
    setGeneratingAi(true);
    try {
      const qs = await generateQuizWithGemini({
        settings: geminiSettings,
        curriculum,
        selectedUnits,
        selectedSubtopics,
        questionCount,
        difficulty,
        mathStyle,
        customNote,
      });
      const added = appendToAiCachedPool(qs);
      setStatsRefreshTick((t) => t + 1);
      if (added > 0) {
        showToast(`✨ 已生成新題，並自動將 ${added} 題存入本機免額度快取池！`);
      }
      launchQuiz(qs, buildScopeTitle('Gemini AI 命題'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (graded) return;
    setGraded(true);
    markQuestionsSeen(quizQuestions.map((q) => q.id));

    const prevStats = computePracticeStats(practiceLogs, 'all');
    const prevGarden = computeGardenProgress(prevStats.totalDrops);

    const nextLogs = recordPracticeQuestions(quizQuestions);
    setPracticeLogs(nextLogs);

    const nextStats = computePracticeStats(nextLogs, 'all');
    const nextGarden = computeGardenProgress(nextStats.totalDrops);
    const gained = nextStats.totalDrops - prevStats.totalDrops;
    const sunBonus = gained > quizQuestions.length ? '（含今日陽光 +10💧）' : '';

    if (nextGarden.harvestedTotal > prevGarden.harvestedTotal) {
      setGardenRewardMsg(
        `🏆 獲得 +${gained}💧${sunBonus}！恭喜收成「${prevGarden.currentPlant.emoji} ${prevGarden.currentPlant.name}」，已播下新種子「${nextGarden.currentPlant.emoji} ${nextGarden.currentPlant.name}」！`
      );
    } else if (nextGarden.stage.lv > prevGarden.stage.lv) {
      setGardenRewardMsg(
        `🌱 獲得 +${gained}💧${sunBonus}！「${nextGarden.currentPlant.emoji} ${nextGarden.currentPlant.name}」長大升級為 Lv.${nextGarden.stage.lv}（${nextGarden.stage.title}）！`
      );
    } else {
      setGardenRewardMsg(
        `💧 小花園澆水 +${gained}💧${sunBonus}！目前 ${nextGarden.cycleDrops}/120💧（${nextGarden.nextMilestoneText}）`
      );
    }

    const wrongs = quizQuestions
      .filter((q) => !isAnswerCorrect(q, userAnswers[q.id]))
      .map((q) => ({ question: q, userAnswer: userAnswers[q.id] || '' }));

    if (wrongs.length > 0) {
      setWrongRecords(recordWrongAnswers(wrongs));
    }
    setStatsRefreshTick((t) => t + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeExactWrong = (records: WrongQuestionRecord[]) => {
    const qs = records.slice(0, 20).map((r) => r.question);
    if (qs.length > 0) {
      setZhuyinEnabled(qs[0].grade <= 2);
      launchQuiz(qs, `📕 錯題本直接重測（共 ${qs.length} 題 · 0 Token）`);
    }
  };

  const handleGenerateAiSimilarFromWrong = async (records: WrongQuestionRecord[]) => {
    if (records.length === 0 || !manifest) return;
    if (!geminiSettings.apiKey.trim()) {
      setSettingsModalOpen(true);
      return;
    }

    const first = records[0].question;
    const sameScopeSeeds = records
      .filter(
        (r) =>
          r.question.grade === first.grade &&
          r.question.semester === first.semester &&
          r.question.subject === first.subject
      )
      .map((r) => r.question);

    const gMeta = manifest.grades.find((g) => g.grade === first.grade);
    const sMeta = gMeta?.subjects.find((s) => s.id === first.subject);
    const path = sMeta?.semesters[first.semester];
    if (!path) return;

    setGeneratingAi(true);
    setErrorMsg(null);
    try {
      const targetDoc = await fetchCurriculumDocument(path);
      const unitNums = new Set(sameScopeSeeds.map((q) => q.unitNumber));
      const units = targetDoc.units.filter((u) => unitNums.has(u.unitNumber));
      const activeUnits = units.length > 0 ? units : [targetDoc.units[0]];

      const qs = await generateQuizWithGemini({
        settings: geminiSettings,
        curriculum: targetDoc,
        selectedUnits: activeUnits,
        selectedSubtopics: activeUnits.flatMap((u) =>
          u.subtopics.map((s) => `${u.unitNumber}:${s}`)
        ),
        questionCount: Math.min(10, Math.max(5, sameScopeSeeds.length * 2)),
        difficulty: 'exam',
        mathStyle: 'mixed',
        customNote: '請針對學生的錯題弱點觀念更換數字與問法進行變形演練',
        weaknessSeeds: sameScopeSeeds,
      });

      appendToAiCachedPool(qs);
      setZhuyinEnabled(first.grade <= 2);
      setStatsRefreshTick((t) => t + 1);
      launchQuiz(qs, `🎯 ${first.grade}年級${first.subjectLabel} · 錯題弱點 AI 變形測驗`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className={zhuyinEnabled ? 'zhuyin-mode min-h-screen' : 'min-h-screen'}>
      {/* 頂部導覽列 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-lg text-white shadow-xs">
              📘
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-800">
                Lesson Practice Pad
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                115 學年度 · 南一版國小課後練習
              </div>
            </div>
          </div>

          <nav className="flex gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'setup', label: '1. 出題設定' },
                { id: 'quiz', label: '2. 線上作答' },
                { id: 'wrong', label: `3. 錯題本 (${wrongRecords.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                  activeTab === t.id
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZhuyinEnabled((v) => !v)}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                zhuyinEnabled
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-300 bg-white text-slate-600 hover:border-blue-400'
              }`}
            >
              ㄅㄆㄇ 注音：{zhuyinEnabled ? (zhuyinLoading ? '載入中...' : '開') : '關'}
            </button>

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-500"
            >
              ⚙️ Gemini 設定{geminiSettings.apiKey ? ' ✔' : ''}
            </button>
          </div>
        </div>
      </header>

      {/* 主內容區 */}
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-16">
        {toastMsg && (
          <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 sm:text-sm">
            {toastMsg}
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 sm:text-sm">
            <span>⚠️ {errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="shrink-0 text-rose-500 hover:text-rose-800"
            >
              ✕
            </button>
          </div>
        )}

        {!manifest ? (
          <div className="py-16 text-center text-sm text-slate-500">正在初始化題庫系統...</div>
        ) : (
          <>
            {activeTab === 'setup' && (
              <SetupPanel
                manifest={manifest}
                curriculum={curriculum}
                loadingCurriculum={loadingCurriculum}
                grade={grade}
                semester={semester}
                subject={subject}
                startUnitIdx={startUnitIdx}
                endUnitIdx={endUnitIdx}
                selectedSubtopics={selectedSubtopics}
                questionCount={questionCount}
                difficulty={difficulty}
                mathStyle={mathStyle}
                customNote={customNote}
                zeroTokenStats={zeroTokenStats}
                practiceLogs={practiceLogs}
                hasSavedHistory={hasSavedHistory}
                generatingAi={generatingAi}
                onSelectGrade={handleSelectGrade}
                onSelectSemester={setSemester}
                onSelectSubject={setSubject}
                onChangeRange={handleChangeRange}
                onToggleSubtopic={handleToggleSubtopic}
                onChangeCount={setQuestionCount}
                onChangeDifficulty={setDifficulty}
                onChangeMathStyle={setMathStyle}
                onChangeNote={setCustomNote}
                onQuickWarmup={handleQuickWarmup}
                onStartZeroTokenQuiz={handleStartZeroTokenQuiz}
                onStartAiQuiz={handleStartAiQuiz}
                onResetSeenHistory={() => {
                  clearSeenQuestionIds();
                  setStatsRefreshTick((t) => t + 1);
                  showToast('已重置作答過紀錄，可重新抽取全部內建題庫！');
                }}
              />
            )}

            {activeTab === 'quiz' && (
              <QuizRunner
                scopeLabel={quizScopeLabel}
                questions={quizQuestions}
                answers={userAnswers}
                graded={graded}
                gardenRewardMsg={gardenRewardMsg}
                onSelectAnswer={(qId, val) =>
                  setUserAnswers((prev) => ({ ...prev, [qId]: val }))
                }
                onSubmitQuiz={handleSubmitQuiz}
                onRetrySameQuiz={() => {
                  setUserAnswers({});
                  setGraded(false);
                  setGardenRewardMsg(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackToSetup={() => setActiveTab('setup')}
                onRegenerateZeroToken={() =>
                  isWarmupQuizRef.current
                    ? handleQuickWarmup()
                    : handleStartZeroTokenQuiz()
                }
              />
            )}

            {activeTab === 'wrong' && (
              <WrongBook
                records={wrongRecords}
                generatingAi={generatingAi}
                onPracticeExactWrong={handlePracticeExactWrong}
                onGenerateAiSimilar={handleGenerateAiSimilarFromWrong}
                onRemoveRecord={(id) => setWrongRecords(removeWrongRecord(id))}
                onClearAll={() => {
                  clearWrongBook();
                  setWrongRecords([]);
                }}
              />
            )}
          </>
        )}
      </main>

      <ApiKeyModal
        open={settingsModalOpen}
        settings={geminiSettings}
        onSave={(next) => {
          saveGeminiSettings(next);
          setGeminiSettings(next);
          showToast('✅ Gemini API 設定已儲存於本機瀏覽器！');
        }}
        onClose={() => setSettingsModalOpen(false)}
      />
    </div>
  );
};

export default App;
