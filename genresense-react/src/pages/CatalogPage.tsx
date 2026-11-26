// src/pages/CatalogPage.tsx
import { FC, useEffect } from "react";
import { Button, Form, Spinner, Alert } from "react-bootstrap";
import { GenreCard } from "../components/GenreCard";
import { useDispatch, useSelector } from "react-redux";
import { type AppDispatch, type RootState } from "../store";
import { loadGenres } from "../store/genresSlice";
import { setFilter } from "../store/filterSlice";
import "./CatalogPage.css";

export const CatalogPage: FC = () => {
    const dispatch = useDispatch<AppDispatch>();

    // Достаем данные из Redux
    const { items, loading, isFallback, error } = useSelector((state: RootState) => state.genres);
    const { minFreq, maxFreq } = useSelector((state: RootState) => state.filter);

    // При монтировании загружаем данные (с учетом текущих фильтров)
    useEffect(() => {
        dispatch(loadGenres({ min: minFreq, max: maxFreq }));
        // Зависимость только от dispatch, чтобы не было бесконечного цикла
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dispatch]);

    const handleFilter = () => {
        // По нажатию на лупу отправляем новый запрос с обновленными фильтрами
        dispatch(loadGenres({ min: minFreq, max: maxFreq }));
    };

    if (loading && items.length === 0) return <div className="loader-text">Загрузка...</div>;

    return (
        <div className="catalog-container">
            <h2 className="page-title">Жанры</h2>

            {/* Предупреждение, если бэкенд недоступен и данные из mock */}
            {isFallback && (
                <Alert variant="warning" className="mb-3 py-2" style={{ fontSize: '14px' }}>
                    Бэкенд недоступен. Показаны демонстрационные данные (гостевой режим).
                </Alert>
            )}

            {error && <Alert variant="danger">{error}</Alert>}

            {/* Панель фильтрации */}
            <Form className="filter-panel" onSubmit={(e) => e.preventDefault()}>
                <div className="slider-group">
                    <label>От: {minFreq.toFixed(2)}</label>
                    <Form.Range
                        min="0" max="1" step="0.01" value={minFreq}
                        onChange={(e) => dispatch(setFilter({ min: Number(e.target.value), max: maxFreq }))}
                    />
                </div>
                <div className="slider-group">
                    <label>До: {maxFreq.toFixed(2)}</label>
                    <Form.Range
                        min="0" max="1" step="0.01" value={maxFreq}
                        onChange={(e) => dispatch(setFilter({ min: minFreq, max: Number(e.target.value) }))}
                    />
                </div>
                {/* Кнопка-лупа с индикатором загрузки */}
                <Button
                    variant="primary"
                    onClick={handleFilter}
                    className="search-btn"
                    disabled={loading}
                >
                    {loading ? <Spinner animation="border" size="sm" /> : "🔍"}
                </Button>
            </Form>

            <div className="catalog-grid">
                {items.length > 0 ? (
                    items.map((genre) => (
                        <GenreCard key={genre.id} genre={genre} />
                    ))
                ) : (
                    !loading && <div className="no-results">Не найдено</div>
                )}
            </div>
        </div>
    );
};