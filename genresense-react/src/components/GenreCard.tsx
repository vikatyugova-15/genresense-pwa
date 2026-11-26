// src/components/GenreCard.tsx
import { FC } from "react";
import { Card, Button } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { type AppDispatch, type RootState } from "../store";
import { removeGenre, addLike } from "../store/genresSlice"; 
import { type Genre } from "../modules/mock";
import "./GenreCard.css";

interface Props {
  genre: Genre;
}

export const GenreCard: FC<Props> = ({ genre }) => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  // ИЗМЕНЕНО: добавлен import.meta.env.BASE_URL для корректной работы на GitHub Pages
  const defaultImage = `${import.meta.env.BASE_URL}default.jpg`;
  const imageSrc = genre.imageUrl || defaultImage;
  
  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.currentTarget;
    // Проверка, чтобы не зациклить загрузку, если дефолтная картинка тоже не грузится
    if (!target.src.includes(defaultImage)) {
      target.src = defaultImage;
    }
  };

  const defaultVideo = `${import.meta.env.BASE_URL}default.mp4`;
  const videoSrc = genre.videoUrl || defaultVideo;
  
  const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const target = e.currentTarget;
    if (!target.src.includes(defaultVideo)) {
      target.src = defaultVideo;
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Вы уверены, что хотите удалить эту услугу?")) {
      dispatch(removeGenre(genre.id));
    }
  };

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isAuthenticated) {
      alert("Войдите, чтобы ставить лайки!");
      return;
    }
    dispatch(addLike({ id: genre.id, isLiked: !!genre.isLiked }));
  };

  const handleCardClick = () => {
    navigate(`/?id=${genre.id}`);
  };

  return (
    <Card className="genre-card" onClick={handleCardClick} style={{ cursor: 'pointer' }}>
      <div style={{ position: "relative", height: "120px", overflow: "hidden" }}>
        <Card.Img
          variant="top"
          src={imageSrc}
          className="genre-card-image"
          onError={handleImageError}
          style={{ height: "100%", objectFit: "cover" }}
        />
        <video
          src={videoSrc}
          onError={handleVideoError}
          muted
          loop
          playsInline
          style={{ display: "none" }}
        />
      </div>
      <Card.Body className="genre-card-body">
        <Card.Title className="genre-card-title">{genre.title}</Card.Title>
        <Card.Text className="genre-card-desc">
          {genre.description}
        </Card.Text>
        <div className="genre-card-footer" style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', gap: '10px', fontSize: '10px', color: '#1A3B6B', fontWeight: 500 }}>
            <span>Частота: {(genre.frequency * 100).toFixed(0)}%</span>
            <span>Длина: {genre.avgLength}</span>
          </div>
          
          <div onClick={handleLike} style={{ cursor: 'pointer', zIndex: 10, position: 'relative', alignSelf: 'flex-end', marginTop: '-15px' }}>
            <span 
              className="genre-likes" 
              style={{ 
                backgroundColor: '#ffffff', 
                padding: '2px 8px', 
                borderRadius: '20px',
                color: genre.isLiked ? 'red' : '#1A1A1A',
                fontWeight: 500
              }}
            >
              {genre.isLiked ? '♥' : '♡'} {genre.likes}
            </span>
          </div>
        </div>
        
        {isAuthenticated && genre.isMine && (
          <div style={{ marginTop: '10px', textAlign: 'center' }}>
            <Button variant="outline-danger" size="sm" onClick={handleDelete}>
              Удалить
            </Button>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};