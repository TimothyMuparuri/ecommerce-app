import { configureStore } from "@reduxjs/toolkit";

// Temporary empty reducer to avoid Redux warning
const emptyReducer = (state = {}, action: any) => state;

export const store = configureStore({
  reducer: {
    temp: emptyReducer, // This will be replaced with actual reducers
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
