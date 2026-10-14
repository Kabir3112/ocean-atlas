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
  return (
    <div className="app">
      <TopBar />
      <GlobeView />
      <LayerControls />
      <InfoSidebar />
      <PathDetailPanel />
      <ShipPanel />
      <WeatherPanel />
      <DataLoadingBanner />
      <InstallPrompt />
    </div>
  );
}
