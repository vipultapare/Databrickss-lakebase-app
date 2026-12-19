import { Drawer, Tooltip } from '@mui/material';
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ChevronsLeft,
  ChevronsRight,
  FolderKanban,
  LayoutGrid,
  LogOut,
  Settings,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openModal, setMobileDrawerOpen, toggleSidebar } from '../../store/uiSlice';

interface NavEntry {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
}

function BrandLogo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : 'px-2'}`}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#135036] bg-[#e9f5ef]">
        <span className="h-3.5 w-3.5 rounded-full border-[2.5px] border-[#1c7c50]" />
      </div>
      {!collapsed ? (
        <span className="text-[20px] font-bold tracking-[-0.03em] text-[#141c18]">
          Planora
        </span>
      ) : null}
    </div>
  );
}

interface SidebarContentProps {
  collapsed: boolean;
  isMobile?: boolean;
}

function SidebarContent({ collapsed, isMobile = false }: SidebarContentProps) {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const openTasksCount = useAppSelector(
    (state) => state.workspace.tasks.filter((t) => t.status !== 'Completed').length
  );

  const menuItems: NavEntry[] = [
    { label: 'Dashboard', to: '/', icon: LayoutGrid },
    { label: 'Projects', to: '/projects', icon: FolderKanban },
    {
      label: 'Tasks',
      to: '/tasks',
      icon: CheckSquare,
      badge: openTasksCount > 9 ? `${openTasksCount}+` : String(openTasksCount),
    },
    { label: 'Calendar', to: '/calendar', icon: Calendar },
    { label: 'Analytics', to: '/analytics', icon: BarChart3 },
    { label: 'Team', to: '/team', icon: Users },
  ];

  const generalItems: NavEntry[] = [
    { label: 'Settings', to: '/settings', icon: Settings },
  ];

  const closeMobile = () => {
    if (isMobile) dispatch(setMobileDrawerOpen(false));
  };

  const renderNavLink = (item: NavEntry) => {
    const isActive =
      item.to === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(item.to);
    const Icon = item.icon;

    const linkContent = (
      <NavLink
        to={item.to}
        onClick={closeMobile}
        className={`group relative flex items-center rounded-xl py-2.5 text-[14px] transition-all duration-150 ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-4'
        } ${
          isActive
            ? 'font-semibold text-[#141c18]'
            : 'font-medium text-[#75817b] hover:bg-[#edf1ee] hover:text-[#141c18]'
        }`}
      >
        {isActive ? (
          <span
            className={`absolute top-1.5 bottom-1.5 w-[4px] rounded-r-full bg-[#135036] ${
              collapsed ? '-left-3' : '-left-4'
            }`}
          />
        ) : null}

        <Icon
          className={`h-[19px] w-[19px] shrink-0 transition-colors ${
            isActive ? 'text-[#135036]' : 'text-[#87928d] group-hover:text-[#141c18]'
          }`}
          strokeWidth={isActive ? 2.4 : 1.9}
        />

        {!collapsed ? <span className="truncate">{item.label}</span> : null}

        {!collapsed && item.badge ? (
          <span className="ml-auto inline-flex min-w-[26px] items-center justify-center rounded-[6px] bg-[#135036] px-1.5 py-0.5 text-[10px] font-bold text-white">
            {item.badge}
          </span>
        ) : null}
      </NavLink>
    );

    if (collapsed) {
      return (
        <Tooltip key={item.to} title={item.label} placement="right" arrow>
          <div>{linkContent}</div>
        </Tooltip>
      );
    }

    return <div key={item.to}>{linkContent}</div>;
  };

  return (
    <div className="flex h-full flex-col justify-between bg-[#f7f8f7] px-4 py-6">
      <div>
        {/* Brand */}
        <div className="mb-8 flex items-center justify-between gap-2">
          <BrandLogo collapsed={collapsed} />
        </div>

        {/* MENU section */}
        <div className="mb-6">
          {!collapsed ? (
            <p className="mb-2.5 px-4 text-[11px] font-semibold tracking-[0.06em] text-[#8d9892] uppercase">
              Menu
            </p>
          ) : null}
          <nav className="space-y-1" aria-label="Main navigation">
            {menuItems.map(renderNavLink)}
          </nav>
        </div>

        {/* GENERAL section */}
        <div>
          {!collapsed ? (
            <p className="mb-2.5 px-4 text-[11px] font-semibold tracking-[0.06em] text-[#8d9892] uppercase">
              General
            </p>
          ) : null}
          <nav className="space-y-1" aria-label="General navigation">
            {generalItems.map(renderNavLink)}
            <Tooltip title={collapsed ? 'Logout' : ''} placement="right" arrow>
              <button
                type="button"
                onClick={() => {
                  closeMobile();
                  dispatch(openModal('logout'));
                }}
                className={`group flex w-full items-center rounded-xl py-2.5 text-[14px] font-medium text-[#75817b] transition-colors hover:bg-[#fdecec] hover:text-[#c43838] ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-4'
                }`}
              >
                <LogOut
                  className="h-[19px] w-[19px] shrink-0 text-[#87928d] transition-colors group-hover:text-[#c43838]"
                  strokeWidth={1.9}
                />
                {!collapsed ? <span>Logout</span> : null}
              </button>
            </Tooltip>
          </nav>
        </div>
      </div>

      {/* Bottom dark emerald wave promo card */}
      <div className="mt-6">
        {collapsed ? (
          <Tooltip title="Genie AI Assistant (Upcoming)" placement="right" arrow>
            <button
              type="button"
              onClick={() => dispatch(openModal('geniePreview'))}
              className="deskflow-wave-panel mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md transition-transform hover:scale-105"
              aria-label="Open Genie AI preview"
            >
              <Sparkles className="h-5 w-5 text-[#9ff2c4]" />
            </button>
          </Tooltip>
        ) : (
          <div className="deskflow-wave-panel rounded-[22px] p-4 text-white shadow-md">
            <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#135036]">
              <Sparkles className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <p className="text-[16px] leading-snug font-semibold tracking-tight">
              Try Genie AI
              <br />
              Assistant
            </p>
            <p className="mt-1 text-[11px] text-white/70">
              Query projects &amp; KPIs naturally
            </p>
            <button
              type="button"
              onClick={() => {
                closeMobile();
                dispatch(openModal('geniePreview'));
              }}
              className="mt-4 w-full rounded-full bg-[#1d7d50] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#259460]"
            >
              Preview Roadmap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar() {
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const mobileDrawerOpen = useAppSelector((state) => state.ui.mobileDrawerOpen);

  return (
    <>
      <aside
        className={`relative hidden shrink-0 transition-[width] duration-250 ease-out lg:block ${
          collapsed ? 'w-[84px]' : 'w-[244px]'
        }`}
      >
        <div className="sticky top-4 h-[calc(100vh-2rem)]">
          <Tooltip
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            placement="right"
            arrow
          >
            <button
              type="button"
              onClick={() => dispatch(toggleSidebar())}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="absolute top-7 -right-3.5 z-30 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#dfe5e1] bg-white text-[#5d6a63] shadow-sm transition-colors hover:border-[#135036] hover:text-[#135036]"
            >
              {collapsed ? (
                <ChevronsRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronsLeft className="h-3.5 w-3.5" />
              )}
            </button>
          </Tooltip>
          <div className="h-full overflow-y-auto rounded-[24px] border border-[#eaedeb] bg-[#f7f8f7]">
            <SidebarContent collapsed={collapsed} />
          </div>
        </div>
      </aside>

      <Drawer
        open={mobileDrawerOpen}
        onClose={() => dispatch(setMobileDrawerOpen(false))}
        variant="temporary"
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', lg: 'none' },
          '& .MuiDrawer-paper': {
            width: 268,
            border: 'none',
            backgroundColor: '#f7f8f7',
          },
        }}
      >
        <SidebarContent collapsed={false} isMobile />
      </Drawer>
    </>
  );
}
