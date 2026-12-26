// The Egypt map. Positions are [x, y] in metres: y runs along the ride, x to the right.
import { t } from '../i18n.js';
import { smooth } from '../util.js';

const NILE = (y) => -362 + 22 * Math.sin(y * 0.0042);

export const egypt = {
  id: 'egypt',
  name: 'Egypt',
  cover: 'sphinx', // the sight whose photo stands for this place on the start screen
  continent: 'Africa',
  tagline: 'Pyramids, the Nile and lost temples',
  music: 'egypt',
  seed: 2026,
  bounds: [-560, -340, 560, 2860],

  sky: { top: '#1f8fe8', mid: '#63c4f7', horizon: '#dff1f4', fog: '#f3dfb8' },
  sun: { color: '#fff0cf', from: [-0.62, 0.72, 0.5] },
  ground: {
    low: '#d9a35c', high: '#eec684', steep: '#dd9a5c', green: '#94b84a',
    verge: '#e6b96c', road: '#fbe6a4', water: '#2fa9c4',
  },

  /** Distance to the nearest shore: positive on land, negative in water. */
  shore(x, y) {
    const nile = Math.abs(x - NILE(y)) - 56;
    const sea = 2672 + 10 * Math.sin(x * 0.02) - y;
    const spring = Math.hypot(x - 126, y - 2085) - 24;
    return Math.min(nile, sea, spring);
  },
  /** Extra height for cliffs. */
  relief(x, y) {
    const kings = smooth(1.25, 0.7, Math.hypot((x + 190) / 150, (y - 2010) / 250));
    const rims = smooth(400, 520, x) * smooth(2650, 2450, y);
    return kings * 44 + rims * 34;
  },
  /** 0..1, how lush the land is. */
  green(x, y) {
    const nile = smooth(75, 12, Math.abs(x - NILE(y)) - 56) * smooth(9, 1, egypt.relief(x, y));
    const siwa = smooth(75, 28, Math.hypot(x - 126, y - 2085));
    return Math.max(nile, siwa, 0.35 * smooth(60, 15, 2672 - y));
  },

  // Ups and downs of the road: [y, height]. Sights are first seen from a hilltop, and forks lie low.
  climbs: [[95, 0], [165, 7], [245, 0], [340, 13], [455, 1], [580, 17], [690, 1], [770, 9], [860, 0], [1000, 2], [1120, 17], [1235, 1], [1300, 10], [1420, 0], [1530, 15], [1640, 1], [1735, 15], [1850, 1], [1950, 11], [2070, 1], [2160, 6], [2230, 1], [2320, 15], [2410, 2], [2475, 10], [2570, 1]],

  // Roads. `next` lists the roads that follow, left to right. Two entries make a fork.
  segments: [
    { id: 'giza', name: 'Giza', points: [[0, 0], [0, 120], [-22, 250], [8, 360], [0, 460]], next: ['nile', 'desert'] },
    { id: 'nile', name: 'Nile Road', points: [[0, 460], [-120, 610], [-238, 760], [-256, 920], [-140, 1090], [0, 1240]], next: ['luxor'] },
    { id: 'desert', name: 'Desert Road', points: [[0, 460], [105, 600], [235, 740], [262, 900], [150, 1080], [0, 1240]], next: ['luxor'] },
    { id: 'luxor', name: 'Luxor', points: [[0, 1240], [0, 1380], [0, 1520], [0, 1640]], next: ['kings', 'colossi'] },
    { id: 'kings', name: 'Valley of the Kings', points: [[0, 1640], [-120, 1790], [-205, 1930], [-180, 2090], [-95, 2250], [0, 2400]], next: ['coast'] },
    { id: 'colossi', name: 'Colossi Road', points: [[0, 1640], [95, 1750], [150, 1890]], next: ['siwa', 'nubia'] },
    { id: 'siwa', name: 'Siwa Oasis', points: [[150, 1890], [75, 2000], [52, 2120], [20, 2260], [0, 2400]], next: ['coast'] },
    { id: 'nubia', name: 'Abu Simbel', points: [[150, 1890], [238, 2010], [268, 2130], [175, 2280], [0, 2400]], next: ['coast'] },
    { id: 'coast', name: 'Alexandria', points: [[0, 2400], [0, 2500], [0, 2610]], next: [] },
  ],
  finishAt: 178, // metres along the last road

  // `face` is the point the front looks at. `pad` levels the ground, `clear` keeps scenery away.
  landmarks: [
    { type: 'gate', at: [0, 62], onRoad: true, face: [0, 0], clear: 24, options: { get text() { return egypt.name.toUpperCase(); } } },
    { type: 'pyramid', at: [152, 392], face: [152, 0], pad: 106, options: { size: 80, height: 102 } },
    { type: 'pyramid', at: [-176, 452], face: [-176, 0], pad: 82, options: { size: 60, height: 80, cap: 52 } },
    { type: 'pyramid', at: [322, 520], face: [322, 0], pad: 50, options: { size: 36, height: 46 } },
    { type: 'sphinx', at: [46, 224], face: [-30, 110], pad: 30, clear: 40, options: { scale: 2.3 } },
    { type: 'gate', at: [6, 372], onRoad: true, face: [0, 0], clear: 24 },
    { type: 'harbour', afloat: true, at: [-296, 800], face: [-240, 780], clear: 26 },
    { type: 'village', at: [-178, 852], face: [-250, 846], pad: 40, clear: 46 },
    { type: 'philae', at: [-350, 985], face: [-262, 900], pad: 28, island: true },
    { type: 'stepPyramid', at: [352, 856], face: [262, 780], pad: 66 },
    { type: 'bentPyramid', at: [10, 1030], face: [150, 1010], pad: 62 },
    { type: 'village', at: [92, 1240], face: [20, 1200], pad: 34, clear: 40, options: { count: 5 } },
    { type: 'sphinxAvenue', at: [0, 1345], onRoad: true, face: [0, 1240], clear: 58 },
    { type: 'obelisk', at: [-20, 1422], face: [0, 1300], clear: 8 },
    { type: 'obelisk', at: [20, 1422], face: [0, 1300], clear: 8 },
    { type: 'karnak', at: [0, 1452], onRoad: true, face: [0, 1300], clear: 48 },
    { type: 'tomb', at: [-236, 2030], face: [-203, 1950], pad: 17, clear: 36, onRoad: true },
    { type: 'colossi', at: [199, 1868], face: [110, 1770], pad: 26, clear: 34 },
    { type: 'siwa', at: [122, 2160], face: [66, 2060], pad: 28, clear: 34, scale: 1.1 },
    { type: 'abuSimbel', at: [322, 2234], face: [258, 2090], pad: 46, clear: 60 },
    { type: 'village', at: [-84, 2545], face: [-10, 2500], pad: 38, clear: 44 },
    { type: 'gate', at: [0, 2578], onRoad: true, face: [0, 2400], clear: 24, options: { get text() { return t('finishGate'); }, checkered: true } },
    { type: 'lighthouse', at: [44, 2712], face: [0, 2500], pad: 26, island: true },
  ],
  // Spots kept free of rocks and trees so the view stays open: [x, y, radius].
  views: [[38, 138, 46], [32, 176, 34], [70, 120, 45], [-290, 900, 40], [-215, 1965, 24], [170, 1810, 30], [92, 2040, 26], [284, 2160, 34]],
  caravans: [
    { from: [180, 640], to: [345, 760], count: 5 },
    { from: [300, 940], to: [215, 1130], count: 4 },
    { from: [-70, 1180], to: [-95, 1330], count: 3 },
  ],
  balloons: [
    [-120, 1500, 74, '#f2385a', '#fff1d0'], [130, 1580, 92, '#2aa7c9', '#ffd54a'], [70, 1780, 66, '#f58a2c', '#fff1d0'],
    [-60, 1900, 98, '#7b57c2', '#ffd54a'], [30, 1420, 120, '#3fae72', '#fff1d0'], [-90, 2620, 80, '#f2385a', '#ffd54a'],
  ],

  // Sights to discover. The camera turns towards `look` (at most `turn` radians) while the bus is on road `on` between y values `span`.
  sights: [
    { id: 'pyramid', name: 'Great Pyramid', on: 'giza', span: [16, 95], look: [152, 392], fact: 'Built for King Khufu around 4,500 years ago, it was the tallest building on Earth for some 3,800 years.' },
    { id: 'sphinx', name: 'Great Sphinx', on: 'giza', span: [112, 176], look: [46, 224], fact: 'Carved from one ridge of limestone, it is about 73 metres long.' },
    { id: 'nile', name: 'Feluccas on the Nile', on: 'nile', span: [680, 800], look: [-310, 810], fact: 'These sailboats ride the north wind upstream, then drift back with the current.' },
    { id: 'philae', name: 'Philae Temple', on: 'nile', span: [815, 925], look: [-350, 985], fact: 'This temple of Isis was moved, block by block, to a higher island to save it from rising water.' },
    { id: 'step', name: 'Step Pyramid', on: 'desert', span: [640, 800], look: [352, 856], fact: 'Made for King Djoser, it is the oldest pyramid in Egypt.' },
    { id: 'bent', name: 'Bent Pyramid', on: 'desert', span: [915, 1050], look: [10, 1030], fact: 'Its builders changed the slope halfway up, which gave it this odd shape.' },
    { id: 'karnak', name: 'Karnak Temple', on: 'luxor', span: [1300, 1430], look: [0, 1470], fact: 'An avenue of sphinxes almost 3 kilometres long joined it to Luxor Temple.' },
    { id: 'kings', name: 'Valley of the Kings', on: 'kings', span: [1850, 1985], look: [-236, 2030], fact: 'More than 60 tombs are hidden here. Tutankhamun’s was found in 1922.' },
    { id: 'colossi', name: 'Colossi of Memnon', on: 'colossi', span: [1740, 1850], look: [199, 1868], fact: 'In ancient times one of these statues was said to sing at sunrise.' },
    { id: 'siwa', name: 'Siwa Oasis', on: 'siwa', span: [1990, 2120], look: [124, 2130], fact: 'Springs keep this green island alive, far out in the Western Desert.' },
    { id: 'abu', name: 'Abu Simbel', on: 'nubia', span: [2030, 2140], look: [322, 2234], fact: 'Twice a year the rising sun shines all the way in and lights the statues at the back.' },
    { id: 'lighthouse', name: 'Lighthouse of Alexandria', on: 'coast', span: [2470, 2580], look: [44, 2712], fact: 'One of the Seven Wonders, it guided ships home for well over a thousand years.' },
  ],
};
