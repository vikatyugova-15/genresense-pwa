// src/api/client.ts
import axios from 'axios';
import { type Genre } from '../modules/mock';

const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

export interface UserOut {
  id: number;
  username: string;
  role: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

interface GenresResponse {
  items: any[];
  total: number;
}

export const loginUser = async (data: LoginRequest): Promise<UserOut> => {
  const response = await apiClient.post<UserOut>('/users/login', data);
  return response.data;
};

export const logoutUser = async (): Promise<void> => {
  await apiClient.post('/users/logout');
};

export const fetchGenres = async (minFreq?: number, maxFreq?: number): Promise<Genre[]> => {
  const params: any = {};
  if (minFreq !== undefined) params.min_freq = minFreq;
  if (maxFreq !== undefined) params.max_freq = maxFreq;

  const response = await apiClient.get<GenresResponse>('/genres', { params });
  
  return response.data.items.map((item) => {
    const safeImageUrl = item.image_url ? item.image_url.replace(/http:\/\/(localhost|127\.0\.0\.1):9000/, '/s3') : "";
    const safeVideoUrl = item.video_url ? item.video_url.replace(/http:\/\/(localhost|127\.0\.0\.1):9000/, '/s3') : "";

    return {
      id: item.id,
      title: item.title,
      description: item.description,
      imageUrl: safeImageUrl, 
      videoUrl: safeVideoUrl,
      frequency: item.frequency,
      avgLength: item.avg_length || 0,
      likes: item.likes_count || 0, 
      isMine: item.is_mine,     
      isLiked: item.is_liked,   
    };
  });
};

export const createGenreDraft = async (data: { title: string, image?: File, video?: File }): Promise<any> => {
  const formData = new FormData();
  formData.append('title', data.title);
  if (data.image) formData.append('image', data.image);
  if (data.video) formData.append('video', data.video);

  const response = await apiClient.post('/genres', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const publishGenre = async (id: number, data: { description: string, frequency: number, avgLength: number }): Promise<any> => {
  const formData = new FormData();
  formData.append('description', data.description);
  formData.append('frequency', data.frequency.toString());
  formData.append('avg_length', data.avgLength.toString());

  const response = await apiClient.put(`/genres/${id}/publish`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const deleteGenreApi = async (id: number): Promise<void> => {
  await apiClient.delete(`/genres/${id}`);
};

// ИСПРАВЛЕНО: Добавлен параметр isLiked для переключения
export const likeGenreApi = async (id: number, isLiked: boolean): Promise<void> => {
  await apiClient.post(`/genres/${id}/like`, { value: isLiked ? 0 : 1 });
};

export default apiClient;