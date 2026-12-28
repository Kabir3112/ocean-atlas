import { create } from 'zustand';

export const useStore = create((set) => ({
  // Water body sidebar
  selectedBody: null,
  sidebarOpen: false,

  // Cable / pipeline detail panel
  selectedPath: null,   // { name, cableId, source, substance, type:'cable'|'pipeline' }
  pathPanelOpen: false,

  // Ship detail panel
  selectedShip: null,
  shipPanelOpen: false,

  activeLayers: {
    cables: true,
    pipelines: true,
    ships: true,
    marineLife: false,
    weather: false,
  },

  // true while the layer is still fetching its first data
  layersLoading: {
    cables: true,
    pipelines: true,
    ships: true,
    marineLife: false,
    weather: false,
  },

  shipsData: [],
  cablesData: null,
  pipelinesData: null,
  weatherData: null,
  newsData: [],
  marineLifeData: null,
  loadingPanel: false,
  globeRef: null,

  // Weather panel
  selectedWeather: null,
  weatherPanelOpen: false,

  setSelectedBody: (body) => set({ selectedBody: body, sidebarOpen: !!body, loadingPanel: true, selectedPath: null, pathPanelOpen: false, selectedShip: null, shipPanelOpen: false, weatherPanelOpen: false }),
  closeSidebar:    () => set({ selectedBody: null, sidebarOpen: false }),
  setLoadingPanel: (v) => set({ loadingPanel: v }),

  setSelectedPath: (p) => set({ selectedPath: p, pathPanelOpen: !!p, selectedBody: null, sidebarOpen: false, selectedShip: null, shipPanelOpen: false, weatherPanelOpen: false }),
  closePathPanel:  () => set({ selectedPath: null, pathPanelOpen: false }),

  setSelectedShip: (s) => set({ selectedShip: s, shipPanelOpen: !!s, selectedBody: null, sidebarOpen: false, selectedPath: null, pathPanelOpen: false, weatherPanelOpen: false }),
  closeShipPanel:  () => set({ selectedShip: null, shipPanelOpen: false }),

  setSelectedWeather: (w) => set({ selectedWeather: w, weatherPanelOpen: true, selectedBody: null, sidebarOpen: false, selectedPath: null, pathPanelOpen: false, selectedShip: null, shipPanelOpen: false }),
  closeWeatherPanel:  () => set({ weatherPanelOpen: false }),

  toggleLayer: (key) =>
    set((s) => ({ activeLayers: { ...s.activeLayers, [key]: !s.activeLayers[key] } })),

  setLayerLoading: (key, val) =>
    set((s) => ({ layersLoading: { ...s.layersLoading, [key]: val } })),

  setShipsData:     (d) => set({ shipsData: d }),
  setCablesData:    (d) => set({ cablesData: d }),
  setPipelinesData: (d) => set({ pipelinesData: d }),
  setWeatherData:   (d) => set({ weatherData: d }),
  setNewsData:      (d) => set({ newsData: d }),
  setMarineLifeData:(d) => set({ marineLifeData: d }),
  setGlobeRef:      (r) => set({ globeRef: r }),
}));
