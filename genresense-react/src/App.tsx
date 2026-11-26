// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { FeedPage } from "./pages/FeedPage";
import { CatalogPage } from "./pages/CatalogPage";
import { LoginPage } from "./pages/LoginPage"; 
import { AddPage } from "./pages/AddPage"; // <-- Раскомментировали
import { TabBar } from "./components/TabBar";
import { ROUTES } from "./Routes";
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-wrapper">
        <div className="app-content">
          <Routes>
            <Route path={ROUTES.FEED} element={<FeedPage />} />
            <Route path={ROUTES.CATALOG} element={<CatalogPage />} />
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.ADD} element={<AddPage />} /> {/* <-- Добавили */}
            <Route path="*" element={<Navigate to={ROUTES.FEED} />} />
          </Routes>
        </div>
        <TabBar />
      </div>
    </BrowserRouter>
  );
}

export default App;