import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

if (window.manubrium?.isElectron) document.documentElement.classList.add('electron');
if (window.manubrium?.platform === 'darwin') document.documentElement.classList.add('mac');
createRoot(document.getElementById('root')).render(<App />);
