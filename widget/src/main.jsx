import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

const MOUNT_ID = 'svt-chat-root';

function getMountNode() {
    // Use Vite's #root if it exists (dev), otherwise create our own (WordPress)
    let el = document.getElementById('root') || document.getElementById(MOUNT_ID);
    if (!el) {
        el = document.createElement('div');
        el.id = MOUNT_ID;
        document.body.appendChild(el);
    }
    return el;
}

ReactDOM.createRoot(getMountNode()).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
