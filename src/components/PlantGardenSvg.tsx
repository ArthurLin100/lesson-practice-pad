import React from 'react';

export interface PlantSpecies {
  id:
    | 'strawberry'
    | 'sunflower'
    | 'tomato'
    | 'cactus'
    | 'tulip'
    | 'sakura'
    | 'apple'
    | 'cypress';
  emoji: string;
  name: string;
  kind: 'herb' | 'tall' | 'cactus' | 'bulb' | 'tree' | 'giant';
}

export interface GardenStageSpec {
  lv: 1 | 2 | 3 | 4 | 5 | 6;
  minDrops: number;
  maxDrops: number;
  title: string;
}

export const DROPS_PER_PLANT = 120;

export const PLANT_SPECIES: PlantSpecies[] = [
  { id: 'strawberry', emoji: '🍓', name: '甜心草莓', kind: 'herb' },
  { id: 'sunflower', emoji: '🌻', name: '陽光向日葵', kind: 'tall' },
  { id: 'tomato', emoji: '🍅', name: '紅寶石番茄', kind: 'herb' },
  { id: 'cactus', emoji: '🌵', name: '開花仙人掌', kind: 'cactus' },
  { id: 'tulip', emoji: '🌷', name: '彩色鬱金香', kind: 'bulb' },
  { id: 'sakura', emoji: '🌸', name: '粉紅櫻花樹', kind: 'tree' },
  { id: 'apple', emoji: '🍎', name: '豐收蘋果樹', kind: 'tree' },
  { id: 'cypress', emoji: '🌲', name: '台灣紅檜神木', kind: 'giant' },
];

export const GARDEN_STAGES: GardenStageSpec[] = [
  { lv: 1, minDrops: 0, maxDrops: 9, title: '空地播種' },
  { lv: 2, minDrops: 10, maxDrops: 29, title: '新芽破土' },
  { lv: 3, minDrops: 30, maxDrops: 54, title: '枝葉舒展' },
  { lv: 4, minDrops: 55, maxDrops: 79, title: '含苞待放' },
  { lv: 5, minDrops: 80, maxDrops: 99, title: '燦爛盛開' },
  { lv: 6, minDrops: 100, maxDrops: 119, title: '豐收結果' },
];

export interface GardenProgressState {
  totalDrops: number;
  harvestedTotal: number;
  cycleDrops: number;
  progressPercent: number;
  currentPlantIndex: number;
  currentPlant: PlantSpecies;
  stage: GardenStageSpec;
  isGoldenPot: boolean;
  dropsToNextStage: number;
  nextMilestoneText: string;
}

export function computeGardenProgress(totalDrops: number): GardenProgressState {
  const safeDrops = Math.max(0, Math.floor(totalDrops));
  const harvestedTotal = Math.floor(safeDrops / DROPS_PER_PLANT);
  const currentPlantIndex = harvestedTotal % PLANT_SPECIES.length;
  const currentPlant = PLANT_SPECIES[currentPlantIndex];
  const cycleDrops = safeDrops % DROPS_PER_PLANT;
  const isGoldenPot = harvestedTotal >= PLANT_SPECIES.length;

  let stage = GARDEN_STAGES[0];
  for (let i = GARDEN_STAGES.length - 1; i >= 0; i--) {
    if (cycleDrops >= GARDEN_STAGES[i].minDrops) {
      stage = GARDEN_STAGES[i];
      break;
    }
  }

  const nextStage = GARDEN_STAGES.find((s) => s.minDrops > cycleDrops);
  const dropsToNextStage = nextStage
    ? nextStage.minDrops - cycleDrops
    : DROPS_PER_PLANT - cycleDrops;
  const nextMilestoneText = nextStage
    ? `再 ${dropsToNextStage}💧 ${nextStage.title.slice(0, 2)}`
    : `再 ${dropsToNextStage}💧 收成換新種`;

  return {
    totalDrops: safeDrops,
    harvestedTotal,
    cycleDrops,
    progressPercent: Math.min(100, Math.round((cycleDrops / DROPS_PER_PLANT) * 100)),
    currentPlantIndex,
    currentPlant,
    stage,
    isGoldenPot,
    dropsToNextStage,
    nextMilestoneText,
  };
}

interface PlantSvgProps {
  plant: PlantSpecies;
  lv: 1 | 2 | 3 | 4 | 5 | 6;
  goldenPot?: boolean;
}

export const PlantSvg: React.FC<PlantSvgProps> = ({ plant, lv, goldenPot = false }) => {
  const potMain = goldenPot ? '#f59e0b' : '#d97757';
  const potRim = goldenPot ? '#fbbf24' : '#e08a6b';
  const potDark = goldenPot ? '#b45309' : '#b55d3f';

  const renderBody = () => {
    if (lv === 1) {
      return (
        <g>
          <ellipse cx="60" cy="88" rx="14" ry="4.5" fill="#7c4d28" />
          <ellipse
            cx="60"
            cy="87"
            rx="4"
            ry="2.6"
            fill="#fde68a"
            stroke="#ca8a04"
            strokeWidth="1"
          />
          <path
            d="M74,72 C74,72 70,77 70,80 A4,4 0 0,0 78,80 C78,77 74,72 74,72 Z"
            fill="#38bdf8"
          />
        </g>
      );
    }

    if (lv === 2) {
      return (
        <g className="plant-sway">
          <path
            d="M60,89 Q60,78 60,73"
            stroke="#22c55e"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse
            cx="52"
            cy="72"
            rx="8.5"
            ry="4.8"
            transform="rotate(-25 52 72)"
            fill="#4ade80"
            stroke="#16a34a"
            strokeWidth="1"
          />
          <ellipse
            cx="68"
            cy="72"
            rx="8.5"
            ry="4.8"
            transform="rotate(25 68 72)"
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth="1"
          />
        </g>
      );
    }

    if (plant.kind === 'cactus') {
      const tall = lv === 3 ? 26 : 34;
      return (
        <g className="plant-sway">
          {lv >= 4 && (
            <>
              <path
                d="M46,72 Q36,72 36,61 Q36,55 41,55 Q45,55 45,62"
                fill="#22c55e"
                stroke="#15803d"
                strokeWidth="1.4"
              />
              <path
                d="M74,68 Q84,68 84,57 Q84,51 79,51 Q75,51 75,58"
                fill="#22c55e"
                stroke="#15803d"
                strokeWidth="1.4"
              />
            </>
          )}
          <rect
            x="46"
            y={88 - tall}
            width="28"
            height={tall + 2}
            rx="14"
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth="1.5"
          />
          <line
            x1="55"
            y1={92 - tall}
            x2="55"
            y2="86"
            stroke="#86efac"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <line
            x1="65"
            y1={92 - tall}
            x2="65"
            y2="86"
            stroke="#86efac"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          {lv === 4 && (
            <circle cx="60" cy="49" r="5" fill="#f472b6" stroke="#db2777" strokeWidth="1" />
          )}
          {lv === 5 && (
            <g transform="translate(60,47)">
              <circle cx="-5" cy="0" r="4.5" fill="#f472b6" />
              <circle cx="5" cy="0" r="4.5" fill="#f472b6" />
              <circle cx="0" cy="-5" r="4.5" fill="#fb7185" />
              <circle cx="0" cy="4" r="4.5" fill="#f472b6" />
              <circle cx="0" cy="0" r="3.2" fill="#fde047" />
            </g>
          )}
          {lv === 6 && (
            <>
              <g transform="translate(60,46)">
                <circle cx="-6" cy="0" r="5" fill="#ec4899" />
                <circle cx="6" cy="0" r="5" fill="#ec4899" />
                <circle cx="0" cy="-6" r="5" fill="#f43f5e" />
                <circle cx="0" cy="0" r="3.5" fill="#fde047" />
              </g>
              <circle cx="40" cy="53" r="4" fill="#fb7185" />
              <circle cx="80" cy="49" r="4" fill="#fb7185" />
            </>
          )}
        </g>
      );
    }

    if (plant.kind === 'tree' || plant.kind === 'giant') {
      const isSakura = plant.id === 'sakura';
      const isGiant = plant.id === 'cypress';
      if (lv === 3) {
        return (
          <g className="plant-sway">
            <path d="M60,89 L60,58" stroke="#854d0e" strokeWidth="5" strokeLinecap="round" />
            <circle cx="60" cy="54" r="14" fill="#22c55e" />
            <circle cx="50" cy="60" r="10" fill="#4ade80" />
            <circle cx="70" cy="60" r="10" fill="#16a34a" />
          </g>
        );
      }

      const crownFill = isSakura && lv >= 5 ? '#fbcfe8' : isGiant ? '#15803d' : '#22c55e';
      const crownSub = isSakura && lv >= 5 ? '#f9a8d4' : isGiant ? '#166534' : '#4ade80';

      return (
        <g className="plant-sway">
          <path d="M56,90 L58,52 L62,52 L65,90 Z" fill="#78350f" />
          <path
            d="M60,64 L48,54 M60,62 L72,53"
            stroke="#78350f"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {isGiant ? (
            <>
              <polygon points="60,18 34,50 86,50" fill={crownFill} />
              <polygon points="60,30 30,64 90,64" fill={crownSub} />
            </>
          ) : (
            <>
              <circle cx="46" cy="50" r="15" fill={crownSub} />
              <circle cx="74" cy="50" r="15" fill={crownSub} />
              <circle cx="60" cy="39" r="18" fill={crownFill} />
            </>
          )}

          {lv === 4 && (
            <>
              <circle cx="50" cy="46" r="3" fill={isSakura ? '#f472b6' : '#fde047'} />
              <circle cx="70" cy="48" r="3" fill={isSakura ? '#f472b6' : '#fde047'} />
              <circle cx="60" cy="36" r="3" fill={isSakura ? '#f472b6' : '#fde047'} />
            </>
          )}

          {lv === 5 &&
            (isSakura ? (
              <>
                <circle cx="46" cy="46" r="4" fill="#ec4899" />
                <circle cx="64" cy="36" r="4" fill="#ec4899" />
                <circle cx="74" cy="50" r="4" fill="#f472b6" />
                <circle cx="55" cy="55" r="3.5" fill="#f472b6" />
              </>
            ) : (
              <>
                <circle cx="48" cy="45" r="4" fill="#ffffff" />
                <circle cx="70" cy="44" r="4" fill="#ffffff" />
                <circle cx="60" cy="34" r="4" fill="#fef08a" />
              </>
            ))}

          {lv === 6 &&
            (isSakura ? (
              <>
                <circle cx="45" cy="44" r="4.5" fill="#ec4899" />
                <circle cx="62" cy="34" r="4.5" fill="#db2777" />
                <circle cx="75" cy="48" r="4.5" fill="#ec4899" />
                <circle cx="53" cy="54" r="4" fill="#f472b6" />
                <circle cx="36" cy="78" r="2.5" fill="#f9a8d4" />
                <circle cx="83" cy="82" r="2.5" fill="#f9a8d4" />
              </>
            ) : isGiant ? (
              <>
                <ellipse cx="38" cy="40" rx="12" ry="4.5" fill="#ffffff" opacity="0.82" />
                <ellipse cx="82" cy="32" rx="11" ry="4" fill="#ffffff" opacity="0.82" />
                <path d="M74,44 Q80,40 84,45 Q79,47 74,44 Z" fill="#2563eb" />
                <circle cx="60" cy="24" r="3.5" fill="#fde047" />
              </>
            ) : (
              <>
                <circle cx="46" cy="46" r="5.2" fill="#ef4444" />
                <circle cx="72" cy="47" r="5.2" fill="#ef4444" />
                <circle cx="59" cy="35" r="5.2" fill="#dc2626" />
                <circle cx="58" cy="55" r="5" fill="#ef4444" />
              </>
            ))}
        </g>
      );
    }

    if (plant.id === 'sunflower' || plant.id === 'tulip') {
      const isSun = plant.id === 'sunflower';
      const topY = lv === 3 ? 56 : 42;
      return (
        <g className="plant-sway">
          <path d={`M60,89 L60,${topY}`} stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
          <ellipse
            cx="48"
            cy="72"
            rx="11"
            ry="5.5"
            transform="rotate(-28 48 72)"
            fill="#22c55e"
          />
          <ellipse
            cx="72"
            cy="68"
            rx="11"
            ry="5.5"
            transform="rotate(28 72 68)"
            fill="#4ade80"
          />
          {lv === 3 && <ellipse cx="60" cy="54" rx="7" ry="10" fill="#4ade80" />}
          {lv === 4 && (
            <ellipse
              cx="60"
              cy="40"
              rx="8"
              ry="11"
              fill={isSun ? '#bef264' : '#fda4af'}
              stroke="#16a34a"
              strokeWidth="1.5"
            />
          )}
          {lv >= 5 &&
            (isSun ? (
              <g transform="translate(60,38)">
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-14"
                    rx="4"
                    ry="7"
                    fill="#facc15"
                    transform={`rotate(${deg})`}
                  />
                ))}
                <circle cx="0" cy="0" r={lv === 6 ? 10 : 8.5} fill="#78350f" />
                {lv === 6 && (
                  <>
                    <circle cx="-3" cy="-2" r="1.2" fill="#fde68a" />
                    <circle cx="3" cy="-2" r="1.2" fill="#fde68a" />
                    <circle cx="0" cy="3" r="1.2" fill="#fde68a" />
                  </>
                )}
              </g>
            ) : (
              <g transform="translate(60,38)">
                <path
                  d="M-11,4 C-12,-12 -4,-14 0,-4 C4,-14 12,-12 11,4 C8,12 -8,12 -11,4 Z"
                  fill={lv === 6 ? '#e11d48' : '#f43f5e'}
                />
                {lv === 6 && <circle cx="16" cy="-8" r="3" fill="#fbbf24" />}
              </g>
            ))}
        </g>
      );
    }

    // 🍓 草莓 / 🍅 小番茄
    const isBerry = plant.id === 'strawberry';
    return (
      <g className="plant-sway">
        <path
          d="M60,89 Q54,68 45,54 M60,89 Q60,65 60,46 M60,89 Q66,68 75,52"
          stroke="#16a34a"
          strokeWidth="3.2"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="44" cy="68" rx="11" ry="6" transform="rotate(-25 44 68)" fill="#22c55e" />
        <ellipse cx="76" cy="66" rx="11" ry="6" transform="rotate(25 76 66)" fill="#22c55e" />
        <ellipse cx="52" cy="56" rx="10" ry="5.5" transform="rotate(-15 52 56)" fill="#4ade80" />
        <ellipse cx="68" cy="56" rx="10" ry="5.5" transform="rotate(15 68 56)" fill="#4ade80" />

        {lv === 4 && (
          <>
            <circle cx="48" cy="52" r="4" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
            <circle cx="72" cy="50" r="4" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
          </>
        )}

        {lv === 5 && (
          <>
            <g fill={isBerry ? '#ffffff' : '#fde047'}>
              <circle cx="46" cy="50" r="5.5" />
              <circle cx="73" cy="48" r="5.5" />
              <circle cx="60" cy="41" r="5.5" />
            </g>
            <circle cx="46" cy="50" r="2" fill="#facc15" />
            <circle cx="73" cy="48" r="2" fill="#facc15" />
            <circle cx="60" cy="41" r="2" fill="#facc15" />
          </>
        )}

        {lv === 6 &&
          (isBerry ? (
            <>
              <path
                d="M41,54 C41,49 51,49 51,54 C51,60 46,64 46,64 C46,64 41,60 41,54 Z"
                fill="#ef4444"
              />
              <path
                d="M68,52 C68,47 78,47 78,52 C78,58 73,62 73,62 C73,62 68,58 68,52 Z"
                fill="#dc2626"
              />
              <path
                d="M55,44 C55,39 65,39 65,44 C65,50 60,54 60,54 C60,54 55,50 55,44 Z"
                fill="#ef4444"
              />
            </>
          ) : (
            <>
              <circle cx="46" cy="55" r="6" fill="#ef4444" />
              <circle cx="74" cy="53" r="6" fill="#dc2626" />
              <circle cx="60" cy="45" r="6" fill="#ef4444" />
            </>
          ))}
      </g>
    );
  };

  return (
    <svg viewBox="0 0 120 122" className="h-full w-full">
      <circle cx="96" cy="22" r="9" fill="#fde047" opacity="0.9" />
      <g fill="#ffffff" opacity="0.85">
        <ellipse cx="28" cy="24" rx="11" ry="6" />
        <ellipse cx="36" cy="22" rx="8" ry="5" />
      </g>

      {renderBody()}

      <path
        d="M34,92 L86,92 L80,114 C79,116 77,117 75,117 L45,117 C43,117 41,116 40,114 Z"
        fill={potMain}
      />
      <ellipse cx="60" cy="92" rx="25" ry="5" fill="#6b4423" />
      <rect
        x="31"
        y="87"
        width="58"
        height="7"
        rx="3.5"
        fill={potRim}
        stroke={potDark}
        strokeWidth="0.8"
      />
      {goldenPot && (
        <text x="60" y="108" textAnchor="middle" fontSize="10" fill="#fef3c7" fontWeight="bold">
          ★
        </text>
      )}
    </svg>
  );
};

interface GardenAlmanacModalProps {
  open: boolean;
  garden: GardenProgressState;
  scopeLabel: string;
  onClose: () => void;
}

export const GardenAlmanacModal: React.FC<GardenAlmanacModalProps> = ({
  open,
  garden,
  scopeLabel,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-1 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-emerald-600 uppercase">
              PLANT ALMANAC · {scopeLabel}
            </div>
            <h3 className="text-lg font-extrabold text-slate-800">
              🌱 小花園植物圖鑑（累積 {garden.totalDrops} 💧）
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-500">
          每作答 1 題獲得 <strong className="text-blue-600">+1💧</strong>，每天首次交卷再送「☀️ 今日陽光{' '}
          <strong className="text-amber-600">+10💧</strong>」！每集滿 120💧 即可收成一株植物解鎖下一顆種子。
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PLANT_SPECIES.map((sp, idx) => {
            const isHarvested = garden.harvestedTotal > idx;
            const isCurrent = garden.currentPlantIndex === idx;
            const showLv = isHarvested ? 6 : isCurrent ? garden.stage.lv : 1;

            return (
              <div
                key={sp.id}
                className={`rounded-xl border p-2.5 text-center ${
                  isHarvested
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : isCurrent
                      ? 'border-blue-300 bg-blue-50/40'
                      : 'border-slate-200 bg-slate-50 opacity-65'
                }`}
              >
                <div className="mx-auto mb-1.5 flex h-20 w-20 items-center justify-center rounded-xl border border-sky-100 bg-gradient-to-b from-sky-100 via-emerald-50 to-green-100">
                  {isHarvested || isCurrent ? (
                    <PlantSvg plant={sp} lv={showLv} goldenPot={garden.isGoldenPot} />
                  ) : (
                    <span className="text-2xl opacity-40">🔒</span>
                  )}
                </div>
                <div className="text-xs font-extrabold text-slate-800">
                  {isHarvested || isCurrent ? `${sp.emoji} ${sp.name}` : '？？？神祕種子'}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  {isHarvested
                    ? '🏆 已收成入庫'
                    : isCurrent
                      ? `栽種中 · Lv.${garden.stage.lv}`
                      : `第 ${idx + 1} 株解鎖`}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            繼續澆水養成
          </button>
        </div>
      </div>
    </div>
  );
};
