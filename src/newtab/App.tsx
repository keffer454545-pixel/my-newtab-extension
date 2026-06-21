import React, { useState, useEffect } from 'react';
import { DashboardProvider, useDashboard } from '../context/DashboardContext';
import Canvas from './Canvas';

const STORAGE_KEY = 'customNewtabEnabled';

const AppInner: React.FC = () => {
  const [enabled, setEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEY, (result: any) => {
      setEnabled(result[STORAGE_KEY] ?? true);
    });
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes[STORAGE_KEY]) {
        setEnabled(changes[STORAGE_KEY].newValue as boolean);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  if (enabled === null) return null;

  if (!enabled) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#f0f0f0' }}>
        <h2>Кастомная вкладка отключена</h2>
      </div>
    );
  }

  return (
    <DashboardProvider>
      <Canvas />
    </DashboardProvider>
  );
};

const App: React.FC = () => <AppInner />;

export default App;