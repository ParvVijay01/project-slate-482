import { WebSettings } from "@/types/SessionDatabaseManager";
import { createSlice } from "@reduxjs/toolkit";

const initialState: WebSettings | null = null;

const webSettingSlice = createSlice({
  initialState: initialState,
  name: "webSettings",
  reducers: {
    setWebSettings: (state, action) => {
      return action.payload;
    },
  },
});

export const { setWebSettings } = webSettingSlice.actions;
export default webSettingSlice.reducer;
