// Multiplicat: planets, ranks and the order tables are learned in.
// Change names, colors or order here; the rest of the game reads from this file.

// Each planet is one times table. `sky` is the background, `ground` the hills,
// `rock`/`rockDark` the asteroids, `accent` for highlights.
export const PLANETS = [
  { n: 0,  id: 'moon',     name: 'Home Moon',        sky: '#0E1030', sky2: '#181B4A', ground: '#3A3F6B', ground2: '#2A2E55', rock: '#8C8FA8', rockDark: '#5A5E7A', accent: '#FFD800', boss: 'Moon Blob' },
  { n: 1,  id: 'cat',      name: 'Cat Land',         sky: '#2A1440', sky2: '#3D1D5C', ground: '#FF9F43', ground2: '#D9772A', rock: '#B58CD9', rockDark: '#7E5AA6', accent: '#FF7BAC', boss: 'Mega Yarn Ball' },
  { n: 2,  id: 'ice',      name: 'Ice Planet',       sky: '#0A2340', sky2: '#11365E', ground: '#CFF4FF', ground2: '#8FD3EC', rock: '#9ED8F0', rockDark: '#5FA6C4', accent: '#7FE7FF', boss: 'Frost Giant' },
  { n: 10, id: 'car',      name: 'Car Planet',       sky: '#3A1426', sky2: '#6B2A2E', ground: '#3A3A48', ground2: '#26262F', rock: '#C76B3A', rockDark: '#8A4423', accent: '#FFD800', boss: 'Monster Truck' },
  { n: 5,  id: 'candy',    name: 'Candy Planet',     sky: '#3B0F3A', sky2: '#5E1A5C', ground: '#FF8FC8', ground2: '#E0609F', rock: '#FFC2E2', rockDark: '#D97FB0', accent: '#7FE7FF', boss: 'Gumdrop King' },
  { n: 11, id: 'robot',    name: 'Robot Planet',     sky: '#101820', sky2: '#1C2A36', ground: '#5C6B7A', ground2: '#3E4A56', rock: '#9AA0B5', rockDark: '#626879', accent: '#3DDC84', boss: 'Mainframe' },
  { n: 9,  id: 'ocean',    name: 'Ocean Planet',     sky: '#06223A', sky2: '#0B3558', ground: '#1E6FA8', ground2: '#155585', rock: '#5FB3C9', rockDark: '#357F93', accent: '#FFD800', boss: 'Giant Squid' },
  { n: 3,  id: 'western',  name: 'Western Planet',   sky: '#4A2412', sky2: '#7A3B18', ground: '#C98A3D', ground2: '#A0632D', rock: '#D9A066', rockDark: '#A06A3A', accent: '#3DDC84', boss: 'Robo Sheriff' },
  { n: 4,  id: 'lava',     name: 'Lava Planet',      sky: '#240808', sky2: '#3A0F12', ground: '#5A2A1A', ground2: '#3A1A10', rock: '#7A3A2A', rockDark: '#4A1E14', accent: '#FF5A1F', boss: 'Magma Monster' },
  { n: 6,  id: 'junk',     name: 'Junk Food Planet', sky: '#2B1030', sky2: '#4A1A3A', ground: '#F5B041', ground2: '#C98A24', rock: '#C9773A', rockDark: '#8B4513', accent: '#3DDC84', boss: 'Burger Bot' },
  { n: 7,  id: 'dino',     name: 'Dinosaur Planet',  sky: '#102414', sky2: '#1A3A20', ground: '#5A8F3A', ground2: '#3F6B28', rock: '#E8DDB5', rockDark: '#B3A67A', accent: '#FF9F43', boss: 'T-Rex' },
  { n: 8,  id: 'snake',    name: 'Snake Planet',     sky: '#071C14', sky2: '#0B2A1F', ground: '#2E8B57', ground2: '#1E6B43', rock: '#7E8C7A', rockDark: '#4E5A4B', accent: '#3DDC84', boss: 'Rat-Bot' },
  { n: 12, id: 'core',     name: 'Galaxy Core',      sky: '#120626', sky2: '#24104A', ground: '#6A35D0', ground2: '#4A2398', rock: '#B58CFF', rockDark: '#7A52C9', accent: '#FFD800', boss: 'Galaxy Guardian' },
];

// Four levels on every planet.
export const LEVELS = [
  { id: 'meet',  name: 'Meet it',  mode: 'blast', count: 10, about: 'Just this table' },
  { id: 'mix',   name: 'Mix it',   mode: 'blast', count: 10, about: 'Mixed with tables you know' },
  { id: 'speed', name: 'Speed it', mode: 'pad',   count: 10, about: 'Type the answers' },
  { id: 'boss',  name: 'Boss',     mode: 'boss',  count: 15, about: 'Beat the boss!' },
];

// Ranks. `pace` = average milliseconds per answer for the 3rd star.
// `accuracy` = share right needed for the 2nd star.
export const RANKS = [
  { id: 'cadet',     name: 'Cadet',          pace: 5000, accuracy: 0.8, star: '#CD7F32' },
  { id: 'pilot',     name: 'Pilot',          pace: 4000, accuracy: 0.9, star: '#C9CED8' },
  { id: 'commander', name: 'Commander',      pace: 3000, accuracy: 0.9, star: '#FFD800' },
  { id: 'king',      name: 'King of Cobras', pace: 2000, accuracy: 1.0, star: 'rainbow' },
];

export const PROMOTE_STREAK = 5;      // 3-star levels in a row to move up a rank
export const KING_GOLD_LEVELS = 12;   // levels with 3 gold stars needed for King of Cobras
export const BOOST_AFTER = 3;         // tries without 3 stars before a time boost
export const BOOST_MS = 1000;         // each boost adds this much time
export const BOOST_MAX = 3;           // at most this many boosts on one level
