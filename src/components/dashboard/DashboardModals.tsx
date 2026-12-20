import { useState, type FormEvent } from 'react';
import { Button, MenuItem, TextField } from '@mui/material';
import { CalendarClock, Sparkles, UserPlus, Video } from 'lucide-react';
import { UPCOMING_REMINDERS } from '../../data/mockProjectData';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { closeModal, showToast } from '../../store/uiSlice';
import {
  addTask,
  addTeamMember,
  createProjectAsync,
  setSelectedProjectId,
  setSelectedTaskId,
  updateProjectStatus,
  updateTaskStatus,
} from '../../store/workspaceSlice';
import type { PriorityLevel, ProjectCategory, WorkStatus } from '../../types/project';
import { Dropdown, Modal, ProgressBar, StatusBadge, type DropdownOption } from '../common';

const STATUS_OPTIONS: DropdownOption<WorkStatus>[] = [
  { label: 'Completed', value: 'Completed' },
  { label: 'In Progress', value: 'In Progress' },
  { label: 'Pending', value: 'Pending' },
  { label: 'At Risk', value: 'At Risk' },
];

const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High', 'Urgent'];
const CATEGORIES: ProjectCategory[] = [
  'Platform',
  'Onboarding',
  'Dashboard',
  'Performance',
  'QA & Release',
  'Data & AI',
];

