import React, { useMemo, useState } from 'react';
import type { ManifestGrade, PracticeLogEntry } from '../types/quiz';
import { computePracticeStats } from '../services/storage';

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

  const stats = useMemo(
    () => computePracticeStats(logs, gradeFilter),
    [logs, gradeFilter]
  );

  const W = 520;
  const H = 56;
  const padX = 10;
  const padY = 8;
  const maxVal = Math.max(stats.peakDailyCount, 10);

  const coords = stats.dailySeries.map((pt, i) => {
    const x = padX + (i / (stats.dailySeries.length - 1)) * (W - padX * 2);
    const y = H - padY - (pt.count / maxVal) * (H - padY * 2);
    return { ...pt, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    `M ${coords[0].x.toFixed(1)},${H - padY} ` +
    coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)},${H - padY} Z`;

  const hoveredPoint = activePointIdx !== null ? coords[activePointIdx] : null;

  return (
    <section className="grid grid-cols-1 items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs sm:px-5 md:grid-cols-[295px_1fr] md:gap-5">
      {/* 左側：標題、年級切換與 3 格精巧數字 */}
      <div className="flex flex-col gap-2.5 border-b border-dashed border-slate-200 pb-3 md:border-r md:border-b-0 md:pr-4 md:pb-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-700">📊 練習紀錄</span>
          <div className="inline-flex gap-0.5 rounded-lg bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setGradeFilter('all')}
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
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
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                  gradeFilter === g.grade
                    ? 'bg-white text-blue-600 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {g.grade}年級
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-1.5">
            <div className="text-[11px] font-semibold text-slate-500">今日題數</div>
            <div className="mt-0.5 text-lg leading-tight font-extrabold text-blue-600">
              {stats.todayCount}
              <span className="ml-0.5 text-[11px] font-bold">題</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-1.5">
            <div className="text-[11px] font-semibold text-slate-500">🔥 連續</div>
            <div className="mt-0.5 text-lg leading-tight font-extrabold text-amber-600">
              {stats.streakDays}
              <span className="ml-0.5 text-[11px] font-bold">天</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-1.5">
            <div className="text-[11px] font-semibold text-slate-500">累計題數</div>
            <div className="mt-0.5 text-lg leading-tight font-extrabold text-slate-800">
              {stats.totalCount}
              <span className="ml-0.5 text-[11px] font-bold">題</span>
            </div>
          </div>
        </div>
      </div>

      {/* 右側：近 14 天每日作答平滑面積折線圖 */}
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span>近 14 天每日作答趨勢</span>
          <span className="text-blue-600">
            {hoveredPoint
              ? `${hoveredPoint.label}：${hoveredPoint.count} 題`
              : `最高單日 ${stats.peakDailyCount} 題`}
          </span>
        </div>

        <div
          className="h-14 w-full"
          onMouseLeave={() => setActivePointIdx(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-full w-full overflow-visible"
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
              y1={H - padY}
              x2={W - padX}
              y2={H - padY}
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
                {/* 放大透明觸控感應區，方便平板手指點選查看單日題數 */}
                <circle cx={c.x} cy={c.y} r={10} fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={c.isToday ? 4.5 : activePointIdx === idx ? 4 : 3}
                  fill={c.isToday ? '#10b981' : c.count > 0 ? '#2563eb' : '#cbd5e1'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                >
                  <title>{`${c.label}：${c.count} 題`}</title>
                </circle>
              </g>
            ))}
          </svg>
        </div>

        <div className="flex justify-between text-[10.5px] text-slate-400">
          <span>{coords[0]?.label}</span>
          <span>{coords[4]?.label}</span>
          <span>{coords[8]?.label}</span>
          <span className="font-bold text-blue-600">今天 ({stats.todayCount}題)</span>
        </div>
      </div>
    </section>
  );
};
