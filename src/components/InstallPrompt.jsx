import { useState, useEffect } from 'react';
import { readFlag, writeFlag } from '../services/cache';

const DISMISSED_KEY = 'oa_install_dismissed';

export default function InstallPrompt() {
  const [prompt, setPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(() => readFlag(DISMISSED_KEY));

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setPrompt(e);
      if (!dismissed) setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [dismissed]);

  const install = async () => {
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
      setPrompt(null);
    }
  };

  const dismiss = () => {
    setVisible(false);
    setDismissed(true);
    writeFlag(DISMISSED_KEY);
  };

  if (!visible) return null;

  return (
    <div className="install-banner" role="region" aria-label="Install app">
      <span className="install-icon">🌊</span>
      <span className="install-text">Install OceanAtlas for offline access</span>
      <button className="install-btn" onClick={install}>Install</button>
      <button className="install-close" onClick={dismiss} aria-label="Dismiss">✕</button>
    </div>
  );
}
