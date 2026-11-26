// src/modules/mock.ts

// Получаем базовый путь из переменных окружения Vite.
// Локально это будет '/', а на GitHub Pages — '/genresense-pwa/'
const BASE_URL = import.meta.env.BASE_URL;

export interface Genre {
  id: number;
  title: string;
  description: string;
  imageUrl: string; 
  videoUrl?: string; 
  frequency: number;
  avgLength: number; // <-- Оставлено по ТЗ (вместо confidence)
  likes: number;
  isMine?: boolean;
  isLiked?: boolean;
}

export const mockGenres: Genre[] = [
  {
    id: 1,
    title: "Хроника",
    description: "Документальное повествование о реальных событиях в хронологическом порядке. Обычно включает даты, имена и факты.",
    imageUrl: `${BASE_URL}hronica.jpg`, 
    videoUrl: `${BASE_URL}default.mp4`, // Явное указание дефолтного видео для корректного рендера
    frequency: 0.72,
    avgLength: 1500,
    likes: 124,
    isMine: false,
    isLiked: false
  },
  {
    id: 2,
    title: "Житие",
    description: "Жизнеописание святого, описание подвигов, чудес и духовного пути.",
    imageUrl: `${BASE_URL}zitie.jpg`,
    videoUrl: `${BASE_URL}default.mp4`,
    frequency: 0.65,
    avgLength: 3200,
    likes: 56,
    isMine: true, // Для теста кнопки удаления
    isLiked: true
  },
  {
    id: 3,
    title: "Договор",
    description: "Юридический документ, фиксирующий соглашение между сторонами с перечнем условий и обязательств.",
    imageUrl: `${BASE_URL}dogovor.jpg`,
    videoUrl: `${BASE_URL}default.mp4`,
    frequency: 0.81,
    avgLength: 800,
    likes: 31,
    isMine: false,
    isLiked: false
  },
  {
    id: 4,
    title: "Поэма",
    description: "Лирическое или эпическое стихотворное произведение с ритмом, рифмой и образным языком.",
    imageUrl: `${BASE_URL}poem.jpg`,
    videoUrl: `${BASE_URL}default.mp4`,
    frequency: 0.58,
    avgLength: 5000,
    likes: 42,
    isMine: false,
    isLiked: false
  }
];

// Эмуляция запроса для Ленты
export const getGenresFeed = async (): Promise<Genre[]> => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(mockGenres), 300); 
  });
};

// Эмуляция запроса для Каталога (Плитки)
export const getGenresCatalog = async (): Promise<Genre[]> => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(mockGenres), 300);
  });
};