import type { CurriculumDocument, CurriculumUnit, MathStyle, QuizQuestion } from '../types/quiz';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function buildNumberChoices(correct: number, minVal = 0, step = 1, unit = ''): string[] {
  const set = new Set<number>([correct]);
  const offsets = [-3, -2, -1, 1, 2, 3, 4, -4, 5, 10, -10];
  for (const off of shuffle(offsets)) {
    const cand = correct + off * step;
    if (cand >= minVal && cand !== correct) {
      set.add(cand);
      if (set.size === 4) break;
    }
  }
  let fallback = correct + step;
  while (set.size < 4) {
    if (fallback >= minVal) set.add(fallback);
    fallback += step;
  }
  return shuffle(Array.from(set)).map((n) => `${n}${unit}`);
}

interface RawMathSeed {
  type: 'single_choice' | 'true_false' | 'fill_in';
  mathCategory: 'calc' | 'word';
  question: string;
  options?: string[];
  answer: string;
  unitSuffix?: string;
  explanation: string;
}

type UnitGeneratorFn = (category: 'calc' | 'word') => RawMathSeed;

const NAMES = ['小華', '小美', '阿明', '小安', '小宇', '小妍'];
const ITEMS_G1 = [
  { name: '草莓', unit: '顆' },
  { name: '貼紙', unit: '張' },
  { name: '鉛筆', unit: '枝' },
  { name: '餅乾', unit: '片' },
  { name: '積木', unit: '個' },
];

// ==================== 一年級上學期（9 單元） ====================

const G1S1_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 數到 10
  1: (cat) => {
    const n = randInt(2, 9);
    if (cat === 'calc') {
      const askNext = Math.random() < 0.5;
      const ans = askNext ? n + 1 : n - 1;
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `按照順序填填看：${askNext ? `${n - 1} → ${n} → （　　）` : `（　　） → ${n} → ${n + 1}`}`,
        answer: String(ans),
        explanation: `按照 1 到 10 的順序數，${n} 的${askNext ? '下一個' : '前一個'}數字是 ${ans}。`,
      };
    }
    const item = pickOne(ITEMS_G1);
    const icons = ['🍎', '⭐', '🎈', '🍓', '🧸'];
    const icon = pickOne(icons);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `數一數，下面一共有幾個圖案？「 ${icon.repeat(n)} 」`,
      options: buildNumberChoices(n, 1, 1, ` ${item.unit === '顆' ? '個' : '個'}`),
      answer: `${n} 個`,
      explanation: `一個一個點數，一共有 ${n} 個。`,
    };
  },
  // U2 比長短
  2: (cat) => {
    const a = randInt(4, 9);
    let b = randInt(3, 9);
    if (b === a) b = a + 1;
    const diff = Math.abs(a - b);
    if (cat === 'calc') {
      const ans = Math.max(a, b);
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `甲繩長 ${a} 格，乙繩長 ${b} 格，較長的繩子是幾格？`,
        options: buildNumberChoices(ans, 1, 1, ' 格'),
        answer: `${ans} 格`,
        explanation: `因為 ${Math.max(a, b)} 比 ${Math.min(a, b)} 大，所以較長的是 ${ans} 格。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `紅鉛筆和 ${a} 個迴紋針一樣長，藍鉛筆和 ${b} 個迴紋針一樣長，哪一枝鉛筆比較長？長幾個迴紋針？`,
      options: shuffle([
        `${a > b ? '紅鉛筆' : '藍鉛筆'}，多 ${diff} 個`,
        `${a > b ? '藍鉛筆' : '紅鉛筆'}，多 ${diff} 個`,
        `${a > b ? '紅鉛筆' : '藍鉛筆'}，多 ${diff + 1} 個`,
        `兩枝一樣長`,
      ]),
      answer: `${a > b ? '紅鉛筆' : '藍鉛筆'}，多 ${diff} 個`,
      explanation: `${Math.max(a, b)} 比 ${Math.min(a, b)} 多 ${diff}，所以${a > b ? '紅鉛筆' : '藍鉛筆'}比較長，多 ${diff} 個迴紋針。`,
    };
  },
  // U3 分與合
  3: (cat) => {
    const total = randInt(5, 10);
    const part1 = randInt(1, total - 1);
    const part2 = total - part1;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `填填看： ${total} 可以分成 ${part1} 和 （　　）`,
        answer: String(part2),
        explanation: `${total} 分成 ${part1} 和 ${part2}，因為 ${part1} 和 ${part2} 合起來是 ${total}。`,
      };
    }
    const person = pickOne(NAMES);
    const item = pickOne(ITEMS_G1);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `${person}要把 ${total} ${item.unit}${item.name}分裝在紅盤子和白盤子，紅盤子放 ${part1} ${item.unit}，白盤子要放幾${item.unit}？`,
      options: buildNumberChoices(part2, 1, 1, ` ${item.unit}`),
      answer: `${part2} ${item.unit}`,
      explanation: `${total} 可以分成 ${part1} 和 ${part2}，所以白盤子放 ${part2} ${item.unit}。`,
    };
  },
  // U4 順序和多少
  4: (cat) => {
    if (cat === 'calc') {
      const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 4);
      const askMax = Math.random() < 0.5;
      const ans = askMax ? Math.max(...nums) : Math.min(...nums);
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `比一比，下面四個數字中，哪一個數最${askMax ? '大' : '小'}？`,
        options: nums.map(String),
        answer: String(ans),
        explanation: `四個數裡面，最${askMax ? '大' : '小'}的數字是 ${ans}。`,
      };
    }
    const pos = randInt(4, 9);
    const frontCount = pos - 1;
    return {
      type: 'fill_in',
      mathCategory: 'word',
      question: `小朋友排隊上車，${pickOne(NAMES)}排在「第 ${pos} 個」，請問他前面有幾個人？`,
      answer: String(frontCount),
      unitSuffix: '個人',
      explanation: `排在第 ${pos} 個，扣掉自己 1 人，前面有第 1 到第 ${frontCount} 個，共 ${frontCount} 個人。`,
    };
  },
  // U5 數到 30
  5: (cat) => {
    const a = randInt(12, 28);
    if (cat === 'calc') {
      const b = a + (Math.random() < 0.5 ? randInt(1, 3) : -randInt(1, 3));
      const ans = Math.max(a, b);
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `比較大小：「 ${a} 」和「 ${b} 」哪一個數比較大？`,
        options: shuffle([String(a), String(b), String(Math.min(a, b) - 1), '一樣大']),
        answer: String(ans),
        explanation: `先比十位再比個位，${ans} 比較大。`,
      };
    }
    const tens = randInt(1, 2);
    const ones = randInt(1, 9);
    const total = tens * 10 + ones;
    return {
      type: 'fill_in',
      mathCategory: 'word',
      question: `桌上有 ${tens} 捆十枝裝的吸管，還有散裝的 ${ones} 枝吸管，合起來一共有幾枝吸管？`,
      answer: String(total),
      unitSuffix: '枝',
      explanation: `${tens} 個十是 ${tens * 10}，再加上 ${ones} 個一，合起來是 ${total} 枝。`,
    };
  },
  // U6 加一加（10以內加法）
  6: (cat) => {
    const a = randInt(1, 8);
    const b = randInt(1, 10 - a);
    const ans = a + b;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${a} ＋ ${b} ＝ （　　）`,
        answer: String(ans),
        explanation: `${a} 往上數 ${b} 就是 ${ans}，所以 ${a} ＋ ${b} ＝ ${ans}。`,
      };
    }
    const item = pickOne(ITEMS_G1);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `書包裡原本有 ${a} ${item.unit}${item.name}，媽媽又放進 ${b} ${item.unit}，現在一共有幾${item.unit}${item.name}？`,
      options: buildNumberChoices(ans, 1, 1, ` ${item.unit}`),
      answer: `${ans} ${item.unit}`,
      explanation: `把原本的加上又放進去的：${a} ＋ ${b} ＝ ${ans}（${item.unit}）。`,
    };
  },
  // U7 認識形狀
  7: (cat) => {
    const shapes = [
      { name: '三角形', feat: '有 3 個尖尖的角和 3 條直直的邊' },
      { name: '正方形', feat: '4 條邊都一樣長，且有 4 個方方的角' },
      { name: '長方形', feat: '有 4 個方方的角，上下對邊一樣長、左右對邊一樣長' },
      { name: '圓形', feat: '邊緣彎彎圓圓的，沒有尖尖的角' },
    ];
    const target = pickOne(shapes);
    if (cat === 'calc') {
      const c1 = randInt(2, 5);
      const c2 = randInt(2, 5);
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `圖畫上有 ${c1} 個正方形和 ${c2} 個三角形，這兩種圖形合起來共有幾個？`,
        answer: String(c1 + c2),
        unitSuffix: '個',
        explanation: `${c1} ＋ ${c2} ＝ ${c1 + c2} 個圖形。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `摸摸看圖形卡：「${target.feat}」，請問這是哪一種平面圖形？`,
      options: shuffle(shapes.map((s) => s.name)),
      answer: target.name,
      explanation: `${target.name}的特徵就是「${target.feat}」。`,
    };
  },
  // U8 減一減與加減應用
  8: (cat) => {
    const a = randInt(4, 10);
    const b = randInt(1, a - 1);
    const ans = a - b;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${a} － ${b} ＝ （　　）`,
        answer: String(ans),
        explanation: `從 ${a} 拿走 ${b} 剩下 ${ans}，所以 ${a} － ${b} ＝ ${ans}。`,
      };
    }
    const item = pickOne(ITEMS_G1);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `盤子裡有 ${a} ${item.unit}${item.name}，${pickOne(NAMES)}吃掉了 ${b} ${item.unit}，還剩下幾${item.unit}？`,
      options: buildNumberChoices(ans, 0, 1, ` ${item.unit}`),
      answer: `${ans} ${item.unit}`,
      explanation: `全部 ${a} ${item.unit}扣掉吃掉的 ${b} ${item.unit}：${a} － ${b} ＝ ${ans}（${item.unit}）。`,
    };
  },
  // U9 讀鐘錶
  9: (cat) => {
    const h = randInt(1, 10);
    const isHalf = Math.random() < 0.5;
    if (cat === 'calc') {
      const altHour = h === 6 ? 9 : 6;
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: isHalf
          ? `時鐘的長針指著 6，短針指在 ${h} 和 ${h + 1} 中間，請問是幾點幾分？`
          : `時鐘的長針指著 12，短針指著 ${h}，請問是幾點鐘？`,
        options: isHalf
          ? shuffle([`${h} 點半`, `${h + 1} 點半`, `${h} 點整`, `${altHour} 點半`])
          : shuffle([`${h} 點整`, `${h} 點半`, `12 點整`, `${h + 1} 點整`]),
        answer: isHalf ? `${h} 點半` : `${h} 點整`,
        explanation: isHalf
          ? `長針指著 6 代表「半點」，短針走過 ${h} 到 ${h} 和 ${h + 1} 中間，所以是 ${h} 點半。`
          : `長針指著 12 代表「整點」，短針指著 ${h} 就是 ${h} 點整。`,
      };
    }
    return {
      type: 'fill_in',
      mathCategory: 'word',
      question: `${pickOne(NAMES)}下午 ${h} 點開始看故事書，看了 1 小時後結束，結束時是下午幾點？`,
      answer: String(h + 1),
      unitSuffix: '點',
      explanation: `${h} 點再過 1 小時，${h} ＋ 1 ＝ ${h + 1} 點。`,
    };
  },
};

// ==================== 一年級下學期（9 單元） ====================

