import { AuthState } from "@/types/redux";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState: AuthState = {
  isAuthenticated: false,
  userName: "",
  role: "",
  email: "",
  phone: "",
  token: "",
};

const AuthSlice = createSlice({
  initialState,
  name: "auth",
  reducers: {
    setAuthState: (state: any, action: PayloadAction<Partial<AuthState>>) => {
      const { password: _storedPassword, ...safeState } = state;
      const { password: _incomingPassword, ...safePayload } =
        action.payload as Partial<AuthState> & { password?: unknown };

      return {
        ...safeState,
        ...safePayload,
      };
    },
  },
});

export const { setAuthState } = AuthSlice.actions;
export default AuthSlice.reducer;
