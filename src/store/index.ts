import { configureStore } from '@reduxjs/toolkit';
import uiReducer from './uiSlice';
import workspaceReducer from './workspaceSlice';

export const store = configureStore({
  reducer: {
    ui: uiReducer,
    workspace: workspaceReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
