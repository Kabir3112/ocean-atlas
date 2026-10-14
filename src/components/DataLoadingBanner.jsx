import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';

const LAYER_NAMES = {
  cables:    '🔌 Cables',
  pipelines: '🛢️ Pipelines',
  ships:     '🚢 Ships',
  weather:   '🌊 Weather',
};

export default function DataLoadingBanner() {
  const { layersLoading, activeLayers } = useStore();
  const [dismissed, setDismissed] = useState(false);

  // Auto-dismiss 3s after everything finishes
  const pending = Object.entries(LAYER_NAMES).filter(
    ([key]) => layersLoading?.[key] && activeLayers[key]
  );
  const allDone = pending.length === 0;

  useEffect(() => {
    if (allDone) {
      const t = setTimeout(() => setDismissed(true), 3000);
      return () => clearTimeout(t);
    }
    setDismissed(false);
  }, [allDone]);

  if (dismissed) return null;

  return (
    <div className={`data-loading-banner ${allDone ? 'done' : ''}`}>
      {allDone ? (
        <>✅ All layers loaded — zoom in to explore</>
      ) : (
        <>
          <span className="data-loading-spinner" />
          Loading {pending.map(([, name]) => name).join(', ')}…
          <span className="data-loading-hint">can take 20–30s</span>
        </>
      )}
    </div>
  );
}
