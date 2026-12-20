// The five elements of Albryn (plus Grace and Blight runes) and their glass palettes.
import { EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE, BLIGHT } from '../core/board.js';

export const ELEMENTS = [
  {
    id: EMBER, key: 'ember', name: 'Ember', tincture: 'Gules', virtue: 'Courage', vice: 'Wrath',
    saint: 'Saint Kharn the Smith', seat: 'Kharnhold, under the Cinder Marches',
    glass: { deep: '#7a0b10', base: '#c0181f', light: '#ff5a2a', glow: '#ffb347', pale: '#ffd9a0' },
    motto: 'What is struck true is struck once.',
  },
  {
    id: TIDE, key: 'tide', name: 'Tide', tincture: 'Azure', virtue: 'Mercy', vice: 'Grief',
    saint: 'Saint Mere of the Ninth Wave', seat: 'The Drowned Abbey, on the Saltglass Coast',
    glass: { deep: '#0a2470', base: '#1a4fc4', light: '#4fa8ff', glow: '#9ee7ff', pale: '#d4f3ff' },
    motto: 'All that is carried is carried home.',
  },
  {
    id: THORN, key: 'thorn', name: 'Thorn', tincture: 'Vert', virtue: 'Patience', vice: 'Wildness',
    saint: 'Saint Hollin the Green Hermit', seat: 'The Briar Cathedral, in the Greenmarch',
    glass: { deep: '#0b4019', base: '#1f8a3b', light: '#68cf48', glow: '#c9ff7a', pale: '#e6ffc4' },
    motto: 'The root remembers what the bough forgets.',
  },
  {
    id: RADIANCE, key: 'radiance', name: 'Radiance', tincture: 'Or', virtue: 'Truth', vice: 'Zeal',
    saint: 'Saint Aurel the Lamp-King', seat: 'The Sunspire of Aurel',
    glass: { deep: '#7a5208', base: '#d9a21c', light: '#ffe070', glow: '#fff4c2', pale: '#fffbe6' },
    motto: 'Let nothing be hidden that is just.',
  },
  {
    id: GLOAM, key: 'gloam', name: 'Gloam', tincture: 'Purpure', virtue: 'Rest', vice: 'Despair',
    saint: 'Saint Orrin of the Barrows', seat: 'The Ashen Barrow, in the Fens',
    glass: { deep: '#24093f', base: '#5d2aa3', light: '#a46cf0', glow: '#dfb8ff', pale: '#f1e2ff' },
    motto: 'Sleep, and be remembered.',
  },
];

export const GRACE_INFO = {
  id: GRACE, key: 'grace', name: 'Grace',
  glass: { deep: '#5e0d31', base: '#c92f70', light: '#ff8db8', glow: '#ffd0e4', pale: '#ffe9f2' },
};
export const BLIGHT_INFO = {
  id: BLIGHT, key: 'blight', name: 'Blight',
  glass: { deep: '#1c1f14', base: '#4a523a', light: '#7f8a5c', glow: '#b9c487', pale: '#d9dfc0' },
};

export const RUNE_INFO = [...ELEMENTS, GRACE_INFO, BLIGHT_INFO];

// Ember > Thorn > Tide > Ember ; Radiance <> Gloam
export function elementMult(att, def) {
  if (att === EMBER && def === THORN) return 2;
  if (att === THORN && def === TIDE) return 2;
  if (att === TIDE && def === EMBER) return 2;
  if (att === THORN && def === EMBER) return 0.5;
  if (att === TIDE && def === THORN) return 0.5;
  if (att === EMBER && def === TIDE) return 0.5;
  if (att === RADIANCE && def === GLOAM) return 2;
  if (att === GLOAM && def === RADIANCE) return 2;
  return 1;
}

export function strongAgainst(def) {
  return [0, 1, 2, 3, 4].filter((a) => elementMult(a, def) > 1);
}
