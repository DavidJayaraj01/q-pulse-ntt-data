import React, { useEffect, useState } from 'react';
import { api } from './lib/api';
import { NavPage, QuantumRuntimeStatus } from './types/api';
import { Layout } from './components/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { SensorMonitoringPage } from './pages/SensorMonitoringPage';
import { PredictiveMaintenancePage } from './pages/PredictiveMaintenancePage';
import { BenchmarkingPage } from './pages/BenchmarkingPage';
import { QuantumExperimentPage } from './pages/QuantumExperimentPage';
import { QurfPage } from './pages/QurfPage';
import { ResearchInsightsPage } from './pages/ResearchInsightsPage';
import { ExperimentHistoryPage } from './pages/ExperimentHistoryPage';

export function App() {
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [quantumRuntime, setQuantumRuntime] = useState<QuantumRuntimeStatus | null>(null);

  useEffect(() => {
    api
      .health()
      .then((res) => {
        setApiOnline(res.status === 'ok');
        setQuantumRuntime(res.quantum_runtime);
      })
      .catch(() => {
        setApiOnline(false);
      });
  }, []);

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage onNavigate={setActivePage} />;
      case 'sensors':
        return <SensorMonitoringPage />;
      case 'predict':
        return <PredictiveMaintenancePage />;
      case 'benchmark':
        return <BenchmarkingPage />;
      case 'quantum':
        return <QuantumExperimentPage />;
      case 'qurf':
        return <QurfPage />;
      case 'research':
        return <ResearchInsightsPage />;
      case 'history':
        return <ExperimentHistoryPage />;
      default:
        return <OverviewPage onNavigate={setActivePage} />;
    }
  };

  return (
    <Layout
      activePage={activePage}
      onSelectPage={setActivePage}
      apiOnline={apiOnline}
      quantumRuntime={quantumRuntime}
    >
      {renderPage()}
    </Layout>
  );
}

export default App;
