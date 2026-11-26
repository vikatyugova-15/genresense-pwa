// src/pages/AddPage.tsx
import { FC, useState, useEffect } from "react";
import { Form, Button, Alert, Spinner } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { type AppDispatch, type RootState } from "../store";
import { addGenre } from "../store/genresSlice";
import { createGenreDraft } from "../api/client";

export const AddPage: FC = () => {
    const [step, setStep] = useState(1); // 1 - название, 2 - остальное
    const [draftId, setDraftId] = useState<number | null>(null);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [frequency, setFrequency] = useState(0.5);
    const [avgLength, setAvgLength] = useState(1000);
    const [imageFile, setImageFile] = useState<File | undefined>(undefined);
    const [videoFile, setVideoFile] = useState<File | undefined>(undefined);
    
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    
    const { isAuthenticated } = useSelector((state: RootState) => state.auth);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate("/login");
        }
    }, [isAuthenticated, navigate]);

    const handleNextStep = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const draft = await createGenreDraft({ 
                title, 
                image: imageFile, 
                video: videoFile 
            });
            setDraftId(draft.id);
            setStep(2);
        } catch (err: any) {
            setError("Ошибка при создании черновика: " + (err.message || "Неизвестная ошибка"));
        } finally {
            setLoading(false);
        }
    };

    const handlePublish = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!draftId) return;
        
        setLoading(true);
        setError(null);

        try {
            await dispatch(addGenre({ 
                draftId,
                description, 
                frequency, 
                avgLength, 
            })).unwrap();
            navigate("/catalog"); 
        } catch (err: any) {
            setError("Ошибка при публикации: " + (err.message || "Неизвестная ошибка"));
        } finally {
            setLoading(false);
        }
    };

    const pageStyle: React.CSSProperties = {
        backgroundColor: '#f8f8f8',
        flex: 1,
        padding: '20px',
        width: '100vw',
        maxWidth: '390px',
        margin: '0 auto',
        boxSizing: 'border-box',
    };

    const titleStyle: React.CSSProperties = {
        color: '#1A3B6B',
        textAlign: 'center',
        marginBottom: '20px',
        fontSize: '24px',
        fontWeight: 'bold'
    };

    return (
        <div style={pageStyle}>
            <h2 style={titleStyle}>Добавление жанра</h2>
            
            {error && <Alert variant="danger">{error}</Alert>}

            <Form style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                
                {step === 1 && (
                    <div>
                        <Form.Group className="mb-3">
                            <Form.Label>Название жанра</Form.Label>
                            <Form.Control 
                                type="text" 
                                value={title} 
                                onChange={(e) => setTitle(e.target.value)} 
                                required 
                                placeholder="Например, Хроника"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Загрузить фото (опционально)</Form.Label>
                            <Form.Control 
                                type="file" 
                                accept="image/*" 
                                onChange={(e: any) => setImageFile(e.target.files[0])} 
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Загрузить видео (опционально)</Form.Label>
                            <Form.Control 
                                type="file" 
                                accept="video/*" 
                                onChange={(e: any) => setVideoFile(e.target.files[0])} 
                            />
                        </Form.Group>
                        
                        <Button 
                            variant="primary" 
                            onClick={handleNextStep} 
                            disabled={loading || !title.trim()} 
                            className="w-100" 
                            style={{ backgroundColor: '#1A3B6B', borderColor: '#1A3B6B' }}
                        >
                            {loading ? <Spinner animation="border" size="sm" /> : "Далее"}
                        </Button>
                    </div>
                )}

                {step === 2 && (
                    <div>
                        <Form.Group className="mb-3">
                            <Form.Label>Описание</Form.Label>
                            <Form.Control 
                                as="textarea" 
                                rows={2} 
                                value={description} 
                                onChange={(e) => setDescription(e.target.value)} 
                                required 
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Частота маркеров: {frequency.toFixed(2)}</Form.Label>
                            <Form.Range 
                                min="0" max="1" step="0.01" 
                                value={frequency} 
                                onChange={(e) => setFrequency(Number(e.target.value))} 
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Средняя длина текста (символов)</Form.Label>
                            <Form.Control 
                                type="number" 
                                value={avgLength} 
                                onChange={(e) => setAvgLength(Number(e.target.value))} 
                                required 
                                min="1"
                            />
                        </Form.Group>

                        <Button 
                            variant="success" 
                            onClick={handlePublish} 
                            disabled={loading} 
                            className="w-100" 
                            style={{ backgroundColor: '#1A3B6B', borderColor: '#1A3B6B' }}
                        >
                            {loading ? <Spinner animation="border" size="sm" /> : "Опубликовать"}
                        </Button>
                    </div>
                )}
            </Form>
        </div>
    );
};