// src/modules/mock.ts

export interface Genre {
    id: number;
    title: string;
    description: string;
    imageUrl: string; 
    videoUrl?: string; 
    frequency: number;
    avgLength: number; // <-- ИЗМЕНЕНО: было confidence
    likes: number;
    isMine?: boolean;
    isLiked?: boolean;
}

export const mockGenres: Genre[] = [
    {
        id: 1,
        title: "Хроника",
        description: "Документальное повествование о реальных событиях в хронологическом порядке. Обычно включает даты, имена и факты.",
        imageUrl: "/hronica.jpg", 
        videoUrl: "", 
        frequency: 0.72,
        avgLength: 1500, // <-- ИЗМЕНЕНО
        likes: 124
    },
    {
        id: 2,
        title: "Житие",
        description: "Жизнеописание святого, описание подвигов, чудес и духовного пути.",
        imageUrl: "/zitie.jpg",
        videoUrl: "", 
        frequency: 0.65,
        avgLength: 3200, // <-- ИЗМЕНЕНО
        likes: 56
    },
    {
        id: 3,
        title: "Договор",
        description: "Юридический документ, фиксирующий соглашение между сторонами с перечнем условий и обязательств.",
        imageUrl: "/dogovor.jpg",
        videoUrl: "", 
        frequency: 0.81,
        avgLength: 800, // <-- ИЗМЕНЕНО
        likes: 31
    },
    {
        id: 4,
        title: "Поэма",
        description: "Лирическое или эпическое стихотворное произведение с ритмом, рифмой и образным языком.",
        imageUrl: "/poem.jpg",
        videoUrl: "", 
        frequency: 0.58,
        avgLength: 5000, // <-- ИЗМЕНЕНО
        likes: 42
    }
];

export const getGenresFeed = async (): Promise<Genre[]> => {
    return new Promise((resolve) => {
        setTimeout(() => resolve(mockGenres), 300); 
    });
};

export const getGenresCatalog = async (): Promise<Genre[]> => {
    return new Promise((resolve) => {
        setTimeout(() => resolve(mockGenres), 300);
    });
};