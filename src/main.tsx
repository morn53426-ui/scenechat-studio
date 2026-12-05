import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/chat.css';
import './styles/composer.css';
import './styles/panels.css';
import './styles/responsive.css';
import { App } from './App';
import { SceneChatProvider } from './state/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SceneChatProvider>
      <App />
    </SceneChatProvider>
  </StrictMode>,
);
