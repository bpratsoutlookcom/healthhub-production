import { createBrowserRouter } from "react-router";
import { LandingPage } from "./components/pages/LandingPage";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { DashboardHome } from "./components/pages/DashboardHome";
import { ProfileSetup } from "./components/pages/ProfileSetup";
import { AnalyticsPage } from "./components/pages/AnalyticsPage";
import { PublicProfile } from "./components/pages/PublicProfile";
import { LoginPage } from "./components/pages/LoginPage";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LandingPage,
  },
  {
    path: "/login",
    Component: LoginPage,
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: DashboardHome },
      { path: "perfil", Component: ProfileSetup },
      { path: "analiticas", Component: AnalyticsPage },
    ],
  },
  {
    path: "/public-profile/:id",
    Component: PublicProfile,
  },
]);
