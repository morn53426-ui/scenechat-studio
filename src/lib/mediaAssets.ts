import belleville from '../assets/media/belleville.svg?raw';
import metro from '../assets/media/metro.svg?raw';
import quai from '../assets/media/quai.svg?raw';
import studio from '../assets/media/studio.svg?raw';

/**
 * Static scene artwork is embedded as data URLs so an exported HTML page stays
 * readable offline, without relying on the studio origin or the public folder.
 */
const embedded: Record<string, string> = {
  '/media/belleville.svg': `data:image/svg+xml;charset=utf-8,${encodeURIComponent(belleville)}`,
  '/media/metro.svg': `data:image/svg+xml;charset=utf-8,${encodeURIComponent(metro)}`,
  '/media/quai.svg': `data:image/svg+xml;charset=utf-8,${encodeURIComponent(quai)}`,
  '/media/studio.svg': `data:image/svg+xml;charset=utf-8,${encodeURIComponent(studio)}`,
};

export const resolveMediaSrc = (src: string | undefined) => (src ? (embedded[src] ?? src) : src);
