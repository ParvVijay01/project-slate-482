import { Batch } from "@/types/Batch";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState: Batch[] = [];

const BatchSlice = createSlice({
  name: "batch",
  initialState,
  reducers: {
    setBatches: (state: any, action: PayloadAction<Batch[]>) => {
      return action.payload; // ✅ replace array
    },
  },
});

const { setBatches } = BatchSlice.actions;
export { setBatches };
export default BatchSlice.reducer;
