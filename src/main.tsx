import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './data/sync'; // hooki zapisu muszą być zarejestrowane przed pierwszym zapisem
import { App } from './ui/App';
import { APP_NAME } from './config';
import './styles.css';

document.title = APP_NAME;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
