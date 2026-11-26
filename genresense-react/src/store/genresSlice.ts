// src/store/genresSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { type Genre, getGenresCatalog } from '../modules/mock';
import { fetchGenres, createGenreDraft, publishGenre, deleteGenreApi, likeGenreApi } from '../api/client';

interface GenresState {
  items: Genre[];
  loading: boolean;
  error: string | null;
  isFallback: boolean;
}

const initialState: GenresState = {
  items: [],
  loading: false,
  error: null,
  isFallback: false,
};

export const loadGenres = createAsyncThunk(
  'genres/loadGenres',
  async (filters: { min: number; max: number }) => {
    try {
      const data = await fetchGenres(filters.min, filters.max);
      return { data, isFallback: false };
    } catch (error) {
      console.warn('Бэкенд недоступен, используем mock-данные (fallback)');
      const mockData = await getGenresCatalog();
      const filtered = mockData.filter(
        (g) => g.frequency >= filters.min && g.frequency <= filters.max
      );
      return { data: filtered, isFallback: true };
    }
  }
);

// ИЗМЕНЕНО: Принимает draftId, чтобы не создавать черновик заново
export const addGenre = createAsyncThunk(
  'genres/addGenre',
  async (data: { draftId: number, description: string, frequency: number, avgLength: number }) => {
    const published = await publishGenre(data.draftId, { 
      description: data.description, 
      frequency: data.frequency,
      avgLength: data.avgLength 
    });
    
    return {
      id: published.id,
      title: published.title,
      description: published.description,
      imageUrl: published.image_url?.replace(/http:\/\/(localhost|127\.0\.0\.1):9000/, '/s3'), 
      videoUrl: published.video_url?.replace(/http:\/\/(localhost|127\.0\.0\.1):9000/, '/s3'),
      frequency: published.frequency,
      avgLength: published.avg_length || 0,
      likes: published.likes_count || 0, 
      isMine: true, 
      isLiked: false,
    } as Genre;
  }
);

export const removeGenre = createAsyncThunk(
  'genres/removeGenre',
  async (id: number) => {
    await deleteGenreApi(id);
    return id;
  }
);

// ИЗМЕНЕНО: Передает isLiked
export const addLike = createAsyncThunk(
  'genres/addLike',
  async (data: { id: number, isLiked: boolean }) => {
    await likeGenreApi(data.id, data.isLiked);
    return data;
  }
);

const genresSlice = createSlice({
  name: 'genres',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadGenres.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadGenres.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.isFallback = action.payload.isFallback;
      })
      .addCase(loadGenres.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Ошибка загрузки';
      })
      .addCase(addGenre.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(removeGenre.fulfilled, (state, action) => {
        state.items = state.items.filter((g) => g.id !== action.payload);
      })
      // ИЗМЕНЕНО: Логика переключения лайка
      .addCase(addLike.fulfilled, (state, action) => {
        const genre = state.items.find(g => g.id === action.payload.id);
        if (genre) {
          if (action.payload.isLiked) {
            genre.isLiked = false;
            genre.likes -= 1;
          } else {
            genre.isLiked = true;
            genre.likes += 1;
          }
        }
      });
  },
});

export default genresSlice.reducer;