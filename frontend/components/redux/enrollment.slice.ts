import { EnrollmentData } from "@/types/Admission";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState: EnrollmentData = {
  baseDiscounts: [],
};

const EnrollmentSlice = createSlice({
  name: "enrollment",
  initialState,
  reducers: {
    setBaseDiscounts: (state: any, action: PayloadAction<EnrollmentData>) => {
      state.baseDiscounts = action.payload;
    },
  },
});

const { setBaseDiscounts } = EnrollmentSlice.actions;
export { setBaseDiscounts };
export default EnrollmentSlice.reducer;
