import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AppProvider, useApp } from "./app/AppContext";
import { AppShell } from "./components/AppShell";
import { RoleLanding } from "./features/landing/RoleLanding";
import { HomePage } from "./routes/HomePage";
import { PlayPage } from "./routes/PlayPage";
import { ProgressPage } from "./routes/ProgressPage";
import { CaregiverPage } from "./routes/CaregiverPage";
import { SettingsPage } from "./routes/SettingsPage";
import { AboutPage } from "./routes/AboutPage";

function AppRoutes() {
  const { account, loadingAuth } = useApp();

  if (loadingAuth) {
    return (
      <AppShell>
        <div className="py-16 text-center text-[#FDE68A] font-pixel text-lg">
          Loading MindMitra...
        </div>
      </AppShell>
    );
  }

  if (!account) {
    return (
      <AppShell>
        <RoleLanding />
      </AppShell>
    );
  }

  if (account.role === "caregiver") {
    return (
      <AppShell>
        <Routes>
          <Route path="/caregiver" element={<CaregiverPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/caregiver" replace />} />
        </Routes>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/play" element={<PlayPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}

export default App;
