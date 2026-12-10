// Page-specific 3D scenes for inner-page heroes. hero3d.js picks one by the page's data-art id.
// Scenes live in ./scenes/, one file per site section; shared helpers in ./scenes/kit.js.
export { BLUE, NAVY, SKY, WHITE, MID, gloss } from './scenes/kit.js';
import * as products from './scenes/products.js';
import * as solutions from './scenes/solutions.js';
import * as services from './scenes/services.js';
import * as resources from './scenes/resources.js';
import * as platform from './scenes/platform.js';
import * as company from './scenes/company.js';

const { globe, ...rest } = platform;
export const SCENES = {
  ...products, ...solutions, ...services, ...resources, ...rest, ...company,
  globe: () => globe(),
  'globe-india': () => globe('india'),
  'globe-united-states': () => globe('united-states'),
  'globe-canada': () => globe('canada'),
};
