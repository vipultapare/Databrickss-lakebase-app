import type { LucideIcon } from 'lucide-react';
import type { Project } from '../../types/project';
import { ProgressBar } from './ProgressBar';
import { StatusBadge } from './StatusBadge';

interface ProjectCardProps {
  project: Project;
  icon: LucideIcon;
  accentColor: string;
  accentBg: string;
  compact?: boolean;
  onClick?: () => void;
}

export function ProjectCard({
  project,
  icon: Icon,
  accentColor,
  accentBg,
  compact = false,
  onClick,
}: ProjectCardProps) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-[#f4f8f6]"
      >
        <span
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
          style={{ backgroundColor: accentBg, color: accentColor }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold text-[#141c18]">
              {project.name}
            </p>
            <span className="shrink-0 text-[10px] font-semibold text-[#135036] tabular-nums">
              {project.progress}%
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#7c8781]">
            Due date: {project.dueDate}
          </p>
          <div className="mt-1.5">
            <ProgressBar
              value={project.progress}
              tone={project.progress === 100 ? 'forest' : 'mint'}
            />
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="deskflow-card deskflow-card-interactive flex w-full flex-col gap-3 p-4 text-left"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: accentBg, color: accentColor }}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </span>
        <StatusBadge label={project.status} />
      </div>

      <div>
        <p className="text-[11px] font-semibold text-[#7c8781]">{project.code}</p>
        <p className="mt-0.5 text-sm font-semibold text-[#141c18]">{project.name}</p>
        <p className="mt-1 text-xs text-[#68756e]">
          {project.owner} · Due {project.dueDate}
        </p>
      </div>

      <ProgressBar
        value={project.progress}
        label={`${project.completedTasks}/${project.totalTasks} tasks`}
        showValue
      />
    </button>
  );
}
