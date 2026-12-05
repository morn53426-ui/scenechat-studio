import { describe, expect, it } from 'vitest';
import { buildExportFileName, buildExportHtml, exportPng, type ExportInput } from './export';
import type { Character, Conversation, Message, Preferences } from '../types';

const characters: Character[] = [
  { id: 'moi', name: 'Camille', role: 'me', initials: 'CM', hue: 33, hue2: 8 },
  { id: 'noah', name: 'Noah', role: 'contact', initials: 'NO', hue: 168, hue2: 196 },
];

const conversation: Conversation = {
  id: 'scene_1',
  title: 'Le Dernier Métro — Épisode <script>',
  scene: 'Scène 07 · Quai de la ligne 2',
  project: 'Les heures creuses',
  participants: ['moi', 'noah'],
  updatedAt: Date.now(),
};

const prefs: Preferences = {
  theme: 'cinema',
  accent: 'or',
  wallpaper: 'studios',
  density: 'confort',
  font: 'editorial',
  bubbleScale: 1,
  radius: 18,
  showInspector: true,
  showTimestamps: true,
  autoReply: false,
};

const message = (overrides: Partial<Message>): Message => ({
  id: 'm',
  conversationId: 'scene_1',
  authorId: 'noah',
  kind: 'text',
  text: 'Réplique',
  reactions: [],
  at: new Date('2026-12-05T10:24:00').getTime(),
  status: 'read',
  ...overrides,
});

const input: ExportInput = {
  conversation,
  characters,
  prefs,
  messages: [
    message({ id: 't1', text: 'On garde le plan large.' }),
    message({ id: 't2', authorId: 'moi', text: 'Jusqu’au signal, pas avant.', status: 'delivered' }),
    message({
      id: 'i1',
      kind: 'image',
      caption: 'Rame vide',
      media: { src: '/media/metro.svg', alt: 'Rame vide', fileName: 'rame.jpg' },
    }),
    message({
      id: 'v1',
      kind: 'video',
      caption: 'Essai caméra',
      media: { src: '/media/quai.svg', alt: 'Quai', duration: '0:12', fileName: 'quai.mp4' },
    }),
    message({ id: 'vo1', kind: 'voice', media: { duration: '0:14', waveform: [10, 40, 80] } }),
    message({
      id: 'f1',
      kind: 'file',
      media: { fileName: 'storyboard.pdf', fileSize: '4,8 Mo' },
      text: 'Nouveau découpage.',
    }),
    message({
      id: 'l1',
      kind: 'link',
      link: { domain: 'scenechat.studio', title: 'Dossier de production', description: 'Repérages' },
    }),
    message({
      id: 'n1',
      kind: 'note',
      caption: 'Note de production',
      text: 'Garder le plan large.',
      authorId: 'moi',
    }),
  ],
};

describe('buildExportHtml', () => {
  const html = buildExportHtml(input);

  it('locks the fictional watermark in the fixed layer, footer and metadata', () => {
    expect(html).toContain('class="watermark"');
    expect(html).toContain('SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE');
    expect(html).toContain('SceneChat Studio');
    expect(html).toContain('background-image:url("data:image/svg+xml');
    expect(html).toContain('@media print{.watermark{position:fixed}');
    expect(html).toContain('position:fixed');
  });

  it('renders every message type with embedded offline media', () => {
    expect(html).toContain('class="bubble"');
    expect(html).toContain('<figure class="media"><img');
    expect(html).toContain('data:image/svg+xml;charset=utf-8,');
    expect(html).not.toContain('src="/media/');
    expect(html).toContain('class="voice"');
    expect(html).toContain('class="file"');
    expect(html).toContain('class="link"');
    expect(html).toContain('class="note"');
    expect(html).toContain('Rame vide');
    expect(html).toContain('Essai caméra');
    expect(html).toContain('storyboard.pdf');
    expect(html).toContain('Dossier de production');
    expect(html).toContain('Garder le plan large.');
  });

  it('escapes user content instead of injecting markup', () => {
    expect(html).toContain('Le Dernier Métro — Épisode &lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('keeps the conversation order and outgoing state', () => {
    expect(html.indexOf('On garde le plan large.')).toBeLessThan(html.indexOf('Jusqu’au signal, pas avant.'));
    expect(html).toMatch(/class="message out"[\s\S]*Jusqu’au signal/);
  });
});

describe('buildExportFileName', () => {
  it('slugifies the title and marks the file as fictional', () => {
    const name = buildExportFileName(conversation, 'png');
    expect(name).toBe('scenechat_le-dernier-metro-episode-script_simulation-fictive.png');
    expect(buildExportFileName({ ...conversation, title: '¡¡¡' }, 'html')).toBe(
      'scenechat_conversation_simulation-fictive.html',
    );
  });
});

describe('exportPng', () => {
  it('draws the mandatory watermark band and downloads a 2x PNG', async () => {
    const drawn: string[] = [];
    let canvasWidth = 0;
    let canvasHeight = 0;

    const gradient = { addColorStop: () => undefined };
    const context = {
      canvas: null as unknown,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      globalAlpha: 1,
      createLinearGradient: () => gradient,
      measureText: (text: string) => ({ width: text.length * 10 }),
      fillRect: () => undefined,
      strokeRect: () => undefined,
      fillText: (text: string) => {
        drawn.push(text);
      },
      save: () => undefined,
      restore: () => undefined,
      translate: () => undefined,
      rotate: () => undefined,
      scale: () => undefined,
      beginPath: () => undefined,
      closePath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      arcTo: () => undefined,
      arc: () => undefined,
      fill: () => undefined,
      stroke: () => undefined,
      clip: () => undefined,
      drawImage: () => undefined,
    };

    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    const originalToBlob = HTMLCanvasElement.prototype.toBlob;
    const originalClick = HTMLAnchorElement.prototype.click;
    let downloadedName = '';

    HTMLCanvasElement.prototype.getContext = (() => context) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.toBlob = function toBlob(callback) {
      canvasWidth = this.width;
      canvasHeight = this.height;
      callback(new Blob(['png'], { type: 'image/png' }));
    };
    HTMLAnchorElement.prototype.click = function click() {
      downloadedName = this.download;
    };

    try {
      await exportPng({ ...input, messages: input.messages.filter((item) => item.kind === 'text') });
    } finally {
      HTMLCanvasElement.prototype.getContext = originalGetContext;
      HTMLCanvasElement.prototype.toBlob = originalToBlob;
      HTMLAnchorElement.prototype.click = originalClick;
    }

    expect(canvasWidth).toBe(2160);
    expect(canvasHeight).toBeGreaterThan(600);
    expect(drawn).toContain('SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE · SceneChat Studio');
    expect(drawn.filter((text) => text === 'SIMULATION FICTIVE').length).toBeGreaterThan(3);
    expect(downloadedName).toMatch(/_simulation-fictive\.png$/);
  });
});
