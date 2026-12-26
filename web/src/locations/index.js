// Every destination in the game. Add a new file next to these, then list it here.
import { egypt } from './egypt.js';
import { india } from './india.js';
import { one } from '../countries/one.js';
import { two } from '../countries/two.js';
import { three } from '../countries/three.js';
import { four } from '../countries/four.js';
import { near } from '../countries/near.js';
import { north } from '../countries/north.js';
import { central } from '../countries/central.js';
import { south } from '../countries/south.js';
import { asia } from '../countries/asia.js';
import { africa, oceania } from '../countries/africa.js';
import { farther } from '../countries/farther.js';
import { silk } from '../countries/silk.js';
import { gulf } from '../countries/gulf.js';
export const locations = [egypt, india, ...one, ...two, ...three, ...four, ...near, ...north, ...central, ...south, ...asia, ...farther, ...silk, ...gulf, ...africa, ...oceania];
