import type {
  CurriculumDocument,
  CurriculumUnit,
  Difficulty,
  GeminiSettings,
  MathStyle,
  QuizQuestion,
} from '../types/quiz';

interface GenerateAiQuizParams {
  settings: GeminiSettings;
  curriculum: CurriculumDocument;
  selectedUnits: CurriculumUnit[];
  selectedSubtopics: string[];
  questionCount: number;
  difficulty: Difficulty;
  mathStyle: MathStyle;
  customNote: string;
  weaknessSeeds?: QuizQuestion[];
}

interface RawAiQuestion {
  unitNumber: number;
  type: 'single_choice' | 'true_false' | 'fill_in';
  mathCategory?: 'calc' | 'word';
  question: string;
  verificationSteps?: string;
  options?: string[];
  answer: string;
  unitSuffix?: string;
  explanation: string;
}

const DIFFICULTY_DESC: Record<Difficulty, string> = {
  basic: '基礎鞏固（直觀核心觀念、數字簡單好算）',
  exam: '學校月考模擬（貼近台灣國小段考常見陷阱與應用）',
  advanced: '素養進階（結合生活情境或兩步驟思考，但嚴格不超綱）',
};

/**
 * 呼叫瀏覽器端 Gemini REST API，採用三大省 Token 設計：
 * 1. 只傳入勾選的小節濃縮考點（不餵冗長課綱公文）
 * 2. 依科目動態開關 verificationSteps 與 thinkingBudget（非數學科關閉驗算草稿，省約 45%~50% Output Token）
 * 3. 嚴禁輸出注音符號（注音 100% 由前端 BpmfIansui 字型處理）
 */
export async function generateQuizWithGemini(params: GenerateAiQuizParams): Promise<QuizQuestion[]> {
  const {
    settings,
    curriculum,
    selectedUnits,
    selectedSubtopics,
    questionCount,
    difficulty,
    mathStyle,
    customNote,
    weaknessSeeds,
  } = params;

  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('請先點選右上角「Gemini 設定」填入 API Key，或改用左邊綠色的「⚡ 秒出練習題」！');
  }

  const isMath = curriculum.subject === 'math';
  const isSoc = curriculum.subject === 'soc';

  const unitDigest = selectedUnits
    .map((u) => {
      const activeSubs = u.subtopics.filter((s) => selectedSubtopics.includes(`${u.unitNumber}:${s}`));
      const subText = (activeSubs.length > 0 ? activeSubs : u.subtopics).join('、');
      return `- 第${u.unitNumber}單元《${u.title}》：${subText}（重點：${u.objectives.join('；')}）`;
    })
    .join('\n');

  const mathStyleRule = !isMath
    ? ''
    : mathStyle === 'calc_only'
      ? '\n【重要形式限制】本次指定「純計算題（不出應用題）」：所有題目只能是純算式、數值比大小、求公因數/公倍數/約分通分/幾何角度面積直接計算，禁止出現人物買東西等長篇文字情境應用題！'
      : mathStyle === 'word_only'
        ? '\n【重要形式限制】本次指定「專練文字應用題」：所有題目皆須包裝為生活情境文字應用題。'
        : '\n【題型比例】請混合「純計算題」與「生活文字應用題」。';

  const weaknessContext =
    weaknessSeeds && weaknessSeeds.length > 0
      ? `\n【錯題弱點加強】學生曾答錯以下觀念，請針對相同觀念更換數字與情境出變形題：\n${weaknessSeeds
          .slice(0, 6)
          .map((w, i) => `${i + 1}. (${w.unitTitle}) ${w.question} [正解：${w.answer}]`)
          .join('\n')}`
      : '';

  const noteContext = customNote.trim() ? `\n【家長補充叮嚀】${customNote.trim()}` : '';

  const questionTypeRule = isMath
    ? `2. 題型可包含：
   - "single_choice"（單選題）：options 必須剛好 4 個選項，answer 必須與其中一個選項文字「完全一字不差相同」。
   - "true_false"（是非題）：options 固定為 ["⭕ 正確", "❌ 錯誤"]，answer 為其中之一。
   - "fill_in"（數值填充題）：僅限答案「唯一且為純數字、小數或最簡分數（如 "12"、"3.5"、"3/5"）」的數學題使用！嚴禁出國字或答案不唯一的填空題；options 留空陣列 []，單位放在 unitSuffix（如 "公分"、"個"）。`
    : `2. 題型嚴格僅限以下兩種（嚴禁產生任何填空題）：
   - "single_choice"（單選題）：options 必須剛好 4 個選項，answer 必須與其中一個選項文字「完全一字不差相同」。
   - "true_false"（是非題）：options 固定為 ["⭕ 正確", "❌ 錯誤"]，answer 為其中之一。`;

  const socScopeRule = isSoc
    ? '\n- 【社會科防超綱鐵律】108 新課綱社會課本已大幅刪減舊課綱瑣碎背誦名詞。請「100% 嚴格限定」只能針對上方【出題範圍】小節與重點中「明確列出的人物、地名、建築、事件與概念」命題，絕對禁止自行延伸未列出的歷史人物、次要條約、宗族神明祖籍配對或國中史地名詞！'
    : '';

  const prompt = `你是台灣國小${curriculum.publisher}版（${curriculum.academicYear}學年度）資深命題老師。
請為「國小${curriculum.grade}年級第${curriculum.semester}學期・${curriculum.subjectLabel}」設計 ${questionCount} 道不重複的原創練習題。

【出題範圍】
${unitDigest}

【防超綱護欄】
${curriculum.gradeConstraints.map((c) => `- ${c}`).join('\n')}${socScopeRule}
- 難度：${DIFFICULTY_DESC[difficulty]}${mathStyleRule}${weaknessContext}${noteContext}

【格式與省 Token 嚴格規範】
1. 全程使用台灣繁體中文與國小課本慣用術語，**絕對不要在國字旁加任何注音符號**（前端已有注音字型）。
${questionTypeRule}
3. explanation 用國小${curriculum.grade}年級看得懂的簡短白話文（60字內）說明解法。`;

  // 動態 Schema：非數學科從結構上完全禁止 fill_in 填空題，且關閉 verificationSteps 省一半輸出 Token
  const allowedTypes = isMath
    ? ['single_choice', 'true_false', 'fill_in']
    : ['single_choice', 'true_false'];

  const itemProperties: Record<string, unknown> = {
    unitNumber: { type: 'INTEGER', description: '對應的單元編號' },
    type: { type: 'STRING', enum: allowedTypes },
    question: { type: 'STRING', description: '題幹文字（純國字不含注音）' },
  };

  const requiredFields = ['unitNumber', 'type', 'question'];

  if (isMath) {
    itemProperties.mathCategory = { type: 'STRING', enum: ['calc', 'word'] };
    itemProperties.verificationSteps = {
      type: 'STRING',
      description: '簡短列式驗算過程，確認數值與唯一正解無誤後再填寫 options 與 answer',
    };
    requiredFields.push('mathCategory', 'verificationSteps');
  }

  itemProperties.options = {
    type: 'ARRAY',
    items: { type: 'STRING' },
    description: 'single_choice 填 4 個選項；true_false 填 ["⭕ 正確", "❌ 錯誤"]；fill_in 填 []',
  };
  itemProperties.answer = { type: 'STRING', description: '標準答案' };
  itemProperties.unitSuffix = { type: 'STRING', description: 'fill_in 題型的單位後綴，無則填空字串' };
  itemProperties.explanation = { type: 'STRING', description: '給學生看的簡短白話解析' };

  requiredFields.push('options', 'answer', 'explanation');

  const generationConfig: Record<string, unknown> = {
    temperature: 0.65,
    responseMimeType: 'application/json',
    responseSchema: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: itemProperties,
        required: requiredFields,
      },
    },
  };

  // 自然/社會/生活觀念題將 Gemini 3.8 / 4 的思考層級降為 low（3.5-flash-lite 預設即為 minimal），加速回應並省 Output Token
  if (!isMath && settings.model !== 'gemini-3.5-flash-lite') {
    generationConfig.thinkingConfig = { thinkingLevel: 'low' };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${settings.model}:generateContent`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`Gemini API 呼叫失敗 (${res.status})：${errBody.slice(0, 220) || '請檢查 API Key 是否正確'}`);
  }

  const data = await res.json();
  const parts: Array<{ text?: string; thought?: boolean }> =
    data?.candidates?.[0]?.content?.parts || [];
  const answerPart = parts.find((p) => !p.thought && typeof p.text === 'string') || parts[0];
  const rawText: string | undefined = answerPart?.text;
  if (!rawText) {
    throw new Error('Gemini 未回傳有效題目內容，請稍後再試。');
  }

  const parsed = JSON.parse(rawText) as RawAiQuestion[];
  const unitMap = new Map(curriculum.units.map((u) => [u.unitNumber, u.title]));
  const fallbackUnit = selectedUnits[0];

  return parsed.map((item, idx) => {
    const unitNum = unitMap.has(item.unitNumber) ? item.unitNumber : fallbackUnit.unitNumber;
    const unitTitle = `第 ${unitNum} 單元：${unitMap.get(unitNum) || fallbackUnit.title}`;
    const normalizedOptions =
      item.type === 'true_false'
        ? ['⭕ 正確', '❌ 錯誤']
        : item.type === 'single_choice'
          ? item.options || []
          : undefined;

    return {
      id: `ai_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      grade: curriculum.grade,
      semester: curriculum.semester,
      subject: curriculum.subject,
      subjectLabel: curriculum.subjectLabel,
      unitNumber: unitNum,
      unitTitle,
      type: item.type,
      mathCategory: item.mathCategory,
      question: item.question.trim(),
      options: normalizedOptions,
      answer: String(item.answer).trim(),
      unitSuffix: item.unitSuffix?.trim() || '',
      explanation: item.explanation.trim(),
      source: 'ai_live',
    };
  });
}
