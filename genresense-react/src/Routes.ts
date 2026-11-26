// src/Routes.ts
export const ROUTES = {
  FEED: "/",
  ADD: "/add",
  CATALOG: "/catalog",
  LOGIN: "/login"
};

export type RouteKeyType = keyof typeof ROUTES;

export const ROUTE_LABELS: { [key in RouteKeyType]: string } = {
  FEED: "Лента",
  ADD: "Добавление",
  CATALOG: "Плитка",
  LOGIN: "Вход"
};
