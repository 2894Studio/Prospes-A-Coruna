import { createRoot } from 'react-dom/client';
import '@shared/ui.css';
import { createPlayback, bindUI, showFallback } from '@shared/playback.js';
import App from './App.jsx';

const pb = createPlayback();
bindUI(pb);

const hasWebGL = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
})();

if (hasWebGL) createRoot(document.getElementById('root')).render(<App pb={pb} />);
else showFallback();
