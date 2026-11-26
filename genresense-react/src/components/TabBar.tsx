// src/components/TabBar.tsx
import { FC } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ROUTES, ROUTE_LABELS } from "../Routes";
import { type AppDispatch, type RootState } from "../store";
import { logoutThunk } from "../store/authSlice";
import { resetFilter } from "../store/filterSlice";
import "./TabBar.css";

export const TabBar: FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  const handleLogout = () => {
    dispatch(logoutThunk()).then(() => {
      dispatch(resetFilter()); // Сброс фильтров (требование ЛР6)
      navigate(ROUTES.CATALOG);
    });
  };

  return (
    <nav className="tab-bar">
      <NavLink to={ROUTES.FEED} className={({isActive}) => isActive ? "tab-item active" : "tab-item"}>
        <span className="tab-icon">🎬</span>
        {ROUTE_LABELS.FEED}
      </NavLink>
      
      {/* Добавление доступно только авторизованным */}
      {isAuthenticated ? (
        <NavLink to={ROUTES.ADD} className={({isActive}) => isActive ? "tab-item active" : "tab-item"}>
          <span className="tab-icon">➕</span>
          {ROUTE_LABELS.ADD}
        </NavLink>
      ) : (
        <button className="tab-item disabled" disabled>
          <span className="tab-icon">➕</span>
          {ROUTE_LABELS.ADD}
        </button>
      )}
      
      <NavLink to={ROUTES.CATALOG} className={({isActive}) => isActive ? "tab-item active" : "tab-item"}>
        <span className="tab-icon">📋</span>
        {ROUTE_LABELS.CATALOG}
      </NavLink>
      
      {/* Вход / Выход */}
      {isAuthenticated ? (
        <button className="tab-item" onClick={handleLogout}>
          <span className="tab-icon">🚪</span>
          Выход
        </button>
      ) : (
        <NavLink to={ROUTES.LOGIN} className={({isActive}) => isActive ? "tab-item active" : "tab-item"}>
          <span className="tab-icon">👤</span>
          {ROUTE_LABELS.LOGIN}
        </NavLink>
      )}
    </nav>
  );
};