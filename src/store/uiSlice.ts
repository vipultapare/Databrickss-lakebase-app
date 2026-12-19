import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { INITIAL_MESSAGES, INITIAL_NOTIFICATIONS } from '../data/mockProjectData';
import type {
  ActiveModalType,
  AnalyticsRange,
  MessageItem,
  NotificationItem,
} from '../types/project';

interface UiState {
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  searchQuery: string;
  analyticsRange: AnalyticsRange;
  activeModal: ActiveModalType;
  activeReminderId: string;
  notifications: NotificationItem[];
  messages: MessageItem[];
  timerSeconds: number;
  timerRunning: boolean;
  isSimulatingLoad: boolean;
  toastMessage: string | null;
}

const initialState: UiState = {
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  searchQuery: '',
  analyticsRange: 'week',
  activeModal: 'none',
  activeReminderId: 'rem-1',
  notifications: INITIAL_NOTIFICATIONS,
  messages: INITIAL_MESSAGES,
  timerSeconds: 5048, // 01:24:08 matching reference screenshot
  timerRunning: true,
  isSimulatingLoad: false,
  toastMessage: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setMobileDrawerOpen(state, action: PayloadAction<boolean>) {
      state.mobileDrawerOpen = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setAnalyticsRange(state, action: PayloadAction<AnalyticsRange>) {
      state.analyticsRange = action.payload;
    },
    openModal(state, action: PayloadAction<ActiveModalType>) {
      state.activeModal = action.payload;
    },
    closeModal(state) {
      state.activeModal = 'none';
    },
    setActiveReminderId(state, action: PayloadAction<string>) {
      state.activeReminderId = action.payload;
    },
    markAllNotificationsRead(state) {
      state.notifications.forEach((n) => {
        n.read = true;
      });
    },
    markNotificationRead(state, action: PayloadAction<string>) {
      const target = state.notifications.find((n) => n.id === action.payload);
      if (target) target.read = true;
    },
    markAllMessagesRead(state) {
      state.messages.forEach((m) => {
        m.unread = false;
      });
    },
    tickProductivityTimer(state) {
      if (state.timerRunning) {
        state.timerSeconds += 1;
      }
    },
    toggleProductivityTimer(state) {
      state.timerRunning = !state.timerRunning;
    },
    resetProductivityTimer(state) {
      state.timerRunning = false;
      state.timerSeconds = 0;
    },
    setSimulatingLoad(state, action: PayloadAction<boolean>) {
      state.isSimulatingLoad = action.payload;
    },
    showToast(state, action: PayloadAction<string>) {
      state.toastMessage = action.payload;
    },
    clearToast(state) {
      state.toastMessage = null;
    },
  },
});

export const {
  toggleSidebar,
  setMobileDrawerOpen,
  setSearchQuery,
  setAnalyticsRange,
  openModal,
  closeModal,
  setActiveReminderId,
  markAllNotificationsRead,
  markNotificationRead,
  markAllMessagesRead,
  tickProductivityTimer,
  toggleProductivityTimer,
  resetProductivityTimer,
  setSimulatingLoad,
  showToast,
  clearToast,
} = uiSlice.actions;

export default uiSlice.reducer;
