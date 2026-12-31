import React from 'react';
import { AppProvider, useApp } from './app/AppContext';
import { AppShell } from './components/AppShell';
import { OnboardingModal } from './components/OnboardingModal';
import { DashboardPage } from './pages/DashboardPage';
import { CurriculumPage } from './pages/CurriculumPage';
import { DiagnosticPage } from './pages/DiagnosticPage';
import { SkillMapPage } from './pages/SkillMapPage';
import { PracticePage } from './pages/PracticePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ProfilePage } from './pages/ProfilePage';

const ActivePageRouter: React.FC = () => {
  const { route } = useApp();

  switch (route.page) {
    case 'dashboard':
      return <DashboardPage />;
    case 'curriculum':
      return <CurriculumPage />;
    case 'diagnostic':
      return <DiagnosticPage />;
    case 'skill-map':
      return <SkillMapPage />;
    case 'practice':
      return <PracticePage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'profile':
      return <ProfilePage />;
  }
};

export function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActivePageRouter />
      </AppShell>
      <OnboardingModal />
    </AppProvider>
  );
}

export default App;
