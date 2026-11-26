import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface FilterState {
  minFreq: number;
  maxFreq: number;
}

const initialState: FilterState = {
  minFreq: 0,
  maxFreq: 1,
};

const filterSlice = createSlice({
  name: 'filter',
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<{ min: number; max: number }>) => {
      state.minFreq = action.payload.min;
      state.maxFreq = action.payload.max;
    },
    resetFilter: (state) => {
      state.minFreq = 0;
      state.maxFreq = 1;
    },
  },
});

export const { setFilter, resetFilter } = filterSlice.actions;
export default filterSlice.reducer;