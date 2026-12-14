import type {
  CurriculumDocument,
  CurriculumUnit,
  KnowledgeFactRow,
  KnowledgeFactTable,
  QuizQuestion,
} from '../types/quiz';

function deterministicShuffle<T>(items: T[], seedNum: number): T[] {
  const arr = [...items];
  let s = (seedNum * 9301 + 49297) % 233280;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickDistinctRows(
  rows: KnowledgeFactRow[],
  target: KnowledgeFactRow,
  count: number,
  seed: number,
  byField: 'value' | 'subject'
): KnowledgeFactRow[] {
  const candidates = rows.filter(
    (r) => r.subject !== target.subject && r.value !== target.value
  );
  const shuffled = deterministicShuffle(candidates, seed);
  const picked: KnowledgeFactRow[] = [];
  const usedVals = new Set<string>([target[byField]]);

  for (const c of shuffled) {
    if (!usedVals.has(c[byField])) {
      usedVals.add(c[byField]);
      picked.push(c);
      if (picked.length === count) break;
    }
  }
  return picked;
}

/**
 * 將單一 KnowledgeFactTable 自動展開成 5 種月考常見題型（正向單選、反向單選、正確是非、錯誤是非、配對挑錯單選）
 * 每個題目皆有穩定 ID，方便瀏覽器紀錄「已做過題目」不重複抽題。
 */
export function expandKnowledgeTable(
  doc: CurriculumDocument,
  unit: CurriculumUnit,
  table: KnowledgeFactTable
): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  const rows = table.rows;
  if (rows.length < 4) return out;

  const baseMeta = {
    grade: doc.grade,
    semester: doc.semester,
    subject: doc.subject,
    subjectLabel: doc.subjectLabel,
    unitNumber: unit.unitNumber,
    unitTitle: `第 ${unit.unitNumber} 單元：${unit.title}`,
    source: 'builtin_table' as const,
  };

  // 統計哪些 value 是唯一對應單一 subject（只有唯一對應時才產生反向題，確保單選題唯一正解不具爭議）
  const valueCount = new Map<string, number>();
  for (const r of rows) {
    valueCount.set(r.value, (valueCount.get(r.value) || 0) + 1);
  }

  rows.forEach((row, idx) => {
    const distractorsByVal = pickDistinctRows(rows, row, 3, idx * 17 + unit.unitNumber, 'value');

    // 1. 正向單選題
    if (distractorsByVal.length === 3) {
      const options = deterministicShuffle(
        [row.value, ...distractorsByVal.map((d) => d.value)],
        idx * 31 + 7
      );
      out.push({
        ...baseMeta,
        id: `kt_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${table.tableId}_fwd_${idx}`,
        type: 'single_choice',
        question: table.forwardPromptTpl.replace('{subject}', row.subject),
        options,
        answer: row.value,
        explanation: `「${row.subject}」對應的是「${row.value}」。${row.extraDetail}`,
      });
    }

    // 2. 反向單選題（僅當該屬性對應唯一主體，或抽出的誘答項擁有不同屬性值時產生）
    if ((valueCount.get(row.value) || 0) === 1) {
      const distractorsBySub = pickDistinctRows(rows, row, 3, idx * 23 + 11, 'subject');
      if (distractorsBySub.length === 3) {
        const options = deterministicShuffle(
          [row.subject, ...distractorsBySub.map((d) => d.subject)],
          idx * 41 + 13
        );
        out.push({
          ...baseMeta,
          id: `kt_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${table.tableId}_rev_${idx}`,
          type: 'single_choice',
          question: table.reversePromptTpl.replace('{value}', row.value),
          options,
          answer: row.subject,
          explanation: `符合「${row.value}」的是「${row.subject}」。${row.extraDetail}`,
        });
      }
    } else {
      // 多對一分類題（例如：下列哪一個屬於「酸性」？1個同類 + 3個不同類）
      const diffCategorySubs = rows.filter((r) => r.value !== row.value);
      const shuffledDiff = deterministicShuffle(diffCategorySubs, idx * 29 + 5).slice(0, 3);
      if (shuffledDiff.length === 3) {
        const options = deterministicShuffle(
          [row.subject, ...shuffledDiff.map((d) => d.subject)],
          idx * 43 + 9
        );
        out.push({
          ...baseMeta,
          id: `kt_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${table.tableId}_cls_${idx}`,
          type: 'single_choice',
          question: table.reversePromptTpl.replace('{value}', row.value),
          options,
          answer: row.subject,
          explanation: `「${row.subject}」屬於「${row.value}」；其他選項如「${shuffledDiff[0].subject}」則是「${shuffledDiff[0].value}」。`,
        });
      }
    }

    // 3. 正確是非題
    out.push({
      ...baseMeta,
      id: `kt_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${table.tableId}_tft_${idx}`,
      type: 'true_false',
      question: table.trueFalseTpl
        .replace('{subject}', row.subject)
        .replace('{value}', row.value),
      options: ['⭕ 正確', '❌ 錯誤'],
      answer: '⭕ 正確',
      explanation: `敘述正確！${row.extraDetail}`,
    });

    // 4. 錯誤是非題（張冠李戴陷阱題）
    if (distractorsByVal.length >= 1) {
      const wrongRow = distractorsByVal[0];
      out.push({
        ...baseMeta,
        id: `kt_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${table.tableId}_tff_${idx}`,
        type: 'true_false',
        question: table.trueFalseTpl
          .replace('{subject}', row.subject)
          .replace('{value}', wrongRow.value),
        options: ['⭕ 正確', '❌ 錯誤'],
        answer: '❌ 錯誤',
        explanation: `敘述錯誤！「${row.subject}」應該是「${row.value}」才對喔！（${wrongRow.value} 是「${wrongRow.subject}」的特徵）`,
      });
    }

    // 5. 月考經典題型：「下列哪一項敘述是錯誤的？」（3 真 + 1 假）
    const otherTrueRows = rows.filter((r) => r.subject !== row.subject);
    if (otherTrueRows.length >= 3 && distractorsByVal.length >= 1) {
      const threeTrue = deterministicShuffle(otherTrueRows, idx * 53 + 3).slice(0, 3);
      const wrongVal = distractorsByVal[distractorsByVal.length - 1];
      const falseStatement = `${row.subject}：${wrongVal.value}`;
      const trueStatements = threeTrue.map((t) => `${t.subject}：${t.value}`);
      const options = deterministicShuffle([falseStatement, ...trueStatements], idx * 61 + 19);

      out.push({
        ...baseMeta,
        id: `kt_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${table.tableId}_err_${idx}`,
        type: 'single_choice',
        question: `關於「${table.topicName}」的配對與說明，下列哪一個選項是「錯誤」的？`,
        options,
        answer: falseStatement,
        explanation: `「${row.subject}」正確應為「${row.value}」，而不是「${wrongVal.value}」。${row.extraDetail}`,
      });
    }
  });

  return out;
}

/**
 * 取得某個單元所有的「內建靜態題 ＋ 知識表展開題」
 */
export function getUnitExpandedStaticPool(
  doc: CurriculumDocument,
  unit: CurriculumUnit
): QuizQuestion[] {
  const staticItems: QuizQuestion[] = (unit.staticQuestions || []).map((sq, idx) => ({
    id: `st_${doc.grade}s${doc.semester}_${doc.subject}_u${unit.unitNumber}_${idx}`,
    grade: doc.grade,
    semester: doc.semester,
    subject: doc.subject,
    subjectLabel: doc.subjectLabel,
    unitNumber: unit.unitNumber,
    unitTitle: `第 ${unit.unitNumber} 單元：${unit.title}`,
    type: sq.type,
    mathCategory: sq.mathCategory,
    question: sq.question,
    options: sq.type === 'true_false' ? ['⭕ 正確', '❌ 錯誤'] : sq.options,
    answer: sq.answer,
    unitSuffix: sq.unitSuffix || '',
    explanation: sq.explanation,
    source: 'builtin_static',
  }));

  const expandedFromTables = (unit.knowledgeTables || []).flatMap((tb) =>
    expandKnowledgeTable(doc, unit, tb)
  );

  return [...staticItems, ...expandedFromTables];
}
