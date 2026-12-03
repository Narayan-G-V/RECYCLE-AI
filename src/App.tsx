import React from 'react';
import { Loader2 } from 'lucide-react';
import { Layout } from './components/Layout.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { ImpactPage } from './pages/ImpactPage.tsx';
import { OverviewPage } from './pages/OverviewPage.tsx';
import { PhoneConnectPage } from './pages/PhoneConnectPage.tsx';
import { ReusePage } from './pages/ReusePage.tsx';
import { ScannerPage } from './pages/ScannerPage.tsx';
import { SegregationPage } from './pages/SegregationPage.tsx';

const PageRouter: React.FC = () => {
  const { activePage, isLoadingApp } = useApp();

  if (isLoadingApp) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-forest-700" />
        <p className="text-sm font-medium">Loading RE:CYCLE AI workspace...</p>
      </div>
    );
  }

  switch (activePage) {
    case 'overview':
      return <OverviewPage />;
    case 'scanner':
      return <ScannerPage />;
    case 'segregation':
      return <SegregationPage />;
    case 'reuse':
      return <ReusePage />;
    case 'history':
      return <HistoryPage />;
    case 'impact':
      return <ImpactPage />;
    case 'admin':
      return <AdminPage />;
    default:
      return <OverviewPage />;
  }
};

export function App() {
  if (typeof window !== 'undefined' && window.location.pathname === '/connect') {
    return <PhoneConnectPage />;
  }

  return (
    <AppProvider>
      <Layout>
        <PageRouter />
      </Layout>
    </AppProvider>
  );
}

export default App;
