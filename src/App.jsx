import { useEffect } from 'react';
import { useStore, selectPanelOpen } from './store/useStore';
import GlobeView from './components/GlobeView';
import InfoSidebar from './components/InfoSidebar';
import PathDetailPanel from './components/PathDetailPanel';
import ShipPanel from './components/ShipPanel';
import WeatherPanel from './components/WeatherPanel';
import LayerControls from './components/LayerControls';
import TopBar from './components/TopBar';
import InstallPrompt from './components/InstallPrompt';
import DataLoadingBanner from './components/DataLoadingBanner';
import './App.css';

export default function App() {
  const panelOpen = useStore(selectPanelOpen);
  const closePanels = useStore((s) => s.closePanels);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closePanels(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closePanels]);

  return (
    <div className={`app ${panelOpen ? 'panel-open' : ''}`}>
      <TopBar />
      <GlobeView />
      <InfoSidebar />
      <PathDetailPanel />
      <ShipPanel />
      <WeatherPanel />
      <DataLoadingBanner />
      <div className="bottom-dock">
        <InstallPrompt />
        <LayerControls />
      </div>
    </div>
  );
}
