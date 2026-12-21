import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/index.css';
import App from './App';
import * as serviceWorkerRegistration from './serviceWorkerRegistration';
import NativeAPI from './mobile/native-api';

// Initialize native API if in Capacitor
if (window.Capacitor) {
  NativeAPI.initialize();
  console.log('📱 MovyQ running as native app');
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register service worker for web (skips in Capacitor)
serviceWorkerRegistration.register();