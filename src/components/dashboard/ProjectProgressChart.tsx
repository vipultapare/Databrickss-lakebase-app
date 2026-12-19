import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useAppSelector } from '../../store/hooks';
import { ChartCard } from '../common';

interface GaugeDatum {
  name: string;
  value: number;
  fill: string;
}

export function ProjectProgressChart() {
  const tasks = useAppSelector((state) => state.workspace.tasks);

  const total = tasks.length || 1;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const pending = tasks.filter(
    (t) => t.status === 'Pending' || t.status === 'At Risk'
  ).length;

  const completedPct = Math.round((completed / total) * 100);

  const chartData: GaugeDatum[] = [
    { name: 'Completed', value: completed, fill: '#1c7c50' },
    { name: 'In Progress', value: inProgress, fill: '#0f3d29' },
    { name: 'Pending', value: pending, fill: 'url(#progressPendingHatch)' },
  ];

  return (
    <ChartCard
      title="Project Progress"
      subtitle="Task completion distribution"
      className="h-full"
    >
      <div className="relative mx-auto h-[185px] w-full max-w-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <defs>
              <pattern
                id="progressPendingHatch"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="8" height="8" fill="#f3f5f4" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#9ba6a0"
                  strokeWidth="2.8"
                />
              </pattern>
            </defs>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="84%"
              startAngle={180}
              endAngle={0}
              innerRadius={74}
              outerRadius={106}
              paddingAngle={2}
              stroke="none"
              cornerRadius={12}
              animationDuration={550}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${String(value)} tasks`, String(name)]}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #e3e8e5',
                fontSize: 12,
                boxShadow: '0 8px 24px rgba(17,28,24,0.1)',
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute right-0 bottom-5 left-0 flex flex-col items-center">
          <span className="text-[42px] leading-none font-bold tracking-[-0.03em] text-[#141c18] tabular-nums">
            {completedPct}%
          </span>
          <span className="mt-1.5 text-xs font-medium text-[#68756e]">
            Project Ended
          </span>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#5d6a63]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#1c7c50]" />
          Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0f3d29]" />
          In Progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full border border-[#9ba6a0]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, #9ba6a0 0, #9ba6a0 2px, #f2f4f3 2px, #f2f4f3 4px)',
            }}
          />
          Pending
        </span>
      </div>
    </ChartCard>
  );
}
