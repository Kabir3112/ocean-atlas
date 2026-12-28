import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';

const LAYER_NAMES = {
  cables:     '🔌 Cables',
  pipelines:  '🛢️ Pipelines',
  ships:      '🚢 Ships',
  marineLife: '🐬 Marine life',
  weather:    '🌊 Weather',
};

export default function DataLoadingBanner() {
  const { layersLoading, layerErrors, activeLayers } = useStore();
  const [dismissed, setDismissed] = useState(false);

  const named = (flags) =>
    Object.keys(LAYER_NAMES).filter((key) => flags[key] && activeLayers[key]).map((key) => LAYER_NAMES[key]).join(', ');
  const pending = named(layersLoading);
  const failed = named(layerErrors);

  // Bringing the banner back when its message changes is a reaction to a changed
  // value, not a side effect, so it happens during render. The effect below is
  // left with only the thing that genuinely is one: a timer.
  const state = pending ? 'loading' : failed ? `failed ${failed}` : 'done';
  const [shownState, setShownState] = useState(state);
  if (shownState !== state) {
    setShownState(state);
    // Switching a failed layer off is not news that everything loaded.
    setDismissed(state === 'done' && shownState !== 'loading');
  }

  // Auto-dismiss once everything settles; a failure stays up a little longer
  useEffect(() => {
    if (state === 'loading') return undefined;
    const t = setTimeout(() => setDismissed(true), state === 'done' ? 3000 : 8000);
    return () => clearTimeout(t);
  }, [state]);

  if (dismissed) return null;

  return (
    <div className={`data-loading-banner ${state === 'done' ? 'done' : ''} ${state.startsWith('failed') ? 'failed' : ''}`} role="status">
      {pending ? (
        <>
          <span className="data-loading-spinner" />
          Loading {pending}…
          {layersLoading.pipelines && activeLayers.pipelines && <span className="data-loading-hint">can take 20–30s</span>}
        </>
      ) : failed ? (
        <>⚠️ {failed} did not load. Press the layer to retry</>
      ) : (
        <>✅ Layers loaded — zoom in to explore</>
      )}
    </div>
  );
}
