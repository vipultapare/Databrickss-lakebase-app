import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ANALYTICS_BY_RANGE } from '../../data/mockProjectData';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setAnalyticsRange } from '../../store/uiSlice';
import type { AnalyticsPoint, AnalyticsRange } from '../../types/project';
import { ChartCard, Dropdown, type DropdownOption } from '../common';

const RANGE_OPTIONS: DropdownOption<AnalyticsRange>[] = [
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'Quarter', value: 'quarter' },
];

const VARIANT_FILL: Record<AnalyticsPoint['variant'], string> = {
  striped: 'url(#projectBarHatch)',
  solid: '#1c7c50',
  mint: '#56b685',
  dark: '#0f3d29',
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: AnalyticsPoint }>;
}

function CustomAnalyticsTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#e3e8e5] bg-white px-3.5 py-2.5 shadow-lg">
      <p className="text-xs font-bold text-[#141c18]">Period: {item.label}</p>
      <div className="mt-1.5 space-y-1 text-[11px]">
        <p className="flex items-center justify-between gap-4 text-[#1a7a4c]">
          <span>Completed</span>
          <span className="font-semibold tabular-nums">{item.completed}</span>
        </p>
        <p className="flex items-center justify-between gap-4 text-[#68756e]">
          <span>In Progress</span>
          <span className="font-semibold tabular-nums">{item.inProgress}</span>
        </p>
      </div>
    </div>
  );
}

export function ProjectAnalyticsChart() {
  const dispatch = useAppDispatch();
  const range = useAppSelector((state) => state.ui.analyticsRange);
  const data = ANALYTICS_BY_RANGE[range];

  const completionAvg = Math.round(
    data.reduce((sum, item) => sum + (item.completed / Math.max(1, item.activity)) * 100, 0) /
      data.length
  );

  return (
    <ChartCard
      title="Project Analytics"
      subtitle={`Avg. completion rate ${completionAvg}% across active sprints`}
      className="h-full"
      action={
        <Dropdown
          value={range}
          options={RANGE_OPTIONS}
          onChange={(val) => dispatch(setAnalyticsRange(val))}
          ariaLabel="Select analytics timeframe"
        />
      }
    >
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 24, right: 6, left: 6, bottom: 0 }}
            barCategoryGap="20%"
          >
            <defs>
              <pattern
                id="projectBarHatch"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="8" height="8" fill="#f2f4f3" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#9ba6a0"
                  strokeWidth="3"
                />
              </pattern>
            </defs>

            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#7a8680', fontSize: 12, fontWeight: 500 }}
              dy={8}
            />
            <YAxis hide domain={[0, 110]} />
            <Tooltip
              content={<CustomAnalyticsTooltip />}
              cursor={{ fill: 'rgba(19, 80, 54, 0.04)', radius: 16 }}
            />
            <Bar
              dataKey="activity"
              maxBarSize={46}
              radius={[999, 999, 999, 999]}
              animationDuration={500}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={`${entry.label}-${idx}`}
                  fill={VARIANT_FILL[entry.variant]}
                />
              ))}
              <LabelList
                dataKey="highlight"
                position="top"
                offset={8}
                formatter={(val) => (val ? String(val) : '')}
                style={{
                  fill: '#1c7c50',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