export function DashboardModals() {
  const dispatch = useAppDispatch();
  const activeModal = useAppSelector((state) => state.ui.activeModal);
  const activeReminderId = useAppSelector((state) => state.ui.activeReminderId);
  const projects = useAppSelector((state) => state.workspace.projects);
  const tasks = useAppSelector((state) => state.workspace.tasks);
  const team = useAppSelector((state) => state.workspace.team);
  const selectedProjectId = useAppSelector((state) => state.workspace.selectedProjectId);
  const selectedTaskId = useAppSelector((state) => state.workspace.selectedTaskId);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? null;
  const activeReminder =
    UPCOMING_REMINDERS.find((r) => r.id === activeReminderId) ?? UPCOMING_REMINDERS[0];

  // Add Project state
  const [projectName, setProjectName] = useState('');
  const [projectOwner, setProjectOwner] = useState('Maya Patel');
  const [projectCategory, setProjectCategory] = useState<ProjectCategory>('Platform');
  const [projectPriority, setProjectPriority] = useState<PriorityLevel>('High');
  const [projectDue, setProjectDue] = useState('Dec 24, 2026');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectSubmitting, setProjectSubmitting] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  // Add Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskProjectId, setTaskProjectId] = useState(projects[0]?.id ?? 'prj-101');
  const [taskAssignee, setTaskAssignee] = useState(team[0]?.name ?? 'Alexandra Deff');
  const [taskPriority, setTaskPriority] = useState<PriorityLevel>('High');
  const [taskDue, setTaskDue] = useState('Dec 18, 2026');
  const [taskHours, setTaskHours] = useState('6');
  const [taskDesc, setTaskDesc] = useState('');

  // Add Team Member state
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('');
  const [memberProject, setMemberProject] = useState(projects[0]?.name ?? '');
  const [memberTask, setMemberTask] = useState('');

  const handleClose = () => {
    setProjectError(null);
    dispatch(closeModal());
    if (activeModal === 'projectDetail') dispatch(setSelectedProjectId(null));
    if (activeModal === 'taskDetail') dispatch(setSelectedTaskId(null));
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;

    setProjectSubmitting(true);
    setProjectError(null);

    try {
      await dispatch(
        createProjectAsync({
          name: projectName.trim(),
          category: projectCategory,
          priority: projectPriority,
          dueDate: projectDue.trim() || 'Dec 24, 2026',
          description:
            projectDesc.trim() ||
            'Created from the Planora Project Management Dashboard.',
        })
      ).unwrap();

      setProjectName('');
      setProjectDesc('');
      dispatch(closeModal());
      dispatch(showToast('New project saved to Lakebase'));
    } catch (err) {
      setProjectError(
        typeof err === 'string' ? err : 'Failed to create project in Lakebase.'
      );
    } finally {
      setProjectSubmitting(false);
    }
  };

  const handleCreateTask = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    dispatch(
      addTask({
        title: taskTitle.trim(),
        projectId: taskProjectId,
        assignee: taskAssignee,
        priority: taskPriority,
        dueDate: taskDue.trim() || 'Dec 18, 2026',
        estimatedHours: Number(taskHours) || 6,
        description: taskDesc.trim() || 'Created from the Dashboard task table.',
      })
    );
    setTaskTitle('');
    setTaskDesc('');
    dispatch(closeModal());
    dispatch(showToast('Task created and assigned successfully'));
  };

  const handleCreateMember = (e: FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberRole.trim()) return;
    dispatch(
      addTeamMember({
        name: memberName.trim(),
        role: memberRole.trim(),
        assignedProject: memberProject || 'Build Analytics Dashboard',
        currentTask: memberTask.trim() || 'Sprint onboarding tasks',
      })
    );
    setMemberName('');
    setMemberRole('');
    setMemberTask('');
    dispatch(closeModal());
    dispatch(showToast(`${memberName.trim()} joined the team`));
  };

  return (
    <>
      {/* New Project Modal */}
      <Modal
        open={activeModal === 'newProject'}
        onClose={handleClose}
        title="Add New Project"
        subtitle="Create a project record inside the Redux-managed mock workspace."
        actions={
          <>
            <Button variant="outlined" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="new-project-form"
              variant="contained"
              disabled={!projectName.trim() || projectSubmitting}
            >
              {projectSubmitting ? 'Creating...' : 'Create Project'}
            </Button>
          </>
        }
      >
        <form id="new-project-form" onSubmit={handleCreateProject} className="space-y-4 pt-2">
          {projectError ? (
            <div className="rounded-xl border border-[#f5c6c6] bg-[#fdf2f2] px-3.5 py-2.5 text-xs text-[#a82424]">
              {projectError}
            </div>
          ) : null}
          <TextField
            label="Project Name"
            placeholder="e.g. Mobile Companion App"
            fullWidth
            required
            size="small"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Project Owner"
              fullWidth
              size="small"
              value={projectOwner}
              onChange={(e) => setProjectOwner(e.target.value)}
            />
            <TextField
              label="Target Due Date"
              fullWidth
              size="small"
              value={projectDue}
              onChange={(e) => setProjectDue(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              select
              label="Category"
              fullWidth
              size="small"
              value={projectCategory}
              onChange={(e) => setProjectCategory(e.target.value as ProjectCategory)}
            >
              {CATEGORIES.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Priority"
              fullWidth
              size="small"
              value={projectPriority}
              onChange={(e) => setProjectPriority(e.target.value as PriorityLevel)}
            >
              {PRIORITIES.map((p) => (
                <MenuItem key={p} value={p}>
                  {p}
                </MenuItem>
              ))}
            </TextField>
          </div>
          <TextField
            label="Description"
            placeholder="Scope, key milestones, or team notes..."
            fullWidth
            multiline
            rows={3}
            size="small"
            value={projectDesc}
            onChange={(e) => setProjectDesc(e.target.value)}
          />
        </form>
      </Modal>

      {/* New Task Modal */}
      <Modal
        open={activeModal === 'newTask'}
        onClose={handleClose}
        title="Add New Task"
        subtitle="Assign a deliverable to a project and team member."
        actions={
          <>
            <Button variant="outlined" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="new-task-form"
              variant="contained"
              disabled={!taskTitle.trim()}
            >
              Create Task
            </Button>
          </>
        }
      >
        <form id="new-task-form" onSubmit={handleCreateTask} className="space-y-4 pt-2">
          <TextField
            label="Task Title"
            placeholder="e.g. Implement RBAC middleware guards"
            fullWidth
            required
            size="small"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              select
              label="Project"
              fullWidth
              size="small"
              value={taskProjectId}
              onChange={(e) => setTaskProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Assignee"
              fullWidth
              size="small"
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
            >
              {team.map((m) => (
                <MenuItem key={m.id} value={m.name}>
                  {m.name}
                </MenuItem>
              ))}
            </TextField>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TextField
              select
              label="Priority"
              fullWidth
              size="small"
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as PriorityLevel)}
            >
              {PRIORITIES.map((p) => (
                <MenuItem key={p} value={p}>
                  {p}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Due Date"
              fullWidth
              size="small"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
            />
            <TextField
              label="Est. Hours"
              type="number"
              fullWidth
              size="small"
              value={taskHours}
              onChange={(e) => setTaskHours(e.target.value)}
            />
          </div>
          <TextField
            label="Notes"
            placeholder="Acceptance criteria or dependencies..."
            fullWidth
            multiline
            rows={2}
            size="small"
            value={taskDesc}
            onChange={(e) => setTaskDesc(e.target.value)}
          />
        </form>
      </Modal>

      {/* Project Detail Modal */}
      <Modal
        open={activeModal === 'projectDetail' && Boolean(selectedProject)}
        onClose={handleClose}
        title={
          selectedProject
            ? `${selectedProject.code} · ${selectedProject.name}`
            : 'Project Details'
        }
        subtitle={selectedProject ? `Owner: ${selectedProject.owner}` : undefined}
        actions={
          <Button variant="contained" onClick={handleClose}>
            Done
          </Button>
        }
      >
        {selectedProject ? (
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eaedeb] bg-[#f7f8f7] p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={selectedProject.status} size="md" />
                <StatusBadge
                  label={`${selectedProject.priority} Priority`}
                  variant="priority"
                  size="md"
                />
                <StatusBadge label={selectedProject.category} variant="neutral" size="md" />
              </div>

              <Dropdown
                value={selectedProject.status}
                options={STATUS_OPTIONS}
                prefix="Status"
                ariaLabel="Update project status"
                onChange={(newStatus) => {
                  dispatch(
                    updateProjectStatus({ id: selectedProject.id, status: newStatus })
                  );
                  dispatch(showToast(`${selectedProject.name} marked ${newStatus}`));
                }}
              />
            </div>

            <div className="rounded-2xl border border-[#eef1ef] p-4">
              <ProgressBar
                value={selectedProject.progress}
                label={`Deliverable completion (${selectedProject.completedTasks}/${selectedProject.totalTasks} tasks)`}
                showValue
                size="md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#eef1ef] p-3">
                <p className="text-[11px] font-medium text-[#7c8781]">Project Owner</p>
                <p className="mt-0.5 font-semibold text-[#141c18]">
                  {selectedProject.owner}
                </p>
              </div>
              <div className="rounded-xl border border-[#eef1ef] p-3">
                <p className="text-[11px] font-medium text-[#7c8781]">Target Due Date</p>
                <p className="mt-0.5 font-semibold text-[#141c18]">
                  {selectedProject.dueDate}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#eef1ef] bg-white p-4">
              <p className="mb-1.5 text-xs font-semibold tracking-wide text-[#7c8781] uppercase">
                Overview
              </p>
              <p className="text-sm leading-relaxed text-[#2d3832]">
                {selectedProject.description}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Task Detail Modal */}
      <Modal
        open={activeModal === 'taskDetail' && Boolean(selectedTask)}
        onClose={handleClose}
        title={
          selectedTask ? `${selectedTask.taskCode} · ${selectedTask.projectName}` : 'Task Details'
        }
        subtitle={selectedTask?.title}
        actions={
          <Button variant="contained" onClick={handleClose}>
            Done
          </Button>
        }
      >
        {selectedTask ? (
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eaedeb] bg-[#f7f8f7] p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={selectedTask.status} size="md" />
                <StatusBadge
                  label={`${selectedTask.priority} Priority`}
                  variant="priority"
                  size="md"
                />
              </div>

              <Dropdown
                value={selectedTask.status}
                options={STATUS_OPTIONS}
                prefix="Status"
                ariaLabel="Update task status"
                onChange={(newStatus) => {
                  dispatch(updateTaskStatus({ id: selectedTask.id, status: newStatus }));
                  dispatch(showToast(`${selectedTask.taskCode} updated to ${newStatus}`));
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl border border-[#eef1ef] p-3">
                <p className="text-[11px] font-medium text-[#7c8781]">Assigned To</p>
                <p className="mt-0.5 font-semibold text-[#141c18]">
                  {selectedTask.assignee}
                </p>
              </div>
              <div className="rounded-xl border border-[#eef1ef] p-3">
                <p className="text-[11px] font-medium text-[#7c8781]">Due Date</p>
                <p className="mt-0.5 font-semibold text-[#141c18]">
                  {selectedTask.dueDate}
                </p>
              </div>
              <div className="rounded-xl border border-[#eef1ef] p-3">
                <p className="text-[11px] font-medium text-[#7c8781]">Effort</p>
                <p className="mt-0.5 font-semibold text-[#135036]">
                  {selectedTask.estimatedHours} hrs
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#eef1ef] bg-white p-4">
              <p className="mb-1.5 text-xs font-semibold tracking-wide text-[#7c8781] uppercase">
                Details
              </p>
              <p className="text-sm leading-relaxed text-[#2d3832]">
                {selectedTask.description}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Add Team Member Modal */}
      <Modal
        open={activeModal === 'addMember'}
        onClose={handleClose}
        title="Add Team Member"
        subtitle="Add a collaborator to the live team performance list."
        maxWidth="xs"
        actions={
          <>
            <Button variant="outlined" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-member-form"
              variant="contained"
              startIcon={<UserPlus className="h-4 w-4" />}
              disabled={!memberName.trim() || !memberRole.trim()}
            >
              Add Member
            </Button>
          </>
        }
      >
        <form id="add-member-form" onSubmit={handleCreateMember} className="space-y-3.5 pt-2">
          <TextField
            label="Full Name"
            placeholder="e.g. Elena Rostova"
            fullWidth
            required
            size="small"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
          />
          <TextField
            label="Role"
            placeholder="e.g. Senior Backend Engineer"
            fullWidth
            required
            size="small"
            value={memberRole}
            onChange={(e) => setMemberRole(e.target.value)}
          />
          <TextField
            select
            label="Assigned Project"
            fullWidth
            size="small"
            value={memberProject}
            onChange={(e) => setMemberProject(e.target.value)}
          >
            {projects.map((p) => (
              <MenuItem key={p.id} value={p.name}>
                {p.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Current Task"
            placeholder="e.g. Design Unity Catalog KPI views"
            fullWidth
            size="small"
            value={memberTask}
            onChange={(e) => setMemberTask(e.target.value)}
          />
        </form>
      </Modal>

      {/* Upcoming Reminder / Meeting Modal */}
      <Modal
        open={activeModal === 'meeting'}
        onClose={handleClose}
        title={activeReminder.title}
        subtitle={`${activeReminder.projectName} · ${activeReminder.subtitle}`}
        maxWidth="xs"
        actions={
          <>
            <Button variant="outlined" onClick={handleClose}>
              Close
            </Button>
            <Button
              variant="contained"
              startIcon={<Video className="h-4 w-4" />}
              onClick={() => {
                dispatch(closeModal());
                dispatch(showToast(`Joined preview for "${activeReminder.title}"`));
              }}
            >
              Join Session
            </Button>
          </>
        }
      >
        <div className="space-y-3 pt-1">
          <div className="flex items-center gap-2.5 rounded-xl bg-[#e6f5ee] px-3.5 py-2.5 text-sm font-medium text-[#135036]">
            <CalendarClock className="h-4 w-4 shrink-0" />
            <span>{activeReminder.timeRange}</span>
          </div>
          <p className="text-sm leading-relaxed text-[#4f5d56]">{activeReminder.notes}</p>
        </div>
      </Modal>

      {/* Genie AI / Data Platform Roadmap Modal */}
      <Modal
        open={activeModal === 'geniePreview'}
        onClose={handleClose}
        title="Genie AI & Platform Roadmap"
        subtitle="Planned enterprise integrations after Phase 1"
        maxWidth="xs"
        actions={
          <Button variant="contained" onClick={handleClose}>
            Got it
          </Button>
        }
      >
        <div className="space-y-3 pt-1">
          <div className="deskflow-wave-panel flex items-center gap-3 rounded-2xl p-4 text-white">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#135036]">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="text-xs leading-relaxed text-white/90">
              Upcoming phases connect NestJS, Databricks Genie, Lakebase, Unity Catalog, SSO authentication, RBAC, and RLS.
            </p>
          </div>
          <p className="text-xs text-[#68756e]">
            Phase 1 uses strictly local mock data managed with Redux Toolkit for a clean, zero-dependency frontend foundation.
          </p>
        </div>
      </Modal>

      {/* Logout Modal */}
      <Modal
        open={activeModal === 'logout'}
        onClose={handleClose}
        title="Sign out of Planora?"
        subtitle="SSO authentication will be integrated in a future phase."
        maxWidth="xs"
        actions={
          <>
            <Button variant="outlined" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={() => {
                dispatch(closeModal());
                dispatch(showToast('Mock session sign-out confirmed'));
              }}
            >
              Sign Out
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#5d6a63]">
          You are viewing the local Phase 1 frontend preview backed by Redux mock data.
        </p>
      </Modal>
    </>
  );
}
