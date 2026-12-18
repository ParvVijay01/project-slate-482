import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface ReporteesState {
  data: any[];
  fetched: boolean;
}

const initialState: ReporteesState = {
  data: [],
  fetched: false,
};

const reporteesSlice = createSlice({
  name: "reportees",
  initialState,
  reducers: {
    setReportees: (state, action: PayloadAction<any[]>) => {
      state.data = action.payload;
      state.fetched = true;
    },
    clearReportees: (state) => {
      state.data = [];
      state.fetched = false;
    },
  },
});

export const { setReportees, clearReportees } = reporteesSlice.actions;
export default reporteesSlice.reducer;
