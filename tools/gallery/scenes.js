import { sceneCanvas } from '../../src/render/scenes.js';
const ids = ['greenmarch', 'saltglass', 'cinder', 'aurel', 'fens', 'undercroft'];
const c = document.createElement('canvas'); c.width = 1200; c.height = 400; document.body.appendChild(c);
const x = c.getContext('2d');
ids.forEach((id, i) => x.drawImage(sceneCanvas(id, 195, 380), i * 200, 10));
window.__done = true;
