// The India map, from Delhi down to the Kerala backwaters. See egypt.js for what each part means.
import { t } from '../i18n.js';
import { smooth } from '../util.js';

const GANGES = (y) => 338 + 12 * Math.sin(y * 0.006) + 600 * smooth(1230, 1600, y);
const COAST = (y) => -900 + 562 * smooth(1420, 1760, y) + 10 * Math.sin(y * 0.02);
const POOL = [85, 1012];
const HILLS = [372, 2235];

export const india = {
  id: 'india',
  name: 'India',
  cover: 'taj',
  continent: 'Asia',
  tagline: 'Palaces, tea hills and the Taj Mahal',
  music: 'india',
  seed: 1947,
  bounds: [-560, -340, 560, 2940],

  sky: { top: '#2a86de', mid: '#79c6f3', horizon: '#ffeed2', fog: '#f8e3c0' },
  sun: { color: '#fff0cf', from: [-0.62, 0.72, 0.5] },
  ground: {
    low: '#a7b552', high: '#d3c873', steep: '#c78a55', green: '#6fb544', dry: '#ecb375',
    verge: '#dfa467', road: '#f9d6a2', water: '#38a9bd',
  },

  shore(x, y) {
    const river = Math.abs(x - GANGES(y)) - 38;
    const west = x - COAST(y);
    const south = 2752 + 10 * Math.sin(x * 0.02) - y;
    const pool = Math.hypot(x - POOL[0], y - POOL[1]) - 36;
    return Math.min(river, west, south, pool);
  },
  relief(x, y) {
    const tea = smooth(1.2, 0.35, Math.hypot((x - HILLS[0]) / 125, (y - HILLS[1]) / 190));
    return tea * 31 + smooth(440, 540, x) * smooth(1500, 1700, y) * 22;
  },
  green(x, y) {
    const taj = smooth(150, 110, Math.hypot(x + 72, y - 1475));
    const tea = smooth(1.35, 0.9, Math.hypot((x - HILLS[0]) / 125, (y - HILLS[1]) / 190));
    const pool = smooth(75, 45, Math.hypot(x - POOL[0], y - POOL[1]));
    return Math.max(taj, tea, pool, smooth(70, 12, Math.abs(x - GANGES(y)) - 38), 0.85 * smooth(2280, 2520, y));
  },
  /** 0..1, how much the ground turns to desert: Rajasthan, and the rocks of Hampi. */
  dry(x, y) {
    const rajasthan = smooth(40, -90, x) * smooth(520, 640, y) * smooth(1230, 1120, y);
    return Math.max(rajasthan, 0.75 * smooth(150, 80, Math.hypot(x - 190, y - 1930)));
  },

  // Ups and downs of the road: [y, height]. Sights are first seen from a hilltop, and forks lie low.
  climbs: [[90, 0], [225, 10], [340, 1], [480, 1], [600, 17], [710, 1], [860, 1], [935, 9], [1020, 1], [1135, 17], [1230, 5], [1300, 5], [1410, 1], [1590, 15], [1700, 1], [1800, 15], [1910, 1], [2020, 12], [2140, 1], [2230, 2], [2350, 17], [2465, 2], [2540, 10], [2640, 1]],

  segments: [
    { id: 'delhi', name: 'Delhi', points: [[0, 0], [0, 120], [0, 250], [-14, 360], [0, 470]], next: ['rajasthan', 'ganges'] },
    { id: 'rajasthan', name: 'Rajasthan', points: [[0, 470], [-110, 610], [-230, 740], [-262, 900], [-150, 1080], [0, 1230]], next: ['agra'] },
    { id: 'ganges', name: 'Ganges Road', points: [[0, 470], [120, 600], [222, 740], [240, 910], [140, 1095], [0, 1230]], next: ['agra'] },
    { id: 'agra', name: 'Agra', points: [[0, 1230], [0, 1330], [42, 1450], [46, 1570], [0, 1700]], next: ['mumbai', 'hampi'] },
    { id: 'mumbai', name: 'Mumbai Road', points: [[0, 1700], [-120, 1840], [-228, 1990], [-236, 2150], [-130, 2320], [0, 2470]], next: ['kerala'] },
    { id: 'hampi', name: 'Hampi', points: [[0, 1700], [95, 1810], [150, 1950]], next: ['madurai', 'munnar'] },
    { id: 'madurai', name: 'Temple Road', points: [[150, 1950], [78, 2060], [50, 2190], [20, 2330], [0, 2470]], next: ['kerala'] },
    { id: 'munnar', name: 'Tea Hills', points: [[150, 1950], [235, 2070], [262, 2200], [172, 2350], [0, 2470]], next: ['kerala'] },
    { id: 'kerala', name: 'Kerala', points: [[0, 2470], [0, 2570], [0, 2690]], next: [] },
  ],
  finishAt: 178,

  landmarks: [
    { type: 'toran', onRoad: true, at: [0, 62], face: [0, 0], clear: 24, options: { get text() { return india.name.toUpperCase(); } } },
    { type: 'indiaGate', onRoad: true, at: [0, 205], face: [0, 0], clear: 42 },
    { type: 'qutub', at: [62, 392], face: [0, 250], pad: 26, clear: 36 },
    { type: 'bazaar', at: [-66, 330], face: [-10, 310], pad: 34, clear: 42 },
    { type: 'hawaMahal', at: [-342, 842], face: [-250, 750], pad: 42, clear: 50 },
    { type: 'amberFort', at: [-88, 1000], face: [-185, 1000], pad: 46, rise: 12, clear: 54 },
    { type: 'bazaar', at: [-168, 800], face: [-240, 815], pad: 32, clear: 40, options: { colors: ['#f29a84', '#f7b08e', '#ee8b7c', '#f9c49a'] } },
    { type: 'ghats', at: [402, 838], face: [240, 800], pad: 62 },
    { type: 'goldenTemple', at: POOL, face: [150, 1020], clear: 50, afloat: true },
    { type: 'bazaar', at: [104, 1262], face: [20, 1220], pad: 34, clear: 42, options: { count: 5 } },
    { type: 'tajMahal', at: [-92, 1545], face: [-20, 1300], pad: 138, rise: 4, clear: 66 },
    { type: 'gatewayOfIndia', at: [-302, 2092], face: [-232, 1965], pad: 24, clear: 40 },
    { type: 'bazaar', at: [-150, 2075], face: [-230, 2080], pad: 36, clear: 44, options: { colors: ['#f7e3b8', '#e9a07a', '#f7f0de', '#d9c39a'] } },
    { type: 'stoneChariot', at: [203, 1934], face: [118, 1838], pad: 26, clear: 44 },
    { type: 'meenakshi', at: [120, 2205], face: [60, 2105], pad: 38, clear: 50 },
    { type: 'teaHouse', at: [306, 2238], face: [262, 2130], pad: 20, clear: 24 },
    { type: 'bazaar', at: [-84, 2600], face: [-10, 2560], pad: 38, clear: 44 },
    { type: 'toran', onRoad: true, at: [0, 2648], face: [0, 2470], clear: 24, options: { get text() { return t('finishGate'); }, checkered: true } },
    { type: 'houseboats', at: [8, 2762], face: [0, 2500], afloat: true, clear: 30 },
  ],
  views: [
    [34, 312, 40], [-285, 740, 40], [-296, 790, 34], [-180, 985, 58], [-215, 925, 26], [275, 750, 44], [285, 840, 40], [150, 960, 44], [175, 1000, 36], [160, 1040, 26],
    [-40, 1395, 62], [-20, 1330, 30], [-265, 2020, 48], [165, 1850, 34], [166, 1888, 26], [282, 2196, 24], [92, 2125, 30], [285, 2150, 28], [0, 2720, 60],
  ],
  flats: [[-34, 1362, 42], [-10, 1310, 30]],
  scenery: {
    // Coconut palms by the coast and in the south, banyans and slim ashoka trees further north.
    trees: (x, y) => (y > 2120 || x < COAST(y) + 90 ? ['palmA', 'palmB'] : y > 540 && y < 1180 && x < -60 ? ['palmA', 'banyan'] : ['banyan', 'ashoka']),
    post: 'lamp', fence: 'rail', shrub: 'marigold',
    roadside: [['rickshaw', 0.035, 5.5, 8, 1.2], ['cow', 0.03, 6, 11, 1.15]],
  },
  tea: [[372, 2235, 128], [330, 2110, 60]],
  caravans: [
    { animal: 'elephant', from: [-190, 640], to: [-330, 770], count: 3, scale: 1.35, gap: 16 },
    { from: [-300, 930], to: [-230, 1130], count: 4 },
    { animal: 'elephant', from: [96, 1330], to: [100, 1480], count: 2, scale: 1.35, gap: 18 },
  ],
  balloons: [
    [-250, 1010, 74, '#ff8a2b', '#fff1d0'], [-330, 1090, 96, '#c23a80', '#ffd54a'], [-120, 1150, 104, '#1f9aa0', '#fff1d0'], [180, 1580, 96, '#f2385a', '#ffd54a'],
  ],
  kites: [
    [26, 330, 44, '#f2385a', '#ffd02e'], [-38, 300, 52, '#1f9aa0', '#ffffff'], [60, 1330, 50, '#ff8a2b', '#7b57c2'], [-20, 1290, 58, '#3fae72', '#ffd02e'],
    [-270, 2180, 46, '#f2385a', '#ffffff'], [-205, 2230, 54, '#ff8a2b', '#1f9aa0'], [36, 2640, 48, '#c23a80', '#ffd02e'], [-46, 2690, 56, '#2f8fc4', '#ffffff'],
  ],

  sights: [
    { id: 'indiagate', name: 'India Gate', on: 'delhi', span: [16, 150], look: [0, 205], fact: 'This 42-metre arch in Delhi remembers Indian soldiers who died in the First World War and after.' },
    { id: 'qutub', name: 'Qutub Minar', on: 'delhi', span: [222, 335], look: [62, 392], fact: 'Begun over 800 years ago, this brick tower stands about 73 metres tall.' },
    { id: 'hawa', name: 'Hawa Mahal', on: 'rajasthan', span: [650, 790], look: [-342, 842], fact: 'The Palace of Winds has 953 little windows that let cool breezes blow through.' },
    { id: 'amber', name: 'Amber Fort', on: 'rajasthan', span: [905, 1045], look: [-88, 1000], fact: 'Inside is a hall of tiny mirrors, said to sparkle by the light of a single candle.' },
    { id: 'varanasi', name: 'Varanasi', on: 'ganges', span: [650, 810], look: [392, 838], fact: 'More than 80 flights of steps, called ghats, lead down to the river Ganges here.' },
    { id: 'golden', name: 'Golden Temple', on: 'ganges', span: [885, 1015], look: POOL, turn: 0.95, fact: 'The holiest place of the Sikhs. Its kitchen serves free meals to everyone, every day.' },
    { id: 'taj', name: 'Taj Mahal', on: 'agra', span: [1236, 1405], look: [-92, 1545], fact: 'Emperor Shah Jahan built it in memory of his wife, Mumtaz Mahal.' },
    { id: 'gateway', name: 'Gateway of India', on: 'mumbai', span: [1900, 2035], look: [-302, 2092], fact: 'Finished in 1924, this arch greeted people who came to Mumbai by ship.' },
    { id: 'chariot', name: 'Stone Chariot of Hampi', on: 'hampi', span: [1775, 1900], look: [203, 1934], fact: 'It looks ready to roll, but it is really a small temple carved from stone.' },
    { id: 'meenakshi', name: 'Meenakshi Temple', on: 'madurai', span: [2040, 2160], look: [120, 2205], fact: 'Thousands of painted figures cover the towers of this temple in Madurai.' },
    { id: 'tea', name: 'Tea Hills of Munnar', on: 'munnar', span: [2050, 2190], look: [330, 2240], fact: 'Tea grows here about 1,600 metres up, where the air is cool and misty.' },
    { id: 'kerala', name: 'Kerala Backwaters', on: 'kerala', span: [2530, 2650], look: [8, 2790], fact: 'Houseboats like these once carried rice along the canals and lakes.' },
  ],
};