const G1S2_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 數到 100
  1: (cat) => {
    const tens = randInt(2, 9);
    const ones = randInt(0, 9);
    const num = tens * 10 + ones;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `${tens} 個十和 ${ones} 個一合起來是多少？`,
        answer: String(num),
        explanation: `${tens} 個十是 ${tens * 10}，加上 ${ones} 個一，合起來是 ${num}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `果園採收橘子，每 10 顆裝一袋，裝了 ${tens} 袋又多出 ${ones} 顆，一共有幾顆橘子？`,
      options: buildNumberChoices(num, 10, 1, ' 顆'),
      answer: `${num} 顆`,
      explanation: `${tens} 袋是 ${tens * 10} 顆，再加上 ${ones} 顆，共 ${num} 顆。`,
    };
  },
  // U2 18 以內的加法（進位加法）
  2: (cat) => {
    const a = randInt(6, 9);
    const b = randInt(11 - a, 9);
    const ans = a + b;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${a} ＋ ${b} ＝ （　　）`,
        answer: String(ans),
        explanation: `用湊十法：把 ${b} 分成 ${10 - a} 和 ${b - (10 - a)}，${a} ＋ ${10 - a} ＝ 10，10 ＋ ${b - (10 - a)} ＝ ${ans}。`,
      };
    }
    const item = pickOne(ITEMS_G1);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `哥哥有 ${a} ${item.unit}${item.name}，弟弟有 ${b} ${item.unit}${item.name}，兩人合起來共有幾${item.unit}？`,
      options: buildNumberChoices(ans, 10, 1, ` ${item.unit}`),
      answer: `${ans} ${item.unit}`,
      explanation: `兩人合起來用加法：${a} ＋ ${b} ＝ ${ans}（${item.unit}）。`,
    };
  },
  // U3 長度
  3: (cat) => {
    const a = randInt(7, 14);
    const b = randInt(3, a - 2);
    const diff = a - b;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `${a} 個白色積木的長，比 ${b} 個白色積木的長，多幾個白色積木？`,
        answer: String(diff),
        unitSuffix: '個',
        explanation: `${a} － ${b} ＝ ${diff} 個。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `水壺高 ${a} 個橡皮擦長，杯子高 ${b} 個橡皮擦長，水壺比杯子高幾個橡皮擦？`,
      options: buildNumberChoices(diff, 1, 1, ' 個'),
      answer: `${diff} 個`,
      explanation: `比較相差多少用減法：${a} － ${b} ＝ ${diff} 個橡皮擦。`,
    };
  },
  // U4 18 以內的減法（退位減法）
  4: (cat) => {
    const sub = randInt(5, 9);
    const ans = randInt(4, 9);
    const total = sub + ans; // 11 ~ 18
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${total} － ${sub} ＝ （　　）`,
        answer: String(ans),
        explanation: `把 ${total} 分成 10 和 ${total - 10}，先算 10 － ${sub} ＝ ${10 - sub}，再加 ${total - 10} 等於 ${ans}。`,
      };
    }
    const item = pickOne(ITEMS_G1);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `教室裡有 ${total} ${item.unit}${item.name}，分給同學 ${sub} ${item.unit}後，還剩下幾${item.unit}？`,
      options: buildNumberChoices(ans, 1, 1, ` ${item.unit}`),
      answer: `${ans} ${item.unit}`,
      explanation: `${total} － ${sub} ＝ ${ans}（${item.unit}）。`,
    };
  },
  // U5 圖形和形體
  5: (cat) => {
    const solids = [
      { name: '球體', desc: '不管往哪個方向都很容易滾動，沒有平平的面' },
      { name: '圓柱', desc: '上下兩個面是圓圓平平的，放倒時可以滾動，立起來可以堆疊' },
      { name: '正方體', desc: '有 6 個一樣大的正方形平平的面，不容易滾動，很好堆疊' },
      { name: '長方體', desc: '有 6 個平平的面（像鞋盒或牙膏盒），不容易滾動' },
    ];
    const target = pickOne(solids);
    if (cat === 'calc') {
      const a = randInt(4, 8);
      const b = randInt(3, 7);
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `機器人造型用了 ${a} 個長方體和 ${b} 個圓柱，合起來共用了幾個形體積木？`,
        answer: String(a + b),
        unitSuffix: '個',
        explanation: `${a} ＋ ${b} ＝ ${a + b} 個。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `觀察立體積木：「${target.desc}」，請問這是哪一種形體？`,
      options: shuffle(solids.map((s) => s.name)),
      answer: target.name,
      explanation: `${target.name}的特徵是「${target.desc}」。`,
    };
  },
  // U6 幾月幾日
  6: (cat) => {
    const month = randInt(3, 11);
    const day = randInt(5, 24);
    const delta = Math.random() < 0.5 ? 1 : -1;
    const targetDay = day + delta;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `如果今天是 ${month} 月 ${day} 日，那麼「${delta === 1 ? '明天' : '昨天'}」是 ${month} 月幾日？`,
        answer: String(targetDay),
        unitSuffix: '日',
        explanation: `今天是 ${day} 日，${delta === 1 ? '明天要加 1' : '昨天要減 1'}，所以是 ${month} 月 ${targetDay} 日。`,
      };
    }
    const weekDays = ['星期一', '星期二', '星期三', '星期四', '星期五', '星期六', '星期日'];
    const idx = randInt(0, 5);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `校外教學在「明天」舉行，如果今天是${weekDays[idx]}，請問校外教學是星期幾？`,
      options: shuffle([
        weekDays[idx + 1],
        weekDays[idx],
        weekDays[(idx + 2) % 7],
        weekDays[(idx + 6) % 7],
      ]),
      answer: weekDays[idx + 1],
      explanation: `今天是${weekDays[idx]}，往後一天就是${weekDays[idx + 1]}。`,
    };
  },
  // U7 錢幣
  7: (cat) => {
    const c10 = randInt(1, 4);
    const c5 = randInt(0, 1);
    const c1 = randInt(1, 4);
    const total = c10 * 10 + c5 * 5 + c1;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `${c10} 個 10 元、${c5} 個 5 元和 ${c1} 個 1 元，合起來是幾元？`,
        answer: String(total),
        unitSuffix: '元',
        explanation: `${c10 * 10} ＋ ${c5 * 5} ＋ ${c1} ＝ ${total} 元。`,
      };
    }
    const price = randInt(21, 49);
    const pay = 50;
    const change = pay - price;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `買一本筆記本要 ${price} 元，付一個 50 元硬幣，老闆要找回幾元？`,
      options: buildNumberChoices(change, 1, 1, ' 元'),
      answer: `${change} 元`,
      explanation: `50 － ${price} ＝ ${change} 元。`,
    };
  },
  // U8 二位數的加減（不進位/不退位為主）
  8: (cat) => {
    const isAdd = Math.random() < 0.5;
    const t1 = randInt(2, 6);
    const o1 = randInt(2, 6);
    const t2 = isAdd ? randInt(1, 8 - t1) : randInt(1, t1 - 1);
    const o2 = isAdd ? randInt(1, 9 - o1) : randInt(1, o1 - 1);
    const n1 = t1 * 10 + o1;
    const n2 = t2 * 10 + o2;
    const ans = isAdd ? n1 + n2 : n1 - n2;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${n1} ${isAdd ? '＋' : '－'} ${n2} ＝ （　　）`,
        answer: String(ans),
        explanation: `個位對個位：${o1} ${isAdd ? '＋' : '－'} ${o2} ＝ ${isAdd ? o1 + o2 : o1 - o2}；十位對十位：${t1} ${isAdd ? '＋' : '－'} ${t2} ＝ ${isAdd ? t1 + t2 : t1 - t2}，答案是 ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: isAdd
        ? `停車場裡有 ${n1} 輛汽車，又開進來 ${n2} 輛，現在共有幾輛汽車？`
        : `圖書角有 ${n1} 本故事書，借出去 ${n2} 本後，還剩下幾本？`,
      options: buildNumberChoices(ans, 10, 1, isAdd ? ' 輛' : ' 本'),
      answer: `${ans} ${isAdd ? '輛' : '本'}`,
      explanation: `${n1} ${isAdd ? '＋' : '－'} ${n2} ＝ ${ans}。`,
    };
  },
  // U9 做紀錄
  9: (cat) => {
    const a = randInt(6, 13);
    const b = randInt(4, 11);
    const c = randInt(3, 10);
    const total = a + b + c;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `畫「正」字紀錄票數，一個「正」字有 5 畫。如果得到 2 個「正」字又多 ${c % 5 || 2} 畫，共是幾票？`,
        answer: String(10 + (c % 5 || 2)),
        unitSuffix: '票',
        explanation: `2 個「正」字是 5 ＋ 5 ＝ 10 票，再加上 ${c % 5 || 2} 畫，共 ${10 + (c % 5 || 2)} 票。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `班上投票選最喜歡的水果：蘋果 ${a} 票、香蕉 ${b} 票、西瓜 ${c} 票，全班一共有幾個人投票？（每人投 1 票）`,
      options: buildNumberChoices(total, 10, 1, ' 人'),
      answer: `${total} 人`,
      explanation: `把三種水果的票數加起來：${a} ＋ ${b} ＋ ${c} ＝ ${total} 人。`,
    };
  },
};

// ==================== 五年級上學期（10 單元） ====================

const G5S1_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 折線圖
  1: (cat) => {
    const base = randInt(22, 28);
    const d1 = randInt(2, 5);
    const d2 = randInt(3, 6);
    const t1 = base;
    const t2 = base + d1;
    const t3 = t2 - d2;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `數列資料依序為：${t1}、${t2}、${t3}。請問最高數值與最低數值相差多少？`,
        answer: String(Math.max(t1, t2, t3) - Math.min(t1, t2, t3)),
        explanation: `最高是 ${Math.max(t1, t2, t3)}，最低是 ${Math.min(t1, t2, t3)}，相減得 ${Math.max(t1, t2, t3) - Math.min(t1, t2, t3)}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `觀察氣溫折線圖：上午 9 時是 ${t1}°C，中午 12 時升到 ${t2}°C，下午 4 時降到 ${t3}°C。請問中午 12 時到下午 4 時氣溫下降了幾度？`,
      options: buildNumberChoices(d2, 1, 1, '°C'),
      answer: `${d2}°C`,
      explanation: `從 ${t2}°C 降到 ${t3}°C，下降了 ${t2} － ${t3} ＝ ${d2}°C。`,
    };
  },
  // U2 因數和倍數
  2: (cat) => {
    const g = pickOne([4, 6, 8, 9, 12, 15]);
    const pairs: [number, number][] = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]];
    const [m1, m2] = pickOne(pairs);
    const a = g * m1;
    const b = g * m2;
    const askGcd = Math.random() < 0.5;
    const ans = askGcd ? gcd(a, b) : lcm(a, b);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: askGcd
          ? `求 ${a} 和 ${b} 的最大公因數 ＝（　　）`
          : `求 ${a} 和 ${b} 的最小公倍數 ＝（　　）`,
        answer: String(ans),
        explanation: askGcd
          ? `${a} ＝ ${g} × ${m1}，${b} ＝ ${g} × ${m2}，最大公因數是 ${ans}。`
          : `${a} 和 ${b} 的最大公因數是 ${g}，最小公倍數為 ${g} × ${m1} × ${m2} ＝ ${ans}。`,
      };
    }
    return askGcd
      ? {
          type: 'single_choice',
          mathCategory: 'word',
          question: `花店有 ${a} 朵紅玫瑰和 ${b} 朵白玫瑰，想平分綁成幾束花，每束的紅玫瑰一樣多、白玫瑰也一樣多且全部分完，最多可綁成幾束？`,
          options: buildNumberChoices(ans, 2, 2, ' 束'),
          answer: `${ans} 束`,
          explanation: `「平分最多幾束」即求 ${a} 與 ${b} 的最大公因數，答案為 ${ans} 束。`,
        }
      : {
          type: 'single_choice',
          mathCategory: 'word',
          question: `用每張長 ${a} 公分、寬 ${b} 公分的長方形卡片，同方向拼成一個最小的正方形，這個正方形的邊長是幾公分？`,
          options: buildNumberChoices(ans, a, g, ' 公分'),
          answer: `${ans} 公分`,
          explanation: `拼成最小正方形的邊長即求 ${a} 和 ${b} 的最小公倍數，答案為 ${ans} 公分。`,
        };
  },
  // U3 多邊形
  3: (cat) => {
    const mode = randInt(1, 3);
    if (mode === 1) {
      const a1 = randInt(35, 75);
      const a2 = randInt(35, 75);
      const a3 = 180 - a1 - a2;
      if (cat === 'calc') {
        return {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `三角形的兩個內角分別為 ${a1}° 和 ${a2}°，求第三個內角 ＝（　　）°`,
          answer: String(a3),
          unitSuffix: '°',
          explanation: `三角形內角和 180°，180° － ${a1}° － ${a2}° ＝ ${a3}°。`,
        };
      }
      const topAngle = randInt(20, 50) * 2;
      const baseAngle = (180 - topAngle) / 2;
      return {
        type: 'single_choice',
        mathCategory: 'word',
        question: `製作一個等腰三角形風箏，量得它的頂角是 ${topAngle} 度，請問它的一個底角是幾度？`,
        options: buildNumberChoices(baseAngle, 15, 5, ' 度'),
        answer: `${baseAngle} 度`,
        explanation: `等腰三角形兩底角相等：(180 － ${topAngle}) ÷ 2 ＝ ${baseAngle} 度。`,
      };
    }
    const sides = randInt(5, 8);
    const sumAngle = (sides - 2) * 180;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `計算「${sides} 邊形」的內角和 ＝（　　）度`,
        answer: String(sumAngle),
        unitSuffix: '度',
        explanation: `n 邊形內角和公式：(n － 2) × 180° ＝ (${sides} － 2) × 180° ＝ ${sumAngle} 度。`,
      };
    }
    const s1 = randInt(3, 6);
    const s2 = randInt(4, 7);
    const invalidS3 = s1 + s2 + randInt(0, 2);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `木工師傅有兩根長 ${s1} 公尺和 ${s2} 公尺的木條，搭配下面哪一根木條「無法」圍成三角形花圃？`,
      options: shuffle([
        `${invalidS3} 公尺`,
        `${Math.abs(s1 - s2) + 1} 公尺`,
        `${Math.abs(s1 - s2) + 2} 公尺`,
        `${s1 + s2 - 1} 公尺`,
      ]),
      answer: `${invalidS3} 公尺`,
      explanation: `三角形任意兩邊和必須「大於」第三邊。${s1} ＋ ${s2} ＝ ${s1 + s2}，沒有大於 ${invalidS3}，因此無法圍成三角形。`,
    };
  },
  // U4 擴分、約分和通分
  4: (cat) => {
    const pairs: [number, number][] = [[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [3, 7]];
    const [n, d] = pickOne(pairs);
    const k = randInt(3, 9);
    const bigN = n * k;
    const bigD = d * k;
    if (cat === 'calc') {
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `將分數 ${bigN}/${bigD} 約分成最簡分數是多少？`,
        options: shuffle([
          `${n}/${d}`,
          `${n + 1}/${d + 1}`,
          `${Math.max(1, n - 1)}/${d}`,
          `${n}/${d + 2}`,
        ]),
        answer: `${n}/${d}`,
        explanation: `${bigN} 和 ${bigD} 的最大公因數是 ${k}，分子分母同除以 ${k} 得到最簡分數 ${n}/${d}。`,
      };
    }
    return {
      type: 'fill_in',
      mathCategory: 'word',
      question: `一瓶果汁平分成 ${bigD} 杯，哥哥喝了 ${bigN} 杯，相當於喝了幾分之幾瓶？（請填最簡分數，如 2/3）`,
      answer: `${n}/${d}`,
      unitSuffix: '瓶',
      explanation: `${bigN}/${bigD} 分子分母同除以 ${k}，約分後等於 ${n}/${d} 瓶。`,
    };
  },
  // U5 線對稱圖形
  5: (cat) => {
    if (cat === 'calc') {
      if (Math.random() < 0.4) {
        const n = randInt(3, 10);
        const names: Record<number, string> = {
          3: '正三角形',
          4: '正方形',
          5: '正五邊形',
          6: '正六邊形',
          7: '正七邊形',
          8: '正八邊形',
          9: '正九邊形',
          10: '正十邊形',
        };
        return {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `一個「${names[n]}」一共有幾條對稱軸？`,
          answer: String(n),
          unitSuffix: '條',
          explanation: `正 n 邊形就有 n 條對稱軸，所以${names[n]}有 ${n} 條對稱軸。`,
        };
      }
      const dist = randInt(3, 25);
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `線對稱圖形中，點 A 到對稱軸的垂直距離是 ${dist} 公分，則點 A 到它的對稱點 A' 的距離是幾公分？`,
        answer: String(dist * 2),
        unitSuffix: '公分',
        explanation: `對稱軸會垂直平分對稱點的連線，所以 A 到 A' 的距離是 ${dist} × 2 ＝ ${dist * 2} 公分。`,
      };
    }
    const len = randInt(6, 28);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `把一張色紙對摺後剪出一個線對稱圖形，已知對稱軸左邊的邊長 AB 是 ${len} 公分，那麼右邊對應的對稱邊長是多少公分？`,
      options: buildNumberChoices(len, 2, 2, ' 公分'),
      answer: `${len} 公分`,
      explanation: `線對稱圖形沿著對稱軸對摺會完全重合，所以對稱邊的長度相等，也是 ${len} 公分。`,
    };
  },
  // U6 異分母分數的加減
  6: (cat) => {
    const denoms: [number, number][] = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]];
    const [d1, d2] = pickOne(denoms);
    const commonD = lcm(d1, d2);
    const n1 = randInt(1, d1 - 1);
    const n2 = randInt(1, d2 - 1);
    const rawNum = n1 * (commonD / d1) + n2 * (commonD / d2);
    const g = gcd(rawNum, commonD);
    const simpN = rawNum / g;
    const simpD = commonD / g;
    const ansStr = simpN >= simpD && simpN % simpD === 0 ? String(simpN / simpD) : `${simpN}/${simpD}`;
    if (cat === 'calc') {
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `計算異分母分數加法（化為最簡分數）： ${n1}/${d1} ＋ ${n2}/${d2} ＝ ？`,
        options: shuffle([
          ansStr,
          `${n1 + n2}/${d1 + d2}`,
          `${simpN + 1}/${simpD}`,
          `${Math.max(1, simpN - 1)}/${simpD}`,
        ]),
        answer: ansStr,
        explanation: `通分成 ${commonD} 分之幾：${n1 * (commonD / d1)}/${commonD} ＋ ${n2 * (commonD / d2)}/${commonD} ＝ ${rawNum}/${commonD}，約分後為 ${ansStr}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `媽媽做點心用了 ${n1}/${d1} 公斤的麵粉，做麵包又用了 ${n2}/${d2} 公斤的麵粉，一共用了幾公斤麵粉？`,
      options: shuffle([
        `${ansStr} 公斤`,
        `${n1 + n2}/${d1 + d2} 公斤`,
        `${simpN + 1}/${simpD} 公斤`,
        `${Math.max(1, simpN - 1)}/${simpD} 公斤`,
      ]),
      answer: `${ansStr} 公斤`,
      explanation: `通分相加：${n1}/${d1} ＋ ${n2}/${d2} ＝ ${rawNum}/${commonD} ＝ ${ansStr} 公斤。`,
    };
  },
  // U7 整數四則計算
  7: (cat) => {
    const k = randInt(12, 35);
    const a = randInt(35, 75);
    const b = 100 - a;
    const ans = k * 100;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `利用分配律簡化計算： ${k} × ${a} ＋ ${k} × ${b} ＝ （　　）`,
        answer: String(ans),
        explanation: `提出共同的 ${k}：${k} × (${a} ＋ ${b}) ＝ ${k} × 100 ＝ ${ans}。`,
      };
    }
    const s1 = randInt(80, 96);
    const s2 = s1 + 4;
    const s3 = s1 - 4;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `${pickOne(NAMES)}三次小考的分數分別是 ${s1} 分、${s2} 分、${s3} 分，請問這三次小考的「平均分數」是幾分？`,
      options: buildNumberChoices(s1, 60, 2, ' 分'),
      answer: `${s1} 分`,
      explanation: `總分為 ${s1} ＋ ${s2} ＋ ${s3} ＝ ${s1 * 3} 分，除以 3 次得到平均 ${s1} 分。`,
    };
  },
  // U8 平行四邊形、三角形和梯形的面積
  8: (cat) => {
    const shape = randInt(1, 3);
    if (shape === 1) {
      const base = randInt(6, 18);
      const h = randInt(5, 14);
      const area = base * h;
      return cat === 'calc'
        ? {
            type: 'fill_in',
            mathCategory: 'calc',
            question: `底為 ${base} 公分、高為 ${h} 公分的平行四邊形，面積是多少平方公分？`,
            answer: String(area),
            unitSuffix: '平方公分',
            explanation: `平行四邊形面積 ＝ 底 × 高 ＝ ${base} × ${h} ＝ ${area} 平方公分。`,
          }
        : {
            type: 'single_choice',
            mathCategory: 'word',
            question: `公園裡有一塊平行四邊形草地，底是 ${base} 公尺、高是 ${h} 公尺，草地面積是多少平方公尺？`,
            options: buildNumberChoices(area, 10, base, ' 平方公尺'),
            answer: `${area} 平方公尺`,
            explanation: `平行四邊形面積 ＝ 底 × 高 ＝ ${base} × ${h} ＝ ${area} 平方公尺。`,
          };
    }
    if (shape === 2) {
      const base = randInt(4, 12) * 2;
      const h = randInt(5, 15);
      const area = (base * h) / 2;
      return cat === 'calc'
        ? {
            type: 'fill_in',
            mathCategory: 'calc',
            question: `底為 ${base} 公分、高為 ${h} 公分的三角形，面積是多少平方公分？`,
            answer: String(area),
            unitSuffix: '平方公分',
            explanation: `三角形面積 ＝ 底 × 高 ÷ 2 ＝ ${base} × ${h} ÷ 2 ＝ ${area} 平方公分。`,
          }
        : {
            type: 'single_choice',
            mathCategory: 'word',
            question: `一面三角形錦旗的面積是 ${area} 平方公分，已知底是 ${base} 公分，請問高是幾公分？`,
            options: shuffle([`${h} 公分`, `${h / 2} 公分`, `${h * 2} 公分`, `${h + 4} 公分`]),
            answer: `${h} 公分`,
            explanation: `逆求三角形的高 ＝ 面積 × 2 ÷ 底 ＝ ${area} × 2 ÷ ${base} ＝ ${h} 公分。`,
          };
    }
    const top = randInt(4, 10);
    const bot = top + randInt(2, 6) * 2;
    const h = randInt(4, 12);
    const area = ((top + bot) * h) / 2;
    return cat === 'calc'
      ? {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `上底 ${top} 公分、下底 ${bot} 公分、高 ${h} 公分的梯形，面積是多少平方公分？`,
          answer: String(area),
          unitSuffix: '平方公分',
          explanation: `梯形面積 ＝ (上底 ＋ 下底) × 高 ÷ 2 ＝ (${top} ＋ ${bot}) × ${h} ÷ 2 ＝ ${area} 平方公分。`,
        }
      : {
          type: 'single_choice',
          mathCategory: 'word',
          question: `王伯伯有一塊梯形菜園，上底 ${top} 公尺、下底 ${bot} 公尺、高 ${h} 公尺，菜園面積是多少平方公尺？`,
          options: shuffle([
            `${area} 平方公尺`,
            `${area * 2} 平方公尺`,
            `${area + h} 平方公尺`,
            `${top * bot} 平方公尺`,
          ]),
          answer: `${area} 平方公尺`,
          explanation: `(${top} ＋ ${bot}) × ${h} ÷ 2 ＝ ${area} 平方公尺。`,
        };
  },
  // U9 時間的乘除
  9: (cat) => {
    const mins = randInt(2, 6);
    const secs = randInt(10, 50);
    const mult = randInt(3, 6);
    const totalSec = (mins * 60 + secs) * mult;
    const outMin = Math.floor(totalSec / 60);
    const outSec = totalSec % 60;
    const ansText = outSec === 0 ? `${outMin} 分 0 秒` : `${outMin} 分 ${outSec} 秒`;
    if (cat === 'calc') {
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `計算時間乘法： ${mins} 分 ${secs} 秒 × ${mult} ＝ ？`,
        options: shuffle([
          ansText,
          `${mins * mult} 分 ${(secs * mult) % 100} 秒`,
          `${outMin + 1} 分 ${outSec} 秒`,
          `${Math.max(1, outMin - 1)} 分 ${outSec} 秒`,
        ]),
        answer: ansText,
        explanation: `先算秒：${secs} × ${mult} ＝ ${secs * mult} 秒（滿 60 秒進 1 分），加上 ${mins} × ${mult} ＝ ${mins * mult} 分，合起來是 ${ansText}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `工廠機器每做一個零件需要 ${mins} 分 ${secs} 秒，連續做 ${mult} 個零件共需要幾分幾秒？`,
      options: shuffle([
        ansText,
        `${outMin + 1} 分 ${outSec} 秒`,
        `${Math.max(1, outMin - 1)} 分 ${(outSec + 20) % 60} 秒`,
        `${mins * mult} 分 ${secs} 秒`,
      ]),
      answer: ansText,
      explanation: `${mins} 分 ${secs} 秒 × ${mult} ＝ ${ansText}。`,
    };
  },
  // U10 正方體和長方體
  10: (cat) => {
    const isCube = Math.random() < 0.5;
    if (isCube) {
      const side = randInt(4, 12);
      const surf = 6 * side * side;
      return cat === 'calc'
        ? {
            type: 'fill_in',
            mathCategory: 'calc',
            question: `邊長為 ${side} 公分的正方體，它的「表面積」是多少平方公分？`,
            answer: String(surf),
            unitSuffix: '平方公分',
            explanation: `正方體有 6 個相同的正方形面：${side} × ${side} × 6 ＝ ${surf} 平方公分。`,
          }
        : {
            type: 'single_choice',
            mathCategory: 'word',
            question: `用鐵絲做一個邊長 ${side} 公分的正方體骨架，至少需要幾公分長的鐵絲？（正方體有 12 條邊）`,
            options: buildNumberChoices(side * 12, 12, side, ' 公分'),
            answer: `${side * 12} 公分`,
            explanation: `正方體有 12 條等長的邊：${side} × 12 ＝ ${side * 12} 公分。`,
          };
    }
    const l = randInt(6, 12);
    const w = randInt(4, 8);
    const h = randInt(3, 6);
    const surf = 2 * (l * w + w * h + l * h);
    return cat === 'calc'
      ? {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `長 ${l} 公分、寬 ${w} 公分、高 ${h} 公分的長方體，表面積是多少平方公分？`,
          answer: String(surf),
          unitSuffix: '平方公分',
          explanation: `長方體表面積 ＝ (${l}×${w} ＋ ${w}×${h} ＋ ${l}×${h}) × 2 ＝ ${surf} 平方公分。`,
        }
      : {
          type: 'single_choice',
          mathCategory: 'word',
          question: `一個長方體禮盒長 ${l} 公分、寬 ${w} 公分、高 ${h} 公分，若將 6 個面全部貼滿包裝紙（不計重疊），包裝紙面積至少要多少平方公分？`,
          options: buildNumberChoices(surf, 40, 12, ' 平方公分'),
          answer: `${surf} 平方公分`,
          explanation: `表面積 ＝ (${l}×${w} ＋ ${w}×${h} ＋ ${l}×${h}) × 2 ＝ ${surf} 平方公分。`,
        };
  },
};

// ==================== 五年級下學期（10 單元） ====================

const G5S2_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 分數的計算（分數乘法與分數除以整數）
  1: (cat) => {
    const n1 = randInt(2, 5);
    const d1 = randInt(n1 + 1, 8);
    const n2 = randInt(1, 5);
    const d2 = randInt(n2 + 1, 7);
    const rawN = n1 * n2;
    const rawD = d1 * d2;
    const g = gcd(rawN, rawD);
    const ans = `${rawN / g}/${rawD / g}`;
    if (cat === 'calc') {
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `計算分數乘法（約成最簡分數）： ${n1}/${d1} × ${n2}/${d2} ＝ ？`,
        options: shuffle([
          ans,
          `${rawN / g + 1}/${rawD / g}`,
          `${n1 + n2}/${d1 + d2}`,
          `${rawN / g}/${rawD / g + 2}`,
        ]),
        answer: ans,
        explanation: `分子乘分子、分母乘分母：(${n1}×${n2}) / (${d1}×${d2}) ＝ ${rawN}/${rawD}，約分後為 ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `一條緞帶長 ${n1}/${d1} 公尺，做勞作用掉這條緞帶的 ${n2}/${d2} 倍，是用掉幾公尺？（最簡分數）`,
      options: shuffle([
        `${ans} 公尺`,
        `${rawN / g + 1}/${rawD / g} 公尺`,
        `${n1 + n2}/${d1 + d2} 公尺`,
        `${rawN / g}/${rawD / g + 2} 公尺`,
      ]),
      answer: `${ans} 公尺`,
      explanation: `求幾分之幾倍用乘法：${n1}/${d1} × ${n2}/${d2} ＝ ${ans} 公尺。`,
    };
  },
  // U2 數的十進位結構
  2: (cat) => {
    if (cat === 'calc') {
      const yi = randInt(2, 19);
      const qianWan = randInt(1, 9);
      const ansWan = yi * 10000 + qianWan * 1000;
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `大數單位換算：「${yi} 億 ${qianWan} 千萬」合起來一共是多少「萬」？`,
        answer: String(ansWan),
        unitSuffix: '萬',
        explanation: `1 億 ＝ 10000 萬，1 千萬 ＝ 1000 萬，所以合起來是 ${yi * 10000} ＋ ${qianWan * 1000} ＝ ${ansWan} 萬。`,
      };
    }
    const d = randInt(2, 9);
    const gap = randInt(2, 3);
    const mult = Math.pow(10, gap);
    const lowPlace = gap === 2 ? '千分位' : '萬分位';
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `在多位小數 ${randInt(1, 8)}.${String(d).repeat(4)} 中，十分位的「${d}」是${lowPlace}的「${d}」的幾倍？`,
      options: shuffle(['10 倍', '100 倍', '1000 倍', '10000 倍']),
      answer: `${mult} 倍`,
      explanation: `相鄰位值相差 10 倍，十分位與${lowPlace}相差 ${gap} 個位值，所以是 ${mult} 倍。`,
    };
  },
  // U3 小數的乘法
  3: (cat) => {
    const a = randInt(12, 45);
    const b = pickOne([4, 5, 6, 8, 12, 15]);
    const prodStr = ((a * b) / 100).toString();
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `計算小數乘法： ${(a / 10).toFixed(1)} × ${(b / 10).toFixed(1)} ＝ （　　）`,
        answer: prodStr,
        explanation: `先算 ${a} × ${b} ＝ ${a * b}，兩位小數點共兩位，點上小數點並去掉末尾多餘的 0 得到 ${prodStr}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `每公尺鐵條重 ${(a / 10).toFixed(1)} 公斤，買 ${(b / 10).toFixed(1)} 公尺共重幾公斤？`,
      options: shuffle([
        `${prodStr} 公斤`,
        `${((a * b) / 10).toString()} 公斤`,
        `${((a * b) / 1000).toString()} 公斤`,
        `${((a * b + 10) / 100).toString()} 公斤`,
      ]),
      answer: `${prodStr} 公斤`,
      explanation: `${(a / 10).toFixed(1)} × ${(b / 10).toFixed(1)} ＝ ${prodStr} 公斤。`,
    };
  },
  // U4 扇形
  4: (cat) => {
    const denoms = [2, 3, 4, 5, 6, 8, 9, 10, 12];
    const d = pickOne(denoms);
    const n = randInt(1, d - 1);
    const g = gcd(n, d);
    const sn = n / g;
    const sd = d / g;
    const deg = (360 / sd) * sn;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `一個「${sn}/${sd} 圓」的扇形，它的圓心角是幾度？`,
        answer: String(deg),
        unitSuffix: '度',
        explanation: `一個周角是 360 度，360° × (${sn}/${sd}) ＝ ${deg} 度。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `將一個圓形披薩平分成 ${sd} 等分，吃掉其中 ${sn} 等分後，吃掉的部分所形成的扇形圓心角是幾度？`,
      options: buildNumberChoices(deg, 15, 15, ' 度'),
      answer: `${deg} 度`,
      explanation: `平分成 ${sd} 份，每份是 360° ÷ ${sd} ＝ ${360 / sd} 度，${sn} 份就是 ${deg} 度。`,
    };
  },
  // U5 體積
  5: (cat) => {
    const l = randInt(4, 12);
    const w = randInt(3, 10);
    const h = randInt(2, 8);
    const vol = l * w * h;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `長 ${l} 公分、寬 ${w} 公分、高 ${h} 公分的長方體，體積是多少立方公分？`,
        answer: String(vol),
        unitSuffix: '立方公分',
        explanation: `長方體體積 ＝ 長 × 寬 × 高 ＝ ${l} × ${w} × ${h} ＝ ${vol} 立方公分。`,
      };
    }
    const m3 = randInt(2, 9);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `一個貨櫃的體積是 ${m3}「立方公尺」，換算成「立方公分」是多少？`,
      options: shuffle([
        `${m3 * 1000000} 立方公分`,
        `${m3 * 10000} 立方公分`,
        `${m3 * 1000} 立方公分`,
        `${m3 * 100} 立方公分`,
      ]),
      answer: `${m3 * 1000000} 立方公分`,
      explanation: `1 立方公尺 ＝ 100公分 × 100公分 × 100公分 ＝ 1,000,000 立方公分，所以 ${m3} 立方公尺 ＝ ${m3 * 1000000} 立方公分。`,
    };
  },
  // U6 整數、小數除以整數
  6: (cat) => {
    const div = pickOne([4, 5, 8]);
    const qInt = randInt(12, 65);
    const ans = qInt / 10;
    const dividend = Number((ans * div).toFixed(2));
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `計算除法（商用小數表示）： ${dividend} ÷ ${div} ＝ （　　）`,
        answer: String(ans),
        explanation: `${dividend} ÷ ${div} ＝ ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `把長 ${dividend} 公尺的繩子平分成 ${div} 段，每段長幾公尺？`,
      options: shuffle([
        `${ans} 公尺`,
        `${(ans * 10).toFixed(0)} 公尺`,
        `${(ans + 0.2).toFixed(1)} 公尺`,
        `${Math.max(0.1, Number((ans - 0.2).toFixed(1)))} 公尺`,
      ]),
      answer: `${ans} 公尺`,
      explanation: `${dividend} ÷ ${div} ＝ ${ans} 公尺。`,
    };
  },
  // U7 生活中的大單位
  7: (cat) => {
    const mode = randInt(1, 3);
    if (mode === 1) {
      const tons = randInt(2, 9);
      const kg = randInt(1, 8) * 100;
      const totalKg = tons * 1000 + kg;
      return {
        type: 'fill_in',
        mathCategory: cat,
        question:
          cat === 'calc'
            ? `單位換算： ${tons} 公噸 ${kg} 公斤 ＝ （　　）公斤`
            : `一輛小貨車重 ${tons} 公噸 ${kg} 公斤，換算成公斤是多少公斤？`,
        answer: String(totalKg),
        unitSuffix: '公斤',
        explanation: `1 公噸 ＝ 1000 公斤，${tons} × 1000 ＋ ${kg} ＝ ${totalKg} 公斤。`,
      };
    }
    const ha = randInt(2, 15);
    return {
      type: 'single_choice',
      mathCategory: cat,
      question:
        cat === 'calc'
          ? `面積單位換算： ${ha} 公頃 ＝ 多少公畝？`
          : `農場面積是 ${ha} 公頃，相當於多少公畝？（1 公頃 ＝ 100 公畝）`,
      options: shuffle([
        `${ha * 100} 公畝`,
        `${ha * 10} 公畝`,
        `${ha * 1000} 公畝`,
        `${ha * 10000} 公畝`,
      ]),
      answer: `${ha * 100} 公畝`,
      explanation: `1 公頃 ＝ 100 公畝 ＝ 10000 平方公尺，所以 ${ha} 公頃 ＝ ${ha * 100} 公畝。`,
    };
  },
  // U8 比率和百分率
  8: (cat) => {
    const price = randInt(2, 9) * 100;
    const discountPct = pickOne([10, 15, 20, 25, 30]);
    const finalPrice = (price * (100 - discountPct)) / 100;
    if (cat === 'calc') {
      const pct = randInt(5, 95);
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `把小數「 ${(pct / 100).toFixed(2)} 」化為百分率 ＝ （　　）%`,
        answer: String(pct),
        unitSuffix: '%',
        explanation: `小數化為百分率要乘以 100（小數點往右移兩位）：${(pct / 100).toFixed(2)} ＝ ${pct}%。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `運動用品店週年慶，定價 ${price} 元的球拍「${discountPct}% off」（減價 ${discountPct}%），請問打折後售價是幾元？`,
      options: buildNumberChoices(finalPrice, 50, price / 20, ' 元'),
      answer: `${finalPrice} 元`,
      explanation: `「${discountPct}% off」代表減去 ${discountPct}%，售價是定價的 ${100 - discountPct}%：${price} × ${100 - discountPct}% ＝ ${finalPrice} 元。`,
    };
  },
  // U9 容積和容量
  9: (cat) => {
    const inL = randInt(10, 25);
    const inW = randInt(10, 20);
    const waterDiff = randInt(2, 6);
    const stoneVol = inL * inW * waterDiff;
    if (cat === 'calc') {
      const liter = randInt(2, 9);
      const ml = randInt(1, 8) * 100;
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `容量與體積換算： ${liter} 公升 ${ml} 毫升 ＝ （　　）立方公分`,
        answer: String(liter * 1000 + ml),
        unitSuffix: '立方公分',
        explanation: `1 公升 ＝ 1000 毫升 ＝ 1000 立方公分，合起來是 ${liter * 1000 + ml} 立方公分。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `水族箱裡面的長是 ${inL} 公分、寬是 ${inW} 公分，放入一顆石頭完全沉入水中後，水面上升了 ${waterDiff} 公分，這顆石頭的體積是多少立方公分？`,
      options: buildNumberChoices(stoneVol, 100, inL * 2, ' 立方公分'),
      answer: `${stoneVol} 立方公分`,
      explanation: `沉入水中物體的體積 ＝ 上升水柱的體積 ＝ 裡面長 × 裡面寬 × 上升高度 ＝ ${inL} × ${inW} × ${waterDiff} ＝ ${stoneVol} 立方公分。`,
    };
  },
  // U10 柱體、錐體和球體
  10: (cat) => {
    const n = randInt(3, 8);
    const cnMap: Record<number, string> = {
      3: '三',
      4: '四',
      5: '五',
      6: '六',
      7: '七',
      8: '八',
    };
    const isPrism = Math.random() < 0.5;
    if (isPrism) {
      const prop = pickOne([
        { label: '頂點個數', val: n * 2, formula: `${n} × 2 ＝ ${n * 2}` },
        { label: '邊的條數', val: n * 3, formula: `${n} × 3 ＝ ${n * 3}` },
        { label: '面的個數', val: n + 2, formula: `${n} ＋ 2 ＝ ${n + 2}` },
      ]);
      return {
        type: 'fill_in',
        mathCategory: cat,
        question:
          cat === 'calc'
            ? `計算「${cnMap[n]}角柱」的「${prop.label}」 ＝ （　　）`
            : `美勞課做了一個「${cnMap[n]}角柱」燈籠，請問這個角柱一共有幾個「${prop.label.replace('的條數', '').replace('個數', '')}」？`,
        answer: String(prop.val),
        explanation: `n 角柱有 2n 個頂點、3n 條邊、(n＋2) 個面。因此${cnMap[n]}角柱的${prop.label}為 ${prop.formula}。`,
      };
    }
    const prop = pickOne([
      { label: '頂點個數', val: n + 1, formula: `${n} ＋ 1 ＝ ${n + 1}` },
      { label: '邊的條數', val: n * 2, formula: `${n} × 2 ＝ ${n * 2}` },
      { label: '面的個數', val: n + 1, formula: `${n} ＋ 1 ＝ ${n + 1}` },
    ]);
    return {
      type: 'single_choice',
      mathCategory: cat,
      question:
        cat === 'calc'
          ? `求「${cnMap[n]}角錐」的「${prop.label}」是多少？`
          : `觀察金字塔形狀的模型，若是一個「${cnMap[n]}角錐」，它的「${prop.label}」是多少？`,
      options: buildNumberChoices(prop.val, 4, 1, ''),
      answer: String(prop.val),
      explanation: `n 角錐有 (n＋1) 個頂點、2n 條邊、(n＋1) 個面。因此${cnMap[n]}角錐的${prop.label}為 ${prop.formula}。`,
    };
  },
};

// ==================== 二年級上學期（10 單元） ====================

const G2S1_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 數到 300
  1: (cat) => {
    const h = randInt(1, 2);
    const t = randInt(0, 9);
    const o = randInt(1, 9);
    const num = h * 100 + t * 10 + o;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `${h} 個百、${t} 個十和 ${o} 個一，合起來是多少？`,
        answer: String(num),
        explanation: `${h * 100} ＋ ${t * 10} ＋ ${o} ＝ ${num}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `存錢筒裡有 ${h} 張 100 元鈔票、${t} 個 10 元硬幣和 ${o} 個 1 元硬幣，一共有多少元？`,
      options: buildNumberChoices(num, 100, 10, ' 元'),
      answer: `${num} 元`,
      explanation: `${h} 張百元是 ${h * 100} 元，加上 ${t * 10} 元與 ${o} 元，共 ${num} 元。`,
    };
  },
  // U2 二位數的加減（進位與退位）
  2: (cat) => {
    const isAdd = Math.random() < 0.5;
    if (isAdd) {
      const a = randInt(25, 58);
      const b = randInt(16, 39);
      const ans = a + b;
      return cat === 'calc'
        ? {
            type: 'fill_in',
            mathCategory: 'calc',
            question: `直式心算： ${a} ＋ ${b} ＝ （　　）`,
            answer: String(ans),
            explanation: `${a} ＋ ${b} ＝ ${ans}（個位滿十記得向十位進 1）。`,
          }
        : {
            type: 'single_choice',
            mathCategory: 'word',
            question: `書架上層有 ${a} 本繪本，下層有 ${b} 本繪本，上下兩層一共有幾本繪本？`,
            options: buildNumberChoices(ans, 20, 2, ' 本'),
            answer: `${ans} 本`,
            explanation: `${a} ＋ ${b} ＝ ${ans} 本。`,
          };
    }
    const ans = randInt(15, 48);
    const sub = randInt(16, 45);
    const total = ans + sub;
    return cat === 'calc'
      ? {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `直式心算： ${total} － ${sub} ＝ （　　）`,
          answer: String(ans),
          explanation: `${total} － ${sub} ＝ ${ans}。`,
        }
      : {
          type: 'single_choice',
          mathCategory: 'word',
          question: `烘焙店烤了 ${total} 個小餐包，賣出 ${sub} 個後，還剩下幾個小餐包？`,
          options: buildNumberChoices(ans, 5, 2, ' 個'),
          answer: `${ans} 個`,
          explanation: `${total} － ${sub} ＝ ${ans} 個。`,
        };
  },
  // U3 幾公分
  3: (cat) => {
    const start = randInt(2, 7);
    const len = randInt(5, 13);
    const end = start + len;
    if (cat === 'calc') {
      const a = randInt(8, 25);
      const b = randInt(6, 19);
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${a} 公分 ＋ ${b} 公分 ＝ （　　）公分`,
        answer: String(a + b),
        unitSuffix: '公分',
        explanation: `${a} ＋ ${b} ＝ ${a + b} 公分。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `用尺量一枝蠟筆，蠟筆左端對齊刻度「${start}」，右端對齊刻度「${end}」，這枝蠟筆長幾公分？`,
      options: buildNumberChoices(len, 2, 1, ' 公分'),
      answer: `${len} 公分`,
      explanation: `右端刻度減左端刻度：${end} － ${start} ＝ ${len} 公分。`,
    };
  },
  // U4 加減的關係與應用
  4: (cat) => {
    const part1 = randInt(18, 49);
    const part2 = randInt(15, 42);
    const sum = part1 + part2;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `填填看： （　　） ＋ ${part2} ＝ ${sum}`,
        answer: String(part1),
        explanation: `利用加減互逆：${sum} － ${part2} ＝ ${part1}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `${pickOne(NAMES)}原本有一些貼紙，送給好朋友 ${part2} 張後，還剩下 ${part1} 張，請問他原本有幾張貼紙？`,
      options: buildNumberChoices(sum, 20, 3, ' 張'),
      answer: `${sum} 張`,
      explanation: `把送出去的跟剩下的合起來就是原本的數量：${part2} ＋ ${part1} ＝ ${sum} 張。`,
    };
  },
  // U5 容量
  5: (cat) => {
    const a = randInt(6, 15);
    const b = randInt(3, a - 2);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `甲水壺裝滿水可倒滿 ${a} 杯，乙水壺可倒滿 ${b} 杯，兩壺水合起來共可倒滿幾杯？`,
        answer: String(a + b),
        unitSuffix: '杯',
        explanation: `${a} ＋ ${b} ＝ ${a + b} 杯。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `用一樣大的小紙杯裝水，藍水桶要倒 ${a} 杯才裝滿，紅水桶要倒 ${b} 杯就裝滿，哪一個水桶容量比較大？多幾杯？`,
      options: shuffle([
        `藍水桶比較大，多 ${a - b} 杯`,
        `紅水桶比較大，多 ${a - b} 杯`,
        `藍水桶比較大，多 ${a + b} 杯`,
        `兩個一樣大`,
      ]),
      answer: `藍水桶比較大，多 ${a - b} 杯`,
      explanation: `${a} ＞ ${b}，藍水桶裝得比較多，相差 ${a} － ${b} ＝ ${a - b} 杯。`,
    };
  },
  // U6 兩步驟的加減
  6: (cat) => {
    const a = randInt(25, 55);
    const b = randInt(12, 28);
    const c = randInt(8, 22);
    const ans = a + b - c;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `兩步驟計算： 先算 ${a} ＋ ${b}，再減 ${c}，最後答案是（　　）`,
        answer: String(ans),
        explanation: `第一步 ${a} ＋ ${b} ＝ ${a + b}；第二步 ${a + b} － ${c} ＝ ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `公車上原本有 ${a} 人，到站後上車 ${b} 人、下車 ${c} 人，現在公車上有幾人？`,
      options: buildNumberChoices(ans, 10, 2, ' 人'),
      answer: `${ans} 人`,
      explanation: `${a} ＋ ${b} ＝ ${a + b}，${a + b} － ${c} ＝ ${ans} 人。`,
    };
  },
  // U7 2、5、4、8 的乘法
  7: (cat) => {
    const m1 = pickOne([2, 4, 5, 8]);
    const m2 = randInt(2, 9);
    const ans = m1 * m2;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${m1} × ${m2} ＝ （　　）`,
        answer: String(ans),
        explanation: `${m1} 的 ${m2} 倍，${m1} × ${m2} ＝ ${ans}。`,
      };
    }
    const items: Record<number, string> = {
      2: '一雙襪子有 2 隻',
      4: '一張桌子有 4 隻腳',
      5: '一隻手有 5 根手指',
      8: '一隻章魚有 8 隻腳',
    };
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `${items[m1]}，請問「${m2} 個」合起來一共有幾隻（根）？`,
      options: buildNumberChoices(ans, 4, m1, ''),
      answer: String(ans),
      explanation: `${m1} × ${m2} ＝ ${ans}。`,
    };
  },
  // U8 幾時幾分
  8: (cat) => {
    const h = randInt(1, 11);
    const bigMark = randInt(1, 11);
    const mins = bigMark * 5;
    const minPad = String(mins).padStart(2, '0');
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `鐘面上長針（分針）從 12 走到數字「${bigMark}」，一共走了幾分鐘？`,
        answer: String(mins),
        unitSuffix: '分鐘',
        explanation: `分針走 1 大格是 5 分鐘，走到數字 ${bigMark} 是走了 ${bigMark} 大格：5 × ${bigMark} ＝ ${mins} 分鐘。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `看時鐘：短針在 ${h} 和 ${h + 1} 之間，長針指著數字「${bigMark}」，請問現在是幾時幾分？`,
      options: shuffle([
        `${h} 時 ${minPad} 分`,
        `${h + 1} 時 ${minPad} 分`,
        `${h} 時 0${bigMark} 分`,
        `${bigMark} 時 ${String(h * 5).padStart(2, '0')} 分`,
      ]),
      answer: `${h} 時 ${minPad} 分`,
      explanation: `短針走過 ${h} 還沒到 ${h + 1} 是 ${h} 時；長針指著 ${bigMark} 是 5 × ${bigMark} ＝ ${mins} 分。`,
    };
  },
  // U9 3、6、7、9 的乘法
  9: (cat) => {
    const m1 = pickOne([3, 6, 7, 9]);
    const m2 = randInt(3, 9);
    const ans = m1 * m2;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${m1} × ${m2} ＝ （　　）`,
        answer: String(ans),
        explanation: `九九乘法：${m1} × ${m2} ＝ ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `一盒水彩筆有 ${m1} 枝，老師買了 ${m2} 盒當獎品，一共有幾枝水彩筆？`,
      options: buildNumberChoices(ans, 6, 3, ' 枝'),
      answer: `${ans} 枝`,
      explanation: `${m1} × ${m2} ＝ ${ans} 枝。`,
    };
  },
  // U10 平面圖形
  10: (cat) => {
    const side = randInt(4, 15);
    const isTri = Math.random() < 0.5;
    if (cat === 'calc') {
      const ans = isTri ? side * 3 : side * 4;
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `一個每邊長都是 ${side} 公分的「${isTri ? '正三角形' : '正方形'}」，它的所有邊長合起來共幾公分？`,
        answer: String(ans),
        unitSuffix: '公分',
        explanation: `${isTri ? '正三角形有 3 條等長的邊' : '正方形有 4 條等長的邊'}：${side} × ${isTri ? 3 : 4} ＝ ${ans} 公分。`,
      };
    }
    const l = randInt(7, 16);
    const w = randInt(3, l - 1);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `一張長方形卡片，上面那條邊長 ${l} 公分、左邊那條邊長 ${w} 公分，請問「下面那條對邊」長幾公分？`,
      options: shuffle([`${l} 公分`, `${w} 公分`, `${l + w} 公分`, `${l - w} 公分`]),
      answer: `${l} 公分`,
      explanation: `長方形的上下兩條對邊一樣長，上面是 ${l} 公分，下面也是 ${l} 公分！`,
    };
  },
};

// ==================== 二年級下學期（10 單元） ====================

const G2S2_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 數到 1000
  1: (cat) => {
    const h = randInt(3, 9);
    const t = randInt(0, 9);
    const o = randInt(0, 9);
    const num = h * 100 + t * 10 + o;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `${h} 個百、${t} 個十和 ${o} 個一，合起來是多少？`,
        answer: String(num),
        explanation: `${h * 100} ＋ ${t * 10} ＋ ${o} ＝ ${num}。`,
      };
    }
    const n500 = 1;
    const n100 = randInt(1, 4);
    const n10 = randInt(1, 8);
    const total = n500 * 500 + n100 * 100 + n10 * 10;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `錢包裡有 1 張 500 元、${n100} 張 100 元和 ${n10} 個 10 元，合起來共有多少元？`,
      options: buildNumberChoices(total, 500, 10, ' 元'),
      answer: `${total} 元`,
      explanation: `500 ＋ ${n100 * 100} ＋ ${n10 * 10} ＝ ${total} 元。`,
    };
  },
  // U2 加加減減（三位數加減）
  2: (cat) => {
    const isAdd = Math.random() < 0.5;
    const a = randInt(125, 480);
    const b = randInt(118, 395);
    const ans = isAdd ? a + b : Math.max(a, b) - Math.min(a, b);
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: isAdd ? `算算看： ${a} ＋ ${b} ＝ （　　）` : `算算看： ${big} － ${small} ＝ （　　）`,
        answer: String(ans),
        explanation: isAdd ? `${a} ＋ ${b} ＝ ${ans}。` : `${big} － ${small} ＝ ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: isAdd
        ? `兒童節活動發氣球，上午發了 ${a} 顆，下午發了 ${b} 顆，一整天共發了幾顆氣球？`
        : `果園採了 ${big} 顆水蜜桃，賣掉 ${small} 顆後，還剩下幾顆？`,
      options: buildNumberChoices(ans, 10, 10, ' 顆'),
      answer: `${ans} 顆`,
      explanation: isAdd ? `${a} ＋ ${b} ＝ ${ans} 顆。` : `${big} － ${small} ＝ ${ans} 顆。`,
    };
  },
  // U3 幾公尺
  3: (cat) => {
    const m = randInt(2, 8);
    const cm = randInt(4, 95);
    const totalCm = m * 100 + cm;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `長度換算： ${m} 公尺 ${cm} 公分 ＝ （　　）公分`,
        answer: String(totalCm),
        unitSuffix: '公分',
        explanation: `1 公尺 ＝ 100 公分，${m * 100} ＋ ${cm} ＝ ${totalCm} 公分。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `跳遠比賽，小宇跳了 ${m} 公尺 ${cm} 公分，換算成公分是多少公分？`,
      options: shuffle([
        `${totalCm} 公分`,
        `${m * 10 + cm} 公分`,
        `${totalCm + 100} 公分`,
        `${totalCm - 10} 公分`,
      ]),
      answer: `${totalCm} 公分`,
      explanation: `${m} 公尺是 ${m * 100} 公分，加上 ${cm} 公分等於 ${totalCm} 公分。`,
    };
  },
  // U4 年月日
  4: (cat) => {
    const yrs = randInt(1, 3);
    const mos = randInt(2, 11);
    const totalMos = yrs * 12 + mos;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `時間換算： ${yrs} 年 ${mos} 個月 ＝ （　　）個月`,
        answer: String(totalMos),
        unitSuffix: '個月',
        explanation: `1 年有 12 個月，${yrs} × 12 ＋ ${mos} ＝ ${totalMos} 個月。`,
      };
    }
    const weeks = randInt(2, 6);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `暑假夏令營一共舉辦 ${weeks} 個星期，請問一共是幾天？`,
      options: buildNumberChoices(weeks * 7, 7, 7, ' 天'),
      answer: `${weeks * 7} 天`,
      explanation: `1 個星期有 7 天，7 × ${weeks} ＝ ${weeks * 7} 天。`,
    };
  },
  // U5 0、1、10 的乘法
  5: (cat) => {
    const m1 = pickOne([0, 1, 10]);
    const m2 = randInt(3, 9);
    const ans = m1 * m2;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `算算看： ${m1} × ${m2} ＝ （　　）`,
        answer: String(ans),
        explanation:
          m1 === 0
            ? `0 乘以任何數都是 0。`
            : m1 === 1
              ? `1 的 ${m2} 倍是 ${ans}。`
              : `10 的 ${m2} 倍是 ${ans}。`,
      };
    }
    const n10 = randInt(2, 7);
    const n1 = randInt(2, 8);
    const score = 10 * n10 + 1 * n1;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `投球遊戲：投進 10 分籃 ${n10} 球、1 分籃 ${n1} 球、0 分區 4 球，一共得到幾分？`,
      options: buildNumberChoices(score, 10, 4, ' 分'),
      answer: `${score} 分`,
      explanation: `10×${n10} ＝ ${10 * n10}，1×${n1} ＝ ${n1}，0×4 ＝ 0，合起來是 ${score} 分。`,
    };
  },
  // U6 重量
  6: (cat) => {
    const a = randInt(9, 22);
    const b = randInt(4, a - 2);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `甲物和 ${a} 個小積木一樣重，乙物和 ${b} 個小積木一樣重，甲物比乙物重幾個小積木？`,
        answer: String(a - b),
        unitSuffix: '個',
        explanation: `${a} － ${b} ＝ ${a - b} 個。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `鉛筆盒和 ${a} 個拾元硬幣一樣重，膠水和 ${b} 個拾元硬幣一樣重，兩樣合起來和幾個拾元硬幣一樣重？`,
      options: buildNumberChoices(a + b, 10, 2, ' 個'),
      answer: `${a + b} 個`,
      explanation: `${a} ＋ ${b} ＝ ${a + b} 個。`,
    };
  },
  // U7 兩步驟的計算（乘加、乘減）
  7: (cat) => {
    const price = randInt(4, 9);
    const qty = randInt(3, 8);
    const extra = randInt(5, 20);
    const isAdd = Math.random() < 0.5;
    const ans = isAdd ? price * qty + extra : Math.max(price * qty, extra + 5) - extra;
    if (cat === 'calc') {
      const prod = price * qty;
      const finalAns = prod + extra;
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `先算「${price} × ${qty}」，再加上「${extra}」，結果是多少？`,
        answer: String(finalAns),
        explanation: `${price} × ${qty} ＝ ${prod}，${prod} ＋ ${extra} ＝ ${finalAns}。`,
      };
    }
    const pay = 100;
    const cost = price * qty;
    const change = pay - cost;
    void ans;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `每顆茶葉蛋賣 ${price} 元，買了 ${qty} 顆，付一張 100 元鈔票可以找回幾元？`,
      options: buildNumberChoices(change, 10, 5, ' 元'),
      answer: `${change} 元`,
      explanation: `先算買蛋共 ${price} × ${qty} ＝ ${cost} 元，再算找錢 100 － ${cost} ＝ ${change} 元。`,
    };
  },
  // U8 分東西（分裝與平分）
  8: (cat) => {
    const perBag = randInt(3, 9);
    const bags = randInt(3, 9);
    const total = perBag * bags;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `填填看： ${perBag} × （　　） ＝ ${total}`,
        answer: String(bags),
        explanation: `利用九九乘法：${perBag} × ${bags} ＝ ${total}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `老師把 ${total} 張色紙平分給 ${bags} 個小組，每個小組分到一樣多張，請問每組可分到幾張？`,
      options: buildNumberChoices(perBag, 2, 1, ' 張'),
      answer: `${perBag} 張`,
      explanation: `想：（　）× ${bags} ＝ ${total}，因為 ${perBag} × ${bags} ＝ ${total}，每組分到 ${perBag} 張。`,
    };
  },
  // U9 單位分數
  9: (cat) => {
    const d1 = randInt(2, 6);
    const d2 = randInt(d1 + 1, 10);
    if (cat === 'calc') {
      return {
        type: 'single_choice',
        mathCategory: 'calc',
        question: `比較單位分數大小：「 1/${d1} 」和「 1/${d2} 」哪一個比較大？`,
        options: shuffle([`1/${d1}`, `1/${d2}`, '一樣大', '無法比較']),
        answer: `1/${d1}`,
        explanation: `同樣的 1 個東西平分成越少份，每一份就越大！因為 ${d1} ＜ ${d2}，所以 1/${d1} ＞ 1/${d2}。`,
      };
    }
    const parts = randInt(3, 12);
    return {
      type: 'fill_in',
      mathCategory: 'word',
      question: `把一個圓形蔥油餅「平分成 ${parts} 等分」，其中的 1 等分是幾分之幾張蔥油餅？（請填分數如 1/5）`,
      answer: `1/${parts}`,
      unitSuffix: '張',
      explanation: `平分成 ${parts} 等分，每 1 份就是 ${parts} 分之 1，記作 1/${parts}。`,
    };
  },
  // U10 面的大小與立體
  10: (cat) => {
    const countBoxes = randInt(2, 4);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `1 個正方體有 6 個面，${countBoxes} 個分開擺放的正方體一共有幾個面？`,
        answer: String(6 * countBoxes),
        unitSuffix: '個面',
        explanation: `6 × ${countBoxes} ＝ ${6 * countBoxes} 個面。`,
      };
    }
    const aSq = randInt(8, 16);
    const bSq = randInt(5, aSq - 2);
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `甲圖卡蓋滿了 ${aSq} 個一樣大的小方格，乙圖卡蓋滿了 ${bSq} 個小方格，甲圖卡的面比乙圖卡大幾個小方格？`,
      options: buildNumberChoices(aSq - bSq, 1, 1, ' 個'),
      answer: `${aSq - bSq} 個`,
      explanation: `${aSq} － ${bSq} ＝ ${aSq - bSq} 個小方格。`,
    };
  },
};

// ==================== 六年級上學期（8 單元） ====================

const G6S1_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 質因數分解和短除法
  1: (cat) => {
    const g = pickOne([6, 8, 12, 14, 15, 18]);
    const coprimes: [number, number][] = [[2, 3], [3, 5], [2, 5], [3, 4], [4, 5]];
    const [p, q] = pickOne(coprimes);
    const a = g * p;
    const b = g * q;
    const askLcm = Math.random() < 0.5;
    const ans = askLcm ? lcm(a, b) : gcd(a, b);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: askLcm
          ? `用短除法求「${a}」和「${b}」的最小公倍數 ＝ （　　）`
          : `用短除法求「${a}」和「${b}」的最大公因數 ＝ （　　）`,
        answer: String(ans),
        explanation: askLcm
          ? `最大公因數為 ${g}，最小公倍數 ＝ ${g} × ${p} × ${q} ＝ ${ans}。`
          : `${a} ＝ ${g}×${p}，${b} ＝ ${g}×${q}，最大公因數為 ${ans}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `甲公車每 ${p * 4} 分鐘發一班車，乙公車每 ${q * 4} 分鐘發一班車。早上 7 時兩車同時發車，最快再過幾分鐘又會同時發車？`,
      options: buildNumberChoices(lcm(p * 4, q * 4), 8, 4, ' 分鐘'),
      answer: `${lcm(p * 4, q * 4)} 分鐘`,
      explanation: `求 ${p * 4} 和 ${q * 4} 的最小公倍數，答案為 ${lcm(p * 4, q * 4)} 分鐘。`,
    };
  },
  // U2 分數的除法
  2: (cat) => {
    const n1 = randInt(2, 7);
    const d1 = randInt(n1 + 1, 9);
    const n2 = randInt(2, 5);
    const d2 = randInt(n2 + 1, 8);
    const rawN = n1 * d2;
    const rawD = d1 * n2;
    const g = gcd(rawN, rawD);
    const sn = rawN / g;
    const sd = rawD / g;
    const ansStr = sd === 1 ? String(sn) : `${sn}/${sd}`;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `計算分數除法（填最簡分數，假分數不必化帶分數）： ${n1}/${d1} ÷ ${n2}/${d2} ＝ （　　）`,
        answer: ansStr,
        explanation: `除以分數等於乘以它的倒數：(${n1}/${d1}) × (${d2}/${n2}) ＝ ${rawN}/${rawD} ＝ ${ansStr}。`,
      };
    }
    const totalKg = randInt(3, 9);
    const bagDen = pickOne([4, 5, 8]);
    const bags = totalKg * bagDen;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `有 ${totalKg} 公斤的紅豆，每 1/${bagDen} 公斤裝成一袋，全部裝完可以裝成幾袋？`,
      options: buildNumberChoices(bags, 4, bagDen, ' 袋'),
      answer: `${bags} 袋`,
      explanation: `${totalKg} ÷ (1/${bagDen}) ＝ ${totalKg} × ${bagDen} ＝ ${bags} 袋。`,
    };
  },
  // U3 小數的除法
  3: (cat) => {
    const divisor = pickOne([0.4, 0.5, 0.8, 1.2, 1.5, 2.5]);
    const quotient = randInt(4, 18) / (divisor >= 1 ? 1 : 2);
    const dividend = Number((divisor * quotient).toFixed(2));
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `計算小數除法： ${dividend} ÷ ${divisor} ＝ （　　）`,
        answer: String(quotient),
        explanation: `同乘 10 移位計算：${dividend} ÷ ${divisor} ＝ ${quotient}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `一桶花生油有 ${dividend} 公升，每 ${divisor} 公升裝滿一瓶，一共可以裝滿幾瓶？`,
      options: buildNumberChoices(quotient, 1, 1, ' 瓶'),
      answer: `${quotient} 瓶`,
      explanation: `${dividend} ÷ ${divisor} ＝ ${quotient} 瓶。`,
    };
  },
  // U4 圓周率和圓面積
  4: (cat) => {
    const r = pickOne([5, 10, 15, 20]);
    const askArea = Math.random() < 0.5;
    const val = askArea ? Number((r * r * 3.14).toFixed(2)) : Number((2 * r * 3.14).toFixed(2));
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: askArea
          ? `半徑 ${r} 公分的圓，圓面積大約是多少平方公分？（圓周率用 3.14）`
          : `半徑 ${r} 公分的圓，圓周長大約是多少公分？（圓周率用 3.14）`,
        answer: String(val),
        unitSuffix: askArea ? '平方公分' : '公分',
        explanation: askArea
          ? `圓面積 ＝ 半徑 × 半徑 × 3.14 ＝ ${r} × ${r} × 3.14 ＝ ${val} 平方公分。`
          : `圓周長 ＝ 直徑 × 3.14 ＝ ${r * 2} × 3.14 ＝ ${val} 公分。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `草地上用長 ${r} 公尺的繩子拴住一頭羊，羊繞著木樁最多能吃到的圓形草地面積大約是多少平方公尺？（圓周率用 3.14）`,
      options: shuffle([
        `${Number((r * r * 3.14).toFixed(2))} 平方公尺`,
        `${Number((2 * r * 3.14).toFixed(2))} 平方公尺`,
        `${Number((r * 3.14).toFixed(2))} 平方公尺`,
        `${r * r * 4} 平方公尺`,
      ]),
      answer: `${Number((r * r * 3.14).toFixed(2))} 平方公尺`,
      explanation: `繩長 ${r} 公尺就是半徑：${r} × ${r} × 3.14 ＝ ${Number((r * r * 3.14).toFixed(2))} 平方公尺。`,
    };
  },
  // U5 比和比值
  5: (cat) => {
    const coprimes: [number, number][] = [[2, 3], [3, 4], [3, 5], [4, 7], [5, 8]];
    const [a, b] = pickOne(coprimes);
    const k1 = randInt(2, 5);
    const k2 = randInt(6, 9);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `求相等的比： ${a * k1} ： ${b * k1} ＝ ${a * k2} ： （　　）`,
        answer: String(b * k2),
        explanation: `最簡整數比為 ${a}：${b}，前項 ${a}×${k2}＝${a * k2}，後項 ${b}×${k2}＝${b * k2}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `調製奶茶時，紅茶和鮮奶的容量比固定是 ${a}：${b}。如果倒入 ${a * k2 * 10} 毫升的紅茶，需要搭配幾毫升的鮮奶？`,
      options: buildNumberChoices(b * k2 * 10, 50, 30, ' 毫升'),
      answer: `${b * k2 * 10} 毫升`,
      explanation: `紅茶變成 ${k2 * 10} 倍，鮮奶也要乘以 ${k2 * 10} 倍：${b} × ${k2 * 10} ＝ ${b * k2 * 10} 毫升。`,
    };
  },
  // U6 扇形的弧長和面積
  6: (cat) => {
    const r = 10;
    const deg = pickOne([36, 72, 90, 144, 180, 270]);
    const area = Number(((r * r * 3.14 * deg) / 360).toFixed(2));
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `半徑 ${r} 公分、圓心角 ${deg}° 的扇形，「面積」大約是多少平方公分？（圓周率用 3.14）`,
        answer: String(area),
        unitSuffix: '平方公分',
        explanation: `扇形面積 ＝ ${r} × ${r} × 3.14 × (${deg}/360) ＝ ${area} 平方公分。`,
      };
    }
    const arc = Number(((2 * r * 3.14 * deg) / 360).toFixed(2));
    const perim = Number((arc + 2 * r).toFixed(2));
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `美勞課剪出一個半徑 ${r} 公分、圓心角 ${deg}° 的扇形紙卡，這個扇形的「周長」（弧長＋兩條半徑）大約是幾公分？`,
      options: shuffle([
        `${perim} 公分`,
        `${arc} 公分`,
        `${Number((arc + r).toFixed(2))} 公分`,
        `${area} 公分`,
      ]),
      answer: `${perim} 公分`,
      explanation: `弧長 ＝ 20 × 3.14 × (${deg}/360) ＝ ${arc} 公分，記得加上兩條半徑 20 公分，周長 ＝ ${perim} 公分！`,
    };
  },
  // U7 速率
  7: (cat) => {
    const speedKmh = pickOne([45, 60, 72, 80, 90]);
    const hrs = randInt(2, 5);
    const dist = speedKmh * hrs;
    if (cat === 'calc') {
      const mPerMin = randInt(60, 150);
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `速率單位換算：分速 ${mPerMin} 公尺/分 ＝ 時速（　　）公尺/時`,
        answer: String(mPerMin * 60),
        unitSuffix: '公尺/時',
        explanation: `1 小時有 60 分鐘，每分鐘走 ${mPerMin} 公尺，1 小時走 ${mPerMin} × 60 ＝ ${mPerMin * 60} 公尺。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `爸爸開車行駛高速公路 ${dist} 公里，一共花了 ${hrs} 小時，請問這段路程的平均時速是多少公里/時？`,
      options: buildNumberChoices(speedKmh, 20, 10, ' 公里/時'),
      answer: `${speedKmh} 公里/時`,
      explanation: `速率 ＝ 距離 ÷ 時間 ＝ ${dist} ÷ ${hrs} ＝ ${speedKmh} 公里/時。`,
    };
  },
  // U8 數量關係
  8: (cat) => {
    const n = randInt(6, 20);
    // 用火柴棒排相連的正方形：第1個4根，每多1個多3根 => 3n + 1
    const sticks = 3 * n + 1;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `觀察數列規律： 4 , 7 , 10 , 13 , …… 請問第 ${n} 個數是多少？`,
        answer: String(sticks),
        explanation: `第 1 項是 4，每往後 1 項多 3：4 ＋ 3 × (${n} － 1) ＝ ${sticks}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `用火柴棒橫向排出一列相連的正方形：排 1 個正方形要 4 根、排 2 個要 7 根、排 3 個要 10 根……請問排「${n} 個」相連的正方形共需要幾根火柴棒？`,
      options: shuffle([
        `${sticks} 根`,
        `${4 * n} 根`,
        `${3 * n} 根`,
        `${sticks + 3} 根`,
      ]),
      answer: `${sticks} 根`,
      explanation: `第 1 個正方形 4 根，之後每多 1 個正方形只要再加 3 根：4 ＋ 3 × (${n} － 1) ＝ ${sticks} 根。`,
    };
  },
};

// ==================== 六年級下學期（6 單元） ====================

const G6S2_GENERATORS: Record<number, UnitGeneratorFn> = {
  // U1 四則混合運算
  1: (cat) => {
    const k = randInt(12, 48) / 10;
    const a = randInt(25, 75);
    const b = 100 - a;
    const ans = Number((k * 100).toFixed(1));
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `利用分配律簡化計算： ${k} × ${a} ＋ ${k} × ${b} ＝ （　　）`,
        answer: String(ans),
        explanation: `${k} × (${a} ＋ ${b}) ＝ ${k} × 100 ＝ ${ans}。`,
      };
    }
    const bottle = 1.5;
    const nBottles = randInt(3, 6);
    const used = 0.5;
    const rem = Number((bottle * nBottles - used).toFixed(1));
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `每瓶豆漿有 ${bottle} 公升，媽媽買了 ${nBottles} 瓶，早餐全家人喝掉 ${used} 公升後，還剩下幾公升？`,
      options: shuffle([
        `${rem} 公升`,
        `${Number((rem + 1).toFixed(1))} 公升`,
        `${Number((bottle * nBottles).toFixed(1))} 公升`,
        `${Number(Math.max(0.5, rem - 0.5).toFixed(1))} 公升`,
      ]),
      answer: `${rem} 公升`,
      explanation: `${bottle} × ${nBottles} － ${used} ＝ ${rem} 公升。`,
    };
  },
  // U2 圓形圖
  2: (cat) => {
    const pct = pickOne([10, 15, 20, 25, 30, 35, 40, 45]);
    const deg = (360 * pct) / 100;
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `圓形圖中某項目佔全部的 ${pct}%，它的扇形圓心角是幾度？`,
        answer: String(deg),
        unitSuffix: '度',
        explanation: `360° × ${pct}% ＝ ${deg} 度。`,
      };
    }
    const totalStudents = pickOne([200, 300, 400]);
    const clubCount = (totalStudents * pct) / 100;
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `六年級共有 ${totalStudents} 位學生，社團圓形百分圖顯示參加「籃球社」的學生佔 ${pct}%，請問參加籃球社的有幾人？`,
      options: buildNumberChoices(clubCount, 10, 10, ' 人'),
      answer: `${clubCount} 人`,
      explanation: `${totalStudents} × ${pct}% ＝ ${clubCount} 人。`,
    };
  },
  // U3 基準量和比較量
  3: (cat) => {
    const base = randInt(4, 15) * 20;
    const mult = randInt(2, 5);
    const total = base * (1 + mult);
    if (cat === 'calc') {
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `已知基準量是 ${base}，比較量是基準量的 ${mult} 倍，基準量和比較量的「和」是多少？`,
        answer: String(total),
        explanation: `母子和 ＝ ${base} × (1 ＋ ${mult}) ＝ ${total}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `一雙球鞋的價錢是一雙襪子的 ${mult} 倍，買一雙球鞋和一雙襪子共付了 ${total} 元，請問「一雙襪子（基準量）」是多少元？`,
      options: buildNumberChoices(base, 20, 20, ' 元'),
      answer: `${base} 元`,
      explanation: `把襪子當作 1，球鞋是 ${mult}，合起來是 (1＋${mult}) 倍：${total} ÷ ${1 + mult} ＝ ${base} 元。`,
    };
  },
  // U4 放大圖、縮圖和比例尺
  4: (cat) => {
    const scaleK = randInt(2, 5);
    if (cat === 'calc') {
      const origArea = randInt(4, 15);
      const newArea = origArea * scaleK * scaleK;
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `甲圖面積是 ${origArea} 平方公分，將甲圖畫成「${scaleK} 倍放大圖」後，放大圖的面積是多少平方公分？`,
        answer: String(newArea),
        unitSuffix: '平方公分',
        explanation: `邊長變 ${scaleK} 倍，面積會變成 ${scaleK} × ${scaleK} ＝ ${scaleK * scaleK} 倍：${origArea} × ${scaleK * scaleK} ＝ ${newArea} 平方公分。`,
      };
    }
    const mapCm = randInt(3, 12);
    const scaleM = pickOne([100, 200, 500]); // 1 cm represents scaleM meters
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `在一張比例尺「1：${scaleM * 100}」（圖上 1 公分代表實際 ${scaleM} 公尺）的地圖上，量得學校到圖書館長 ${mapCm} 公分，實際距離是多少公尺？`,
      options: buildNumberChoices(mapCm * scaleM, 100, scaleM, ' 公尺'),
      answer: `${mapCm * scaleM} 公尺`,
      explanation: `圖上 1 公分代表 ${scaleM} 公尺，${mapCm} 公分就是 ${scaleM} × ${mapCm} ＝ ${mapCm * scaleM} 公尺。`,
    };
  },
  // U5 怎樣解題（雞兔問題、和差問題、間隔問題）
  5: (cat) => {
    const rabbits = randInt(3, 10);
    const chickens = randInt(4, 12);
    const heads = rabbits + chickens;
    const legs = rabbits * 4 + chickens * 2;
    if (cat === 'calc') {
      const big = randInt(25, 50);
      const small = randInt(10, big - 4);
      const sum = big + small;
      const diff = big - small;
      if ((sum + diff) % 2 !== 0) {
        return {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `兩數的和是 40、差是 12，請問其中「較大的數」是多少？`,
          answer: '26',
          explanation: `大數 ＝ (和 ＋ 差) ÷ 2 ＝ (40 ＋ 12) ÷ 2 ＝ 26。`,
        };
      }
      return {
        type: 'fill_in',
        mathCategory: 'calc',
        question: `和差問題：已知甲、乙兩數的和是 ${sum}，甲比乙大 ${diff}，求甲數 ＝ （　　）`,
        answer: String(big),
        explanation: `大數 ＝ (和 ＋ 差) ÷ 2 ＝ (${sum} ＋ ${diff}) ÷ 2 ＝ ${big}。`,
      };
    }
    return {
      type: 'single_choice',
      mathCategory: 'word',
      question: `農場裡養了雞和兔子共 ${heads} 隻，數一數牠們的腳一共有 ${legs} 隻腳，請問農場裡有幾隻「兔子」？`,
      options: buildNumberChoices(rabbits, 1, 1, ' 隻'),
      answer: `${rabbits} 隻`,
      explanation: `假設 ${heads} 隻全都是雞，只有 ${heads * 2} 隻腳；實際多了 ${legs} － ${heads * 2} ＝ ${legs - heads * 2} 隻腳，每換 1 隻兔子多 2 隻腳：${legs - heads * 2} ÷ 2 ＝ ${rabbits} 隻兔子！`,
    };
  },
  // U6 柱體的體積和表面積
  6: (cat) => {
    const isCylinder = Math.random() < 0.5;
    if (isCylinder) {
      const r = pickOne([5, 10]);
      const h = randInt(4, 12);
      const vol = Number((r * r * 3.14 * h).toFixed(2));
      return cat === 'calc'
        ? {
            type: 'fill_in',
            mathCategory: 'calc',
            question: `底面半徑 ${r} 公分、柱高 ${h} 公分的圓柱體，「體積」大約是多少立方公分？（圓周率用 3.14）`,
            answer: String(vol),
            unitSuffix: '立方公分',
            explanation: `圓柱體積 ＝ 底面積 × 柱高 ＝ ${r} × ${r} × 3.14 × ${h} ＝ ${vol} 立方公分。`,
          }
        : {
            type: 'single_choice',
            mathCategory: 'word',
            question: `一個圓柱形茶葉罐，底面半徑是 ${r} 公分、高是 ${h} 公分，它的體積大約是多少立方公分？（圓周率用 3.14）`,
            options: shuffle([
              `${vol} 立方公分`,
              `${Number((2 * r * 3.14 * h).toFixed(2))} 立方公分`,
              `${r * r * h} 立方公分`,
              `${Number((vol / 2).toFixed(2))} 立方公分`,
            ]),
            answer: `${vol} 立方公分`,
            explanation: `底面積 ${r}×${r}×3.14 ＝ ${r * r * 3.14}，再乘以柱高 ${h} 得 ${vol} 立方公分。`,
          };
    }
    const baseB = randInt(3, 8) * 2;
    const baseH = randInt(4, 10);
    const prismH = randInt(5, 15);
    const baseArea = (baseB * baseH) / 2;
    const vol = baseArea * prismH;
    return cat === 'calc'
      ? {
          type: 'fill_in',
          mathCategory: 'calc',
          question: `三角柱的底面三角形底為 ${baseB} 公分、高為 ${baseH} 公分，柱高為 ${prismH} 公分，體積是多少立方公分？`,
          answer: String(vol),
          unitSuffix: '立方公分',
          explanation: `先算三角形底面積：${baseB} × ${baseH} ÷ 2 ＝ ${baseArea}；柱體體積 ＝ 底面積 × 柱高 ＝ ${baseArea} × ${prismH} ＝ ${vol} 立方公分。`,
        }
      : {
          type: 'single_choice',
          mathCategory: 'word',
          question: `巧克力包裝盒是一個三角柱，底面三角形面積是 ${baseArea} 平方公分，柱高是 ${prismH} 公分，體積是多少立方公分？`,
          options: buildNumberChoices(vol, 20, baseArea, ' 立方公分'),
          answer: `${vol} 立方公分`,
          explanation: `柱體體積 ＝ 底面積 × 柱高 ＝ ${baseArea} × ${prismH} ＝ ${vol} 立方公分。`,
        };
  },
};

export function generateParametricMathQuestions(
  doc: CurriculumDocument,
  selectedUnits: CurriculumUnit[],
  count: number,
  mathStyle: MathStyle
): QuizQuestion[] {
  const table =
    doc.grade === 1 && doc.semester === 1
      ? G1S1_GENERATORS
      : doc.grade === 1 && doc.semester === 2
        ? G1S2_GENERATORS
        : doc.grade === 2 && doc.semester === 1
          ? G2S1_GENERATORS
          : doc.grade === 2 && doc.semester === 2
            ? G2S2_GENERATORS
            : doc.grade === 5 && doc.semester === 1
              ? G5S1_GENERATORS
              : doc.grade === 5 && doc.semester === 2
                ? G5S2_GENERATORS
                : doc.grade === 6 && doc.semester === 1
                  ? G6S1_GENERATORS
                  : doc.grade === 6 && doc.semester === 2
                    ? G6S2_GENERATORS
                    : null;

  if (!table || selectedUnits.length === 0) return [];

  const results: QuizQuestion[] = [];
  const usedQuestions = new Set<string>();
  let guard = 0;

  while (results.length < count && guard < count * 15) {
    const unit = selectedUnits[guard % selectedUnits.length];
    guard++;
    const gen = table[unit.unitNumber];
    if (!gen) continue;

    const category: 'calc' | 'word' =
      mathStyle === 'calc_only'
        ? 'calc'
        : mathStyle === 'word_only'
          ? 'word'
          : Math.random() < 0.5
            ? 'calc'
            : 'word';

    const raw = gen(category);
    if (usedQuestions.has(raw.question)) continue;
    if (raw.options && new Set(raw.options).size !== raw.options.length) continue;
    if (raw.options && !raw.options.includes(raw.answer)) continue;
    usedQuestions.add(raw.question);

    results.push({
      id: `fm_${doc.grade}s${doc.semester}_u${unit.unitNumber}_${Date.now()}_${results.length}_${Math.random().toString(36).slice(2, 5)}`,
      grade: doc.grade,
      semester: doc.semester,
      subject: doc.subject,
      subjectLabel: doc.subjectLabel,
      unitNumber: unit.unitNumber,
      unitTitle: `第 ${unit.unitNumber} 單元：${unit.title}`,
      type: raw.type,
      mathCategory: raw.mathCategory,
      question: raw.question,
      options: raw.options,
      answer: raw.answer,
      unitSuffix: raw.unitSuffix || '',
      explanation: raw.explanation,
      source: 'builtin_formula',
    });
  }

  return shuffle(results);
}
