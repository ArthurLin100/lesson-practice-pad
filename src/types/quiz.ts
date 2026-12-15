export type SubjectId = 'math' | 'life' | 'sci' | 'soc';

export type QuestionType = 'single_choice' | 'true_false' | 'fill_in';

export type Difficulty = 'basic' | 'exam' | 'advanced';

export type MathStyle = 'mixed' | 'calc_only' | 'word_only';

export type QuestionSource = 'builtin_static' | 'builtin_formula' | 'builtin_table' | 'ai_cached' | 'ai_live';

export interface ManifestSubject {
  id: SubjectId;
  label: string;
  icon: string;
  semesters: {
    1?: string; // 相對於 public/curricula/ 的路徑
    2?: string;
  };
}

export interface ManifestGrade {
  grade: number;
  label: string;
  available: boolean;
  defaultZhuyin: boolean;
  subjects: ManifestSubject[];
}

export interface CurriculumManifest {
  academicYear: string;
  publisher: string;
  updatedAt: string;
  grades: ManifestGrade[];
}

/**
 * 結構化知識配對表：讓自然、社會、生活每個單元自動展開數十道不重複考題（正考、反考、是非、挑錯）
 */
export interface KnowledgeFactRow {
  subject: string;       // 主體名稱（例如：「檸檬水」、「瑠公圳」、「馬鈴薯」）
  value: string;         // 對應屬性值（例如：「酸性（紅石蕊不變、藍石蕊變紅）」、「郭錫瑠於臺北盆地興建」、「塊莖（莖繁殖）」）
  extraDetail: string;   // 解析補充說明
}

export interface KnowledgeFactTable {
  tableId: string;
  topicName: string;
  subjectLabel: string;        // 主體欄位名稱（例如：「水溶液名稱」、「水利設施」、「植物名稱」）
  valueLabel: string;          // 屬性欄位名稱（例如：「酸鹼性質與石蕊試紙變化」、「興建者與地區」、「無性繁殖部位」）
  forwardPromptTpl: string;    // 正向題幹模板，含 {subject}，例如：「下列關於「{subject}」的敘述或性質，哪一個是正確的？」
  reversePromptTpl: string;    // 反向題幹模板，含 {value}，例如：「具有「{value}」這項特徵的，主要是下列哪一個？」
  trueFalseTpl: string;        // 是非題模板，含 {subject} 與 {value}，例如：「「{subject}」的特徵或性質為：{value}。」
  rows: KnowledgeFactRow[];
}

export interface StaticSeedQuestion {
  type: QuestionType;
  subtopic?: string;
  mathCategory?: 'calc' | 'word';
  question: string;
  options?: string[];
  answer: string;
  unitSuffix?: string;
  explanation: string;
}

export interface CurriculumUnit {
  unitNumber: number;
  title: string;
  weeks?: number[];
  generatorKey?: string;       // 對應前端數學公式產生器代號
  subtopics: string[];
  objectives: string[];
  staticQuestions: StaticSeedQuestion[];
  knowledgeTables?: KnowledgeFactTable[];
}

export interface CurriculumDocument {
  academicYear: string;
  publisher: string;
  grade: number;
  semester: 1 | 2;
  subject: SubjectId;
  subjectLabel: string;
  unitPrefix: string;          // 例如 "第 {n} 單元" 或 "主題 {n}"
  gradeConstraints: string[];  // 防超綱護欄規則
  units: CurriculumUnit[];
}

export interface QuizQuestion {
  id: string;
  grade: number;
  semester: 1 | 2;
  subject: SubjectId;
  subjectLabel: string;
  unitNumber: number;
  unitTitle: string;
  type: QuestionType;
  mathCategory?: 'calc' | 'word';
  question: string;
  options?: string[];
  answer: string;
  unitSuffix?: string;
  explanation: string;
  source: QuestionSource;
}

export interface WrongQuestionRecord {
  recordId: string;
  question: QuizQuestion;
  userAnswer: string;
  wrongCount: number;
  lastWrongAt: string;
}

export type GeminiModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.8-flash'
  | 'gemini-4-hydrogen'
  | 'gemini-4-neon';

export interface GeminiSettings {
  apiKey: string;
  model: GeminiModelId;
}

export interface PracticeLogEntry {
  date: string; // 本地日期 YYYY-MM-DD
  grade: number;
  count: number;
}

