// src/pages/LoginPage.tsx
import { FC, useState, useEffect } from "react";
import { Form, Button, Alert, Spinner } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { type AppDispatch, type RootState } from "../store";
import { loginThunk } from "../store/authSlice";

export const LoginPage: FC = () => {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();

    const { loading, error, isAuthenticated } = useSelector((state: RootState) => state.auth);

    // ПРАВИЛЬНЫЙ РЕДИРЕКТ: используем useEffect вместо вызова navigate при рендере
    useEffect(() => {
        if (isAuthenticated) {
            navigate("/catalog");
        }
    }, [isAuthenticated, navigate]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Убрали .then, так как редирект теперь делает useEffect выше
        dispatch(loginThunk({ username, password }));
    };

    const pageStyle: React.CSSProperties = {
        backgroundColor: '#f8f8f8',
        flex: 1, 
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '40px 20px', 
        width: '100vw', 
        maxWidth: '390px', 
        margin: '0 auto', 
        boxSizing: 'border-box', 
    };

    const formContainerStyle: React.CSSProperties = {
        width: '100%',
        maxWidth: '350px',
        backgroundColor: '#fff',
        padding: '30px 20px',
        borderRadius: '12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    };

    const titleStyle: React.CSSProperties = {
        color: '#1A3B6B',
        textAlign: 'center',
        marginBottom: '30px',
        fontSize: '28px',
        fontWeight: 'bold'
    };

    const labelStyle: React.CSSProperties = {
        color: '#1A3B6B',
        fontWeight: 500
    };

    const buttonStyle: React.CSSProperties = {
        backgroundColor: '#1A3B6B',
        borderColor: '#1A3B6B',
        fontWeight: 600,
        padding: '10px',
        fontSize: '18px'
    };

    return (
        <div style={pageStyle}>
            <div style={formContainerStyle}>
                <h2 style={titleStyle}>Вход</h2>
                
                {error && <Alert variant="danger">{error}</Alert>}
                
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-4">
                        <Form.Label style={labelStyle}>Имя пользователя</Form.Label>
                        <Form.Control 
                            type="text" 
                            value={username} 
                            onChange={(e) => setUsername(e.target.value)} 
                            required 
                            placeholder="Введите логин"
                        />
                    </Form.Group>
                    <Form.Group className="mb-4">
                        <Form.Label style={labelStyle}>Пароль</Form.Label>
                        <Form.Control 
                            type="password" 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                            placeholder="Введите пароль"
                        />
                    </Form.Group>
                    <Button variant="primary" type="submit" disabled={loading} style={buttonStyle} className="w-100">
                        {loading ? <Spinner animation="border" size="sm" /> : "Войти"}
                    </Button>
                </Form>
            </div>
        </div>
    );
};