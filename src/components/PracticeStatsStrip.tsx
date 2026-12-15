import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ManifestGrade, PracticeLogEntry } from '../types/quiz';
import { computePracticeStats } from '../services/storage';
import {
  DROPS_PER_PLANT,
  GardenAlmanacModal,
  PLANT_SPECIES,
  PlantSvg,
  computeGardenProgress,
} from './PlantGardenSvg';

interface PracticeStatsStripProps {
  logs: PracticeLogEntry[];
  availableGrades: ManifestGrade[];
}

export const PracticeStatsStrip: React.FC<PracticeStatsStripProps> = ({
  logs,
  availableGrades,
}) => {
  const [gradeFilter, setGradeFilter] = useState<'all' | number>('all');
  const [activePointIdx, setActivePointIdx] = useState<number | null>(null);
  const [almanacOpen, setAlmanacOpen] = useState<boolean>(false);
  const chartWrapRef = useRef<HTMLDivElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(520);

  // 動態量測容器真實寬度，讓 SVG 1:1 撐滿全寬不縮在中間，且日期座標與圓點 100% 垂直對齊
  useEffect(() => {
    const el = chartWrapRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setChartWidth(Math.round(el.clientWidth));
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stats = useMemo(
    () => computePracticeStats(logs, gradeFilter),
    [logs, gradeFilter]
  );

  const garden = useMemo(
    () => computeGardenProgress(stats.totalDrops),
    [stats.totalDrops]
  );

  const W = Math.max(240, chartWidth);
  const H = 62;
  const padX = 18;
  const plotTop = 7;
  const plotBottom = 43;
  const labelY = 58;
  const maxVal = Math.max(stats.peakDailyCount, 10);

  const coords = stats.dailySeries.map((pt, i) => {
    const x = padX + (i / (stats.dailySeries.length - 1)) * (W - padX * 2);
    const y = plotBottom - (pt.count / maxVal) * (plotBottom - plotTop);
    return { ...pt, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    `M ${coords[0].x.toFixed(1)},${plotBottom} ` +
    coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)},${plotBottom} Z`;

  const hoveredPoint = activePointIdx !== null ? coords[activePointIdx] : null;
  const scopeLabel = gradeFilter === 'all' ? '全部年級合計' : `${gradeFilter}年級專屬花園`;
  const tickIndices = new Set([0, 4, 9, coords.length - 1]);

  return (
    <>
      <section className="grid grid-cols-1 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs min-[480px]:grid-cols-[216px_1fr] sm:px-4">
        {/* 左半邊：小花園養成生態盒（點擊展開 8 種植物圖鑑） */}
        <button
          type="button"
          onClick={() => setAlmanacOpen(true)}
          title="點擊查看 8 種植物養成圖鑑"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-green-50/70 p-2 text-left transition hover:border-emerald-400"
        >
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-sky-200 bg-gradient-to-b from-sky-100 via-emerald-50 to-green-100">
            <PlantSvg
              plant={garden.currentPlant}
              lv={garden.stage.lv}
              goldenPot={garden.isGoldenPot}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-xs font-extrabold text-emerald-950">
                {garden.currentPlant.emoji} {garden.currentPlant.name}
              </span>
              <span className="shrink-0 rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                Lv.{garden.stage.lv}
              </span>
            </div>

            <div className="mt-0.5 text-[10.5px] font-bold text-emerald-700">
              {garden.stage.title}
            </div>

            <div className="mt-1 h-1.5 overflow-hidden rounded-full border border-emerald-200 bg-emerald-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-all duration-300"
                style={{ width: `${garden.progressPercent}%` }}
              />
            </div>

            <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-semibold text-emerald-800">
              <span>
                {garden.cycleDrops}/{DROPS_PER_PLANT}💧
              </span>
              <span>{garden.nextMilestoneText}</span>
            </div>

            {/* 8 格已收成植物小徽章架 */}
            <div className="mt-1 flex items-center gap-0.5">
              {PLANT_SPECIES.map((sp, idx) => {
                const earned = garden.harvestedTotal > idx;
                return (
                  <span
                    key={sp.id}
                    className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded text-[9px] ${
                      earned
                        ? 'border border-emerald-400 bg-white'
                        : 'border border-dashed border-emerald-300/80 bg-white/60 text-emerald-400'
                    }`}
                  >
                    {earned ? sp.emoji : '·'}
                  </span>
                );
              })}
            </div>
          </div>
        </button>

        {/* 右半邊：上排單行數據膠囊＋年級切換，下排近 14 天趨勢折線圖 */}
        <div className="flex min-w-0 flex-col justify-between gap-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5">
                今日 <strong className="text-xs font-extrabold text-blue-600">{stats.todayCount}</strong> 題
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5">
                🔥 連續 <strong className="text-xs font-extrabold text-amber-600">{stats.streakDays}</strong> 天
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5">
                累計 <strong className="text-xs font-extrabold text-slate-800">{stats.totalCount}</strong> 題
              </span>
              {hoveredPoint && (
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-700">
                  {hoveredPoint.label}：{hoveredPoint.count} 題
                </span>
              )}
            </div>

            <div className="inline-flex gap-0.5 rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setGradeFilter('all')}
                className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-bold transition ${
                  gradeFilter === 'all'
                    ? 'bg-white text-blue-600 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                全部
              </button>
              {availableGrades.map((g) => (
                <button
                  key={g.grade}
                  type="button"
                  onClick={() => setGradeFilter(g.grade)}
                  className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-bold transition ${
                    gradeFilter === g.grade
                      ? 'bg-white text-blue-600 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {g.grade}年
                </button>
              ))}
            </div>
          </div>

          <div
            ref={chartWrapRef}
            className="w-full"
            style={{ height: `${H}px` }}
            onMouseLeave={() => setActivePointIdx(null)}
          >
            <svg
              viewBox={`0 0 ${W} ${H}`}
              width={W}
              height={H}
              className="block w-full overflow-visible"
              role="img"
              aria-label="近 14 天每日作答題數折線圖"
            >
              <defs>
                <linearGradient id="practiceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line
                x1={padX}
                y1={plotBottom}
                x2={W - padX}
                y2={plotBottom}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <path d={areaPath} fill="url(#practiceAreaGrad)" />
              <polyline
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />

              {coords.map((c, idx) => (
                <g
                  key={c.dateKey}
                  className="cursor-pointer"
                  onMouseEnter={() => setActivePointIdx(idx)}
                  onClick={() => setActivePointIdx(idx)}
                >
                  <circle cx={c.x} cy={c.y} r={10} fill="transparent" />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={c.isToday ? 4.2 : activePointIdx === idx ? 3.8 : 2.8}
                    fill={c.isToday ? '#10b981' : c.count > 0 ? '#2563eb' : '#cbd5e1'}
                    stroke="#ffffff"
                    strokeWidth="1.4"
                  >
                    <title>{`${c.label}：${c.count} 題`}</title>
                  </circle>

                  {tickIndices.has(idx) && (
                    <text
                      x={c.x}
                      y={labelY}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={c.isToday ? '700' : '500'}
                      fill={c.isToday ? '#2563eb' : '#94a3b8'}
                    >
                      {c.label}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      <GardenAlmanacModal
        open={almanacOpen}
        garden={garden}
        scopeLabel={scopeLabel}
        onClose={() => setAlmanacOpen(false)}
      />
    </>
  );
};
