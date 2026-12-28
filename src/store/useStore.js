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

  // true when the layer's last fetch failed; toggling it tries again
  layerErrors: {},

  shipsData: [],
  cablesData: null,
  pipelinesData: null,
  weatherData: null,
  marineLifeData: null,
  globeRef: null,

  // Weather panel
  selectedWeather: null,
  weatherPanelOpen: false,

  setSelectedBody: (body) => set({ selectedBody: body, sidebarOpen: !!body, selectedPath: null, pathPanelOpen: false, selectedShip: null, shipPanelOpen: false, weatherPanelOpen: false }),
  closeSidebar:    () => set({ selectedBody: null, sidebarOpen: false }),

  setSelectedPath: (p) => set({ selectedPath: p, pathPanelOpen: !!p, selectedBody: null, sidebarOpen: false, selectedShip: null, shipPanelOpen: false, weatherPanelOpen: false }),
  closePathPanel:  () => set({ selectedPath: null, pathPanelOpen: false }),

  setSelectedShip: (s) => set({ selectedShip: s, shipPanelOpen: !!s, selectedBody: null, sidebarOpen: false, selectedPath: null, pathPanelOpen: false, weatherPanelOpen: false }),
  closeShipPanel:  () => set({ selectedShip: null, shipPanelOpen: false }),

  setSelectedWeather: (w) => set({ selectedWeather: w, weatherPanelOpen: true, selectedBody: null, sidebarOpen: false, selectedPath: null, pathPanelOpen: false, selectedShip: null, shipPanelOpen: false }),
  closeWeatherPanel:  () => set({ weatherPanelOpen: false }),

  closePanels: () => set({ selectedBody: null, sidebarOpen: false, selectedPath: null, pathPanelOpen: false, selectedShip: null, shipPanelOpen: false, selectedWeather: null, weatherPanelOpen: false }),

  toggleLayer: (key) =>
    set((s) => (
      // Pressing a layer that failed to load retries it rather than hiding it.
      s.activeLayers[key] && s.layerErrors[key]
        ? { layerErrors: { ...s.layerErrors, [key]: false } }
        : {
            activeLayers: { ...s.activeLayers, [key]: !s.activeLayers[key] },
            layerErrors: { ...s.layerErrors, [key]: false },
          }
    )),

  setLayerError: (key, val) =>
    set((s) => ({ layerErrors: { ...s.layerErrors, [key]: val } })),

  setLayerLoading: (key, val) =>
    set((s) => ({ layersLoading: { ...s.layersLoading, [key]: val } })),

  setShipsData:     (d) => set({ shipsData: d }),
  setCablesData:    (d) => set({ cablesData: d }),
  setPipelinesData: (d) => set({ pipelinesData: d }),
  setWeatherData:   (d) => set({ weatherData: d }),
  setMarineLifeData:(d) => set({ marineLifeData: d }),
  setGlobeRef:      (r) => set({ globeRef: r }),
}));

export const selectPanelOpen = (s) =>
  s.sidebarOpen || s.pathPanelOpen || s.shipPanelOpen || s.weatherPanelOpen;
