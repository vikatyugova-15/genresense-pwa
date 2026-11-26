// src/pages/FeedPage.tsx
import { FC, useEffect, useState } from "react";
import { Spinner } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { type AppDispatch, type RootState } from "../store";
import { loadGenres, addLike } from "../store/genresSlice";
import "./FeedPage.css";

export const FeedPage: FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { items, loading } = useSelector((state: RootState) => state.genres);
    const { isAuthenticated } = useSelector((state: RootState) => state.auth);
    
    const [searchParams] = useSearchParams();
    const idParam = searchParams.get("id");
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (items.length === 0) {
            dispatch(loadGenres({ min: 0, max: 1 }));
        }
    }, [dispatch, items.length]);

    useEffect(() => {
        if (idParam && items.length > 0) {
            const index = items.findIndex(g => g.id === Number(idParam));
            if (index !== -1) setCurrentIndex(index);
        }
    }, [idParam, items]);

    if (loading) return <div className="loader"><Spinner animation="border" /></div>;
    if (!items.length) return <div className="empty">Нет данных</div>;

    const currentGenre = items[currentIndex];

    // ИЗМЕНЕНО: добавлен import.meta.env.BASE_URL для корректной работы на GitHub Pages
    const defaultVideo = `${import.meta.env.BASE_URL}default.mp4`;
    const videoSrc = currentGenre.videoUrl || defaultVideo;
    
    const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
        const target = e.currentTarget;
        if (!target.src.includes(defaultVideo)) {
            target.src = defaultVideo;
        }
    };

    const handleNext = () => {
        if (currentIndex < items.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else {
            setCurrentIndex(0);
        }
    };

    const handleLike = () => {
        if (!isAuthenticated) {
            alert("Войдите, чтобы ставить лайки!");
            return;
        }
        dispatch(addLike({ id: currentGenre.id, isLiked: !!currentGenre.isLiked }));
    };

    return (
        <div className="feed-container">
            <video 
                className="feed-video" 
                src={videoSrc} 
                onError={handleVideoError}
                autoPlay 
                loop 
                muted 
                playsInline 
            />
            
            <div className="feed-overlay">
                <div className="feed-content">
                    <div className="feed-left">
                        <h2 className="feed-title">{currentGenre.title}</h2>
                        <p className="feed-desc">{currentGenre.description}</p>
                        <div className="feed-pills">
                            <span className="pill">Частота: {(currentGenre.frequency * 100).toFixed(0)}%</span>
                            <span className="pill">Длина: {currentGenre.avgLength}</span>
                        </div>
                    </div>

                    <div className="feed-right">
                        <div className="like-wrapper" onClick={handleLike} style={{ cursor: 'pointer' }}>
                            <span className="heart-icon" style={{ color: currentGenre.isLiked ? 'red' : 'white' }}>
                                {currentGenre.isLiked ? '♥' : '♡'}
                            </span>
                            <span className="like-count">{currentGenre.likes}</span>
                        </div>
                        <button className="next-btn" onClick={handleNext}>▼</button>
                    </div>
                </div>
            </div>
        </div>
    );
};