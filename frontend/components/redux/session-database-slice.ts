import { createSlice } from "@reduxjs/toolkit";
import { SessionData } from "../../types/SessionDatabaseManager";

const initialState: SessionData | null = null;

const sessionDataBaseManagerSlice = createSlice({
  initialState: initialState,
  name: "sessionDataBaseManager",
  reducers: {
    setSessionDataBaseManager: (state, action) => {
      return action.payload;
    },
  },
});

export const { setSessionDataBaseManager } =
  sessionDataBaseManagerSlice.actions;
export default sessionDataBaseManagerSlice.reducer;
