import { useEffect, useState, type MouseEvent } from 'react';
import { Avatar, Badge, Divider, Menu, MenuItem, Popover } from '@mui/material';
import { Bell, CheckCheck, KeyRound, Mail, Menu as MenuIcon, Settings, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  fetchAuthMode,
  fetchDbHealth,
  fetchMe,
  type AuthMode,
  type DbHealthResponse,
  type MeResponse,
} from '../../api/client';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  markAllMessagesRead,
  markAllNotificationsRead,
  markNotificationRead,
  openModal,
  setMobileDrawerOpen,
  setSearchQuery,
} from '../../store/uiSlice';
import { DevAuthModal } from './DevAuthModal';
import { SearchBar } from './SearchBar';

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const searchQuery = useAppSelector((state) => state.ui.searchQuery);
  const notifications = useAppSelector((state) => state.ui.notifications);
  const messages = useAppSelector((state) => state.ui.messages);

  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [msgAnchor, setMsgAnchor] = useState<HTMLElement | null>(null);
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [dbHealth, setDbHealth] = useState<DbHealthResponse | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [devAuthOpen, setDevAuthOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAuthMode()
      .then((res) => {
        if (!active) return;
        setAuthMode(res.mode);
        return fetchMe();
      })
      .then((identity) => {
        if (active && identity) setMe(identity);
      })
      .catch(() => {
        // Identity is resolved by the Databricks Apps proxy. If it is
        // unavailable, keep the header neutral instead of showing mock users.
      });

    // DB role is a secondary detail; a Lakebase failure must not hide the
    // real signed-in identity.
    fetchDbHealth()
      .then((health) => {
        if (active) setDbHealth(health);
      })
      .catch(() => {
        if (active) setDbHealth(null);
      });

    return () => {
      active = false;
    };
  }, []);

  const displayEmail = me?.email ?? 'Not signed in';
  const displayName =
    me?.displayName ||
    (me?.email ? me.email.split('@')[0] : 'Unknown user');
  const displayInitials = displayName.slice(0, 2).toUpperCase();

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadMessages = messages.filter((m) => m.unread).length;

  const openMessages = (event: MouseEvent<HTMLButtonElement>) => {
    setMsgAnchor(event.currentTarget);
  };

  const openNotifications = (event: MouseEvent<HTMLButtonElement>) => {
    setNotifAnchor(event.currentTarget);
  };

  const openProfile = (event: MouseEvent<HTMLButtonElement>) => {
    setProfileAnchor(event.currentTarget);
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#eaedeb] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(17,28,24,0.025)] sm:px-5">
      {/* Left: mobile menu trigger + global search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={() => dispatch(setMobileDrawerOpen(true))}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e6ebe8] bg-[#f7f8f7] text-[#141c18] transition-colors hover:border-[#135036] hover:text-[#135036] lg:hidden"
        >
          <MenuIcon className="h-5 w-5" />
        </button>

        <SearchBar
          value={searchQuery}
          onChange={(val) => dispatch(setSearchQuery(val))}
          placeholder="Search task, project or member"
          shortcutLabel="⌘ K"
          enableShortcut
          className="w-full max-w-[360px]"
        />
      </div>

      {/* Right: dev auth switcher (local-cli only), messages, notifications, user profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {authMode !== 'databricks-apps' && authMode !== 'databricks-oauth' ? (
          <button
            type="button"
            onClick={() => setDevAuthOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#d6e9df] bg-[#f1f8f4] px-3 text-xs font-semibold text-[#135036] transition-colors hover:bg-[#e4f2ea]"
            title="Switch local Lakebase user with Copy OAuth token"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden md:inline">
              {dbHealth?.appRole ? `RLS: ${dbHealth.appRole}` : 'Switch User'}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={openMessages}
          aria-label="Open messages"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6ebe8] bg-white text-[#414e47] transition-colors hover:border-[#135036]/40 hover:bg-[#f4f8f6] hover:text-[#135036]"
        >
          <Badge
            color="primary"
            variant="dot"
            invisible={unreadMessages === 0}
            sx={{ '& .MuiBadge-badge': { backgroundColor: '#1c7c50' } }}
          >
            <Mail className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </Badge>
        </button>

        <button
          type="button"
          onClick={openNotifications}
          aria-label="Open notifications"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6ebe8] bg-white text-[#414e47] transition-colors hover:border-[#135036]/40 hover:bg-[#f4f8f6] hover:text-[#135036]"
        >
          <Badge
            color="error"
            variant="dot"
            invisible={unreadNotifications === 0}
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </Badge>
        </button>

        <div className="mx-1 hidden h-7 w-px bg-[#eaedeb] sm:block" />

        <button
          type="button"
          onClick={openProfile}
          className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-[#f4f6f5]"
          aria-label="Open user menu"
        >
            <Avatar
              sx={{
                width: 38,
                height: 38,
                bgcolor: '#f5d9cf',
                color: '#8f3920',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: '2px solid #ffffff',
                boxShadow: '0 2px 6px rgba(17,28,24,0.08)',
              }}
            >
              {displayInitials}
            </Avatar>
          <div className="hidden text-left sm:block">
            <p className="text-[13px] leading-tight font-semibold text-[#141c18]">
              {displayName}
            </p>
            <p className="text-[11px] leading-tight text-[#7c8781]">
              {displayEmail}
            </p>
          </div>
        </button>
      </div>

      {/* Messages Popover */}
      <Popover
        open={Boolean(msgAnchor)}
        anchorEl={msgAnchor}
        onClose={() => setMsgAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ mt: 1 }}
      >
        <div className="w-[320px] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#141c18]">Recent Replies</h3>
            <button
              type="button"
              onClick={() => dispatch(markAllMessagesRead())}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#135036] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark read
            </button>
          </div>
          <div className="space-y-2">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 rounded-xl p-2.5 transition-colors ${
                  msg.unread ? 'bg-[#f1f8f4]' : 'hover:bg-[#f7f8f7]'
                }`}
              >
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#141c18]"
                  style={{ backgroundColor: msg.avatarBg }}
                >
                  {msg.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-[#141c18]">
                      {msg.sender}
                    </p>
                    <span className="shrink-0 text-[10px] text-[#7c8781]">{msg.time}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-[#5e6b64]">
                    {msg.preview}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Popover>

      {/* Notifications Popover */}
      <Popover
        open={Boolean(notifAnchor)}
        anchorEl={notifAnchor}
        onClose={() => setNotifAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ mt: 1 }}
      >
        <div className="w-[330px] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#141c18]">Notifications</h3>
              {unreadNotifications > 0 ? (
                <span className="rounded-full bg-[#e6f5ee] px-2 py-0.5 text-[10px] font-bold text-[#135036]">
                  {unreadNotifications} new
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dispatch(markAllNotificationsRead())}
              className="text-xs font-semibold text-[#135036] hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="space-y-2">
            {notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => dispatch(markNotificationRead(notif.id))}
                className={`w-full rounded-xl p-2.5 text-left transition-colors ${
                  notif.read ? 'hover:bg-[#f7f8f7]' : 'bg-[#f1f8f4] hover:bg-[#e7f4ec]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#141c18]">
                    {!notif.read ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1c7c50]" />
                    ) : null}
                    {notif.title}
                  </p>
                  <span className="text-[10px] text-[#7c8781]">{notif.time}</span>
                </div>
                <p className="mt-1 text-[11px] text-[#5e6b64]">{notif.subtitle}</p>
              </button>
            ))}
          </div>
        </div>
      </Popover>

      {/* Profile Menu */}
      <Menu
        open={Boolean(profileAnchor)}
        anchorEl={profileAnchor}
        onClose={() => setProfileAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ mt: 1 }}
      >
        <div className="px-4 py-2.5">
          <p className="text-sm font-semibold text-[#141c18]">{displayName}</p>
          <p className="text-xs text-[#68756e]">
            {dbHealth?.appRole ? `Role: ${dbHealth.appRole}` : 'Role unavailable'}
          </p>
        </div>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem
          onClick={() => {
            setProfileAnchor(null);
            navigate('/settings');
          }}
          sx={{ fontSize: '0.84rem', gap: 1.25, borderRadius: '10px', mx: 0.75 }}
        >
          <Settings className="h-4 w-4 text-[#5e6b64]" />
          Workspace Settings
        </MenuItem>
        <MenuItem
          onClick={() => {
            setProfileAnchor(null);
            dispatch(openModal('logout'));
          }}
          sx={{
            fontSize: '0.84rem',
            gap: 1.25,
            borderRadius: '10px',
            mx: 0.75,
            color: '#c43838',
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </MenuItem>
      </Menu>

      <DevAuthModal
        open={devAuthOpen}
        onClose={() => setDevAuthOpen(false)}
        currentHealth={dbHealth}
        onHealthUpdated={setDbHealth}
      />
    </header>
  );
}
