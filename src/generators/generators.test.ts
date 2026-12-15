import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { CurriculumDocument, CurriculumManifest } from '../types/quiz';
import { getUnitExpandedStaticPool } from './knowledgeExpander';
import { generateParametricMathQuestions } from './mathGenerator';
import { isAnswerCorrect } from '../components/QuizRunner';

const PUBLIC_CURRICULA = path.resolve(__dirname, '../../public/curricula');

describe('Curriculum JSONs & Zero-Token Generators', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(PUBLIC_CURRICULA, 'manifest.json'), 'utf-8')
  ) as CurriculumManifest;

  it('loads all available curricula in manifest and expands valid built-in questions', () => {
    let totalStaticExpanded = 0;

    for (const gradeEntry of manifest.grades.filter((g) => g.available)) {
      for (const subEntry of gradeEntry.subjects) {
        for (const sem of [1, 2] as const) {
          const rel = subEntry.semesters[sem];
          expect(rel).toBeTruthy();
          const fullPath = path.join(PUBLIC_CURRICULA, rel!);
          const doc = JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as CurriculumDocument;

          expect(doc.units.length).toBeGreaterThan(0);

          for (const unit of doc.units) {
            const expanded = getUnitExpandedStaticPool(doc, unit);
            expect(expanded.length).toBeGreaterThan(0);
            totalStaticExpanded += expanded.length;

            for (const q of expanded) {
              expect(q.question.length).toBeGreaterThan(3);
              expect(q.explanation.length).toBeGreaterThan(3);
              if (q.type === 'single_choice' || q.type === 'true_false') {
                expect(q.options).toBeDefined();
                expect(q.options!).toContain(q.answer);
                // 確保單選題選項沒有重複字串
                expect(new Set(q.options!).size).toBe(q.options!.length);
              } else if (q.type === 'fill_in') {
                // 非數學科嚴禁出現任何填空題；數學科填充題答案必須為唯一純數字、小數或最簡分數
                expect(doc.subject).toBe('math');
                expect(q.answer).toMatch(/^-?\d+(\.\d+)?(\/\d+)?$/);
              }
            }
          }
        }
      }
    }

    // 確保靜態與知識表展開題庫總量突破兩千五百題規模（涵蓋 1、2、5、6 年級共 20 冊）
    expect(totalStaticExpanded).toBeGreaterThan(2500);
  });

  it('generates pure calculation questions only when mathStyle is calc_only, and all fill_in answers are strictly numeric', () => {
    const mathFiles = [
      'g1-s1-math.json',
      'g1-s2-math.json',
      'g2-s1-math.json',
      'g2-s2-math.json',
      'g5-s1-math.json',
      'g5-s2-math.json',
      'g6-s1-math.json',
      'g6-s2-math.json',
    ];
    for (const file of mathFiles) {
      const doc = JSON.parse(
        fs.readFileSync(path.join(PUBLIC_CURRICULA, '115/nani', file), 'utf-8')
      ) as CurriculumDocument;

      const calcQs = generateParametricMathQuestions(doc, doc.units, 40, 'calc_only');
      expect(calcQs.length).toBe(40);
      for (const q of calcQs) {
        expect(q.mathCategory).toBe('calc');
        if (q.type === 'fill_in') {
          expect(q.answer).toMatch(/^-?\d+(\.\d+)?(\/\d+)?$/);
        }
        if (q.options) {
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options.length);
        }
      }

      const wordQs = generateParametricMathQuestions(doc, doc.units, 30, 'word_only');
      expect(wordQs.length).toBe(30);
      for (const q of wordQs) {
        expect(q.mathCategory).toBe('word');
        if (q.type === 'fill_in') {
          expect(q.answer).toMatch(/^-?\d+(\.\d+)?(\/\d+)?$/);
        }
        if (q.options) {
          expect(q.options).toContain(q.answer);
        }
      }
    }
  });

  it('normalizes full-width digits and whitespace during local answer grading', () => {
    const sampleQ = {
      id: 't1',
      grade: 5,
      semester: 1 as const,
      subject: 'math' as const,
      subjectLabel: '數學',
      unitNumber: 4,
      unitTitle: '擴分、約分和通分',
      type: 'fill_in' as const,
      question: '約分 36/60',
      answer: '3/5',
      explanation: '除以 12',
      source: 'builtin_formula' as const,
    };

    expect(isAnswerCorrect(sampleQ, ' ３／５ ')).toBe(true);
    expect(isAnswerCorrect(sampleQ, '3/5')).toBe(true);
    expect(isAnswerCorrect(sampleQ, '6/10')).toBe(false);
  });

  it('computes 14-day daily counts, grade filter, and consecutive streak accurately', async () => {
    const { computePracticeStats } = await import('../services/storage');
    const mockToday = new Date(2026, 11, 15, 14, 0, 0); // 2026-12-15 local

    const logs = [
      { date: '2026-12-13', grade: 5, count: 10 },
      { date: '2026-12-14', grade: 5, count: 15 },
      { date: '2026-12-14', grade: 1, count: 5 },
      { date: '2026-12-15', grade: 1, count: 10 },
    ];

    const allStats = computePracticeStats(logs, 'all', mockToday);
    expect(allStats.todayCount).toBe(10);
    expect(allStats.totalCount).toBe(40);
    expect(allStats.streakDays).toBe(3);
    expect(allStats.dailySeries.length).toBe(14);
    expect(allStats.dailySeries[13].isToday).toBe(true);
    expect(allStats.dailySeries[13].count).toBe(10);

    // 五年級今天還沒做題，但昨天跟前天都有做，連續天數應維持 2 天不歸零
    const g5Stats = computePracticeStats(logs, 5, mockToday);
    expect(g5Stats.todayCount).toBe(0);
    expect(g5Stats.totalCount).toBe(25);
    expect(g5Stats.streakDays).toBe(2);
  });

  it('generates 5 choice/true-false only questions in quick warmup mode with zero fill_in', async () => {
    const { convertFillInToSingleChoice } = await import('./quizAssembler');

    for (const file of ['g1-s1-math.json', 'g5-s1-math.json', 'g5-s2-math.json']) {
      const doc = JSON.parse(
        fs.readFileSync(path.join(PUBLIC_CURRICULA, '115/nani', file), 'utf-8')
      ) as CurriculumDocument;

      const rawMath = generateParametricMathQuestions(doc, [doc.units[0]], 15, 'calc_only');
      const converted = rawMath.map((q) =>
        q.type === 'fill_in' ? convertFillInToSingleChoice(q) : q
      );

      for (const q of converted) {
        expect(['single_choice', 'true_false']).toContain(q.type);
        expect(q.options).toBeDefined();
        expect(q.options!.length).toBeGreaterThanOrEqual(2);
        expect(q.options!).toContain(q.answer);
        expect(new Set(q.options!).size).toBe(q.options!.length);
      }
    }
  });

  it('progresses garden plants through Lv.1-Lv.6, harvests at 120 drops, and unlocks golden pot on lap 2', async () => {
    const { computeGardenProgress } = await import('../components/PlantGardenSvg');

    const start = computeGardenProgress(0);
    expect(start.currentPlant.id).toBe('strawberry');
    expect(start.stage.lv).toBe(1);
    expect(start.harvestedTotal).toBe(0);

    // 第 1 天完成 5 題暖身（5題 + 10陽光 = 15💧）立刻破土發芽 Lv.2
    const day1 = computeGardenProgress(15);
    expect(day1.stage.lv).toBe(2);
    expect(day1.stage.title).toBe('新芽破土');

    // 累積 105💧 進入 Lv.6 豐收結果欣賞期
    const ripe = computeGardenProgress(105);
    expect(ripe.stage.lv).toBe(6);
    expect(ripe.currentPlant.id).toBe('strawberry');

    // 滿 120💧 收成第 1 株草莓，換種第 2 株陽光向日葵 Lv.1
    const nextPlant = computeGardenProgress(120);
    expect(nextPlant.harvestedTotal).toBe(1);
    expect(nextPlant.currentPlant.id).toBe('sunflower');
    expect(nextPlant.stage.lv).toBe(1);
    expect(nextPlant.isGoldenPot).toBe(false);

    // 8 株全收成（8 * 120 = 960💧）進入金色花盆二周目
    const lap2 = computeGardenProgress(960);
    expect(lap2.harvestedTotal).toBe(8);
    expect(lap2.isGoldenPot).toBe(true);
  });
});
