// src/store/authSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { loginUser, logoutUser, type LoginRequest, type UserOut } from '../api/client';

interface AuthState {
  isAuthenticated: boolean;
  user: UserOut | null;
  loading: boolean;
  error: string | null;
}

// Инициализация из localStorage (если пользователь уже заходил)
const savedUser = localStorage.getItem('user');
const initialState: AuthState = {
  isAuthenticated: !!savedUser,
  user: savedUser ? JSON.parse(savedUser) : null,
  loading: false,
  error: null,
};

// Thunk для входа
export const loginThunk = createAsyncThunk(
  'auth/login',
  async (credentials: LoginRequest, { rejectWithValue }) => {
    try {
      const user = await loginUser(credentials);
      return user;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || 'Ошибка авторизации');
    }
  }
);

// Thunk для выхода
export const logoutThunk = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await logoutUser();
    } catch (error: any) {
      // Даже если сервер ответил ошибкой, мы выходим локально
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    resetAuth: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      localStorage.removeItem('user'); // Очищаем при сбросе
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload;
        // СОХРАНЯЕМ ПРИ УСПЕШНОМ ВХОДЕ
        localStorage.setItem('user', JSON.stringify(action.payload));
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        localStorage.removeItem('user'); // ОЧИЩАЕМ ПРИ ВЫХОДЕ
      });
  },
});

export const { resetAuth } = authSlice.actions;
export default authSlice.reducer;