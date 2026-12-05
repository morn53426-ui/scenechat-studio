import type { Character, Conversation, Message, Preferences } from '../types';
import { EXPORT_WATERMARK, SIMULATION_LABEL, SIMULATION_LONG } from '../types';
import { escapeHtml, formatFullDay, formatTime } from './format';
import { resolveMediaSrc } from './mediaAssets';

const safeUrl = (value: string | undefined) => {
  if (!value) return '';
  if (/^(https?:|data:image\/|\/)/i.test(value)) return escapeHtml(value);
  return '';
};

const characterName = (characters: Character[], id: string) =>
  characters.find((character) => character.id === id)?.name ?? 'Personnage';

const messageBody = (message: Message) => {
  if (message.kind === 'image' && message.media?.src) {
    return `<figure class="media"><img src="${safeUrl(resolveMediaSrc(message.media.src))}" alt="${escapeHtml(
      message.media.alt ?? '',
    )}"/>${message.caption ? `<figcaption>${escapeHtml(message.caption)}</figcaption>` : ''}</figure>`;
  }
  if (message.kind === 'video' && message.media?.src) {
    return `<figure class="media"><img src="${safeUrl(resolveMediaSrc(message.media.src))}" alt="${escapeHtml(
      message.media.alt ?? '',
    )}"/><span class="play">▶ ${escapeHtml(message.media.duration ?? '')}</span>${
      message.caption ? `<figcaption>${escapeHtml(message.caption)}</figcaption>` : ''
    }</figure>`;
  }
  if (message.kind === 'voice') {
    return `<div class="voice"><span class="wave">${'▍'.repeat(20)}</span><span>${
      message.media?.duration ?? '0:00'
    }</span></div>`;
  }
  if (message.kind === 'file') {
    return `<div class="file">📎 <strong>${escapeHtml(message.media?.fileName ?? 'Pièce jointe')}</strong> · ${escapeHtml(
      message.media?.fileSize ?? '',
    )}</div>${message.text ? `<p>${escapeHtml(message.text)}</p>` : ''}`;
  }
  if (message.kind === 'link' && message.link) {
    return `<a class="link" href="${safeUrl(`https://${message.link.domain}`)}"><small>${escapeHtml(
      message.link.domain,
    )}</small><strong>${escapeHtml(message.link.title)}</strong><span>${escapeHtml(
      message.link.description,
    )}</span></a>`;
  }
  if (message.kind === 'note') {
    return `<div class="note"><small>${escapeHtml(message.caption ?? 'Note de production')}</small><p>${escapeHtml(
      message.text ?? '',
    )}</p></div>`;
  }
  return message.text ? `<p>${escapeHtml(message.text)}</p>` : '';
};

const watermarkTile =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220"><text x="20" y="130" fill="#f4f1ea" fill-opacity="0.045" font-family="Arial,sans-serif" font-size="22" font-weight="700" letter-spacing="4" transform="rotate(-24 180 110)">SIMULATION FICTIVE</text></svg>`,
  );

export interface ExportInput {
  conversation: Conversation;
  messages: Message[];
  characters: Character[];
  prefs: Preferences;
}

export const buildExportHtml = ({ conversation, messages, characters, prefs }: ExportInput) => {
  const sorted = [...messages].sort((a, b) => a.at - b.at);
  const rows = sorted
    .map((message) => {
      const author = characters.find((character) => character.id === message.authorId);
      const outgoing = author?.role === 'me';
      return `<article class="message ${outgoing ? 'out' : 'in'}">
        <div class="bubble">
          ${!outgoing ? `<span class="author">${escapeHtml(characterName(characters, message.authorId))}</span>` : ''}
          ${messageBody(message)}
          <span class="meta">${formatTime(message.at)}${outgoing ? ' · Lu' : ''}</span>
        </div>
        <span class="who">${escapeHtml(author?.name ?? '')}</span>
      </article>`;
    })
    .join('');

  const title = escapeHtml(conversation.title);
  const scene = escapeHtml(conversation.scene);
  const participants = conversation.participants
    .map((id) => escapeHtml(characterName(characters, id)))
    .join(' · ');

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="robots" content="noindex"/>
<title>${title} — ${SIMULATION_LABEL} — SceneChat Studio</title>
<style>
  :root{
    --bg:#0a0d13;--stage:#0e131c;--line:rgba(255,255,255,.1);--text:#f4f1ea;--muted:#9ba6b8;
    --accent:#e9b872;--accent-ink:#17120a;--radius:${Math.round(prefs.radius)}px;
    --scale:${prefs.bubbleScale};
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    font-family:Inter,"Segoe UI",Arial,sans-serif;background:var(--bg);color:var(--text);
    background-image:url("${watermarkTile}");background-repeat:repeat;
    padding:32px 18px 120px;line-height:1.5;
  }
  .sheet{max-width:760px;margin:0 auto}
  header{display:flex;gap:16px;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--line);padding-bottom:20px;margin-bottom:20px}
  h1{font-family:"Space Grotesk",Inter,sans-serif;font-size:26px;margin:0 0 6px;letter-spacing:-.02em}
  .scene{color:var(--muted);font-size:13px;margin:0}
  .participants{color:var(--muted);font-size:12px;margin:8px 0 0}
  .badge{flex:none;font-size:10px;letter-spacing:.18em;font-weight:800;color:var(--accent);border:1px solid var(--accent);border-radius:999px;padding:8px 12px;background:rgba(0,0,0,.25)}
  .message{display:flex;flex-direction:column;margin:14px 0;align-items:flex-start}
  .message.out{align-items:flex-end}
  .bubble{position:relative;max-width:78%;padding:12px 14px;border-radius:var(--radius);background:var(--stage);border:1px solid var(--line);font-size:calc(14px * var(--scale))}
  .message.out .bubble{background:linear-gradient(150deg,#f2cd90,var(--accent));color:var(--accent-ink);border-color:transparent}
  .author{display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent);margin-bottom:4px;font-family:"Space Grotesk",Inter,sans-serif}
  .message.out .author{color:var(--accent-ink)}
  p{margin:0;white-space:pre-wrap}
  .meta{display:block;margin-top:6px;font-size:10px;opacity:.6;text-align:right}
  .who{font-size:10px;color:var(--muted);margin-top:4px}
  .media{margin:0 0 8px}
  .media img{width:100%;border-radius:calc(var(--radius) * .75);display:block;aspect-ratio:3/2;object-fit:cover}
  .media figcaption{font-size:.92em;margin-top:8px}
  .play{display:inline-block;margin-top:6px;font-size:11px;font-weight:700}
  .voice{display:flex;align-items:center;gap:10px;font-size:12px;padding:4px 0}
  .wave{letter-spacing:-3px;opacity:.75;color:currentColor}
  .file{font-size:13px}
  .link{display:block;text-decoration:none;color:inherit;border-left:3px solid rgba(0,0,0,.25);padding-left:10px;margin-top:4px}
  .message.out .link{border-color:rgba(0,0,0,.3)}
  .link small{display:block;font-size:10px;opacity:.7;text-transform:uppercase;letter-spacing:.1em}
  .link strong{display:block;font-size:14px;margin:2px 0}
  .link span{display:block;font-size:12px;opacity:.8}
  .note{background:rgba(0,0,0,.16);border-radius:calc(var(--radius) * .6);padding:10px;margin:2px 0}
  .note small{display:block;font-size:9px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;margin-bottom:4px}
  .footer{margin-top:36px;border-top:1px solid var(--line);padding-top:16px;color:var(--muted);font-size:11px;display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap}
  .watermark{
    position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9;
    background:rgba(10,13,19,.92);border:1px solid var(--accent);color:var(--accent);
    font-size:10px;font-weight:800;letter-spacing:.16em;padding:9px 16px;border-radius:999px;
    white-space:nowrap;backdrop-filter:blur(8px);
  }
  @media (max-width:520px){.bubble{max-width:92%}.watermark{font-size:8px;padding:7px 10px}}
  @media print{.watermark{position:fixed}body{background:#0a0d13 !important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>
</head>
<body>
<div class="sheet">
  <header>
    <div>
      <h1>${title}</h1>
      <p class="scene">${scene}</p>
      <p class="participants">${participants} · ${sorted.length} messages</p>
    </div>
    <span class="badge">${SIMULATION_LABEL}</span>
  </header>
  <main>${rows}</main>
  <footer class="footer">
    <span>${escapeHtml(EXPORT_WATERMARK)}</span>
    <span>Export du ${formatFullDay(Date.now())}</span>
  </footer>
</div>
<div class="watermark" role="note">${SIMULATION_LONG}</div>
<!-- Watermark SceneChat Studio: ${EXPORT_WATERMARK} -->
</body>
</html>`;
};

export const buildExportFileName = (conversation: Conversation, extension: string) => {
  const slug = conversation.title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  return `scenechat_${slug || 'conversation'}_${SIMULATION_LABEL.toLowerCase().replace(/[^a-z]+/g, '-')}.${extension}`;
};

export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
};

export const exportHtml = (input: ExportInput) => {
  const html = buildExportHtml(input);
  downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), buildExportFileName(input.conversation, 'html'));
};

const roundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
};

const wrapLines = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
};

export const exportPng = async (input: ExportInput) => {
  const { conversation, messages, characters, prefs } = input;
  const sorted = [...messages].sort((a, b) => a.at - b.at);
  const width = 1080;
  const margin = 64;
  const bubbleMax = 620;
  const bodySize = Math.round(21 * Math.min(1.12, Math.max(0.92, prefs.bubbleScale)));
  const lineHeight = Math.round(bodySize * 1.5);
  const scale = 2;

  const measure = document.createElement('canvas').getContext('2d');
  if (!measure) return;
  measure.font = `400 ${bodySize}px Inter, Arial, sans-serif`;

  const rowHeights = sorted.map((message) => {
    // Incoming bubbles carry an author line above the content: reserve it so
    // specialised cards (media, file, link…) never draw over the author name.
    const incoming =
      (characters.find((character) => character.id === message.authorId)?.role ?? 'contact') !== 'me';
    const extra = incoming ? 32 : 0;
    if (message.kind === 'image' || message.kind === 'video') {
      const caption = message.caption ? wrapLines(measure, message.caption, bubbleMax - 52).length * lineHeight : 0;
      return 26 + 340 + (caption ? caption + 18 : 0) + 34 + extra;
    }
    if (message.kind === 'voice') return 116 + extra;
    if (message.kind === 'file') return 152 + extra;
    if (message.kind === 'link') return 158 + extra;
    if (message.kind === 'note') {
      const lines = wrapLines(measure, message.text ?? '', bubbleMax - 56).length * lineHeight;
      return lines + 76 + extra;
    }
    // Reserve room at the right of the last line for the "· Lu" timestamp.
    const lines = wrapLines(measure, message.text ?? '', bubbleMax - 148);
    return Math.max(84 + extra, lines.length * lineHeight + 52);
  });

  const height =
    210 +
    rowHeights.reduce((total, row) => total + row + 18, 0) +
    140;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, '#0a0d13');
  background.addColorStop(0.55, '#0d131d');
  background.addColorStop(1, '#080a0f');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  // Watermark tile across the whole export, so no crop can remove it.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#f4f1ea';
  ctx.font = '700 24px "Space Grotesk", Arial, sans-serif';
  ctx.translate(0, 0);
  for (let y = 80; y < height; y += 190) {
    for (let x = -80; x < width + 160; x += 420) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.42);
      ctx.fillText(SIMULATION_LABEL, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();

  ctx.fillStyle = '#f4f1ea';
  ctx.font = '700 38px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(conversation.title, margin, 92);
  ctx.fillStyle = '#9ba6b8';
  ctx.font = '400 18px Inter, Arial, sans-serif';
  ctx.fillText(conversation.scene, margin, 128);
  ctx.fillText(
    `${conversation.participants
      .map((id) => characterName(characters, id))
      .join(' · ')} · ${sorted.length} messages`,
    margin,
    158,
  );

  ctx.strokeStyle = 'rgba(233,184,114,.9)';
  ctx.fillStyle = 'rgba(233,184,114,.14)';
  ctx.lineWidth = 1.5;
  roundedRect(ctx, width - margin - 228, 70, 228, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e9b872';
  ctx.font = '800 13px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(SIMULATION_LABEL, width - margin - 114, 98);
  ctx.textAlign = 'left';

  ctx.strokeStyle = 'rgba(255,255,255,.1)';
  ctx.beginPath();
  ctx.moveTo(margin, 186);
  ctx.lineTo(width - margin, 186);
  ctx.stroke();

  let cursorY = 214;

  for (const [index, message] of sorted.entries()) {
    const author = characters.find((character) => character.id === message.authorId);
    const outgoing = author?.role === 'me';
    const rowHeight = rowHeights[index];
    const bubbleWidth = Math.min(bubbleMax, width - margin * 2);
    const x = outgoing ? width - margin - bubbleWidth : margin;
    const bubbleHeight = rowHeight - 18;

    ctx.fillStyle = outgoing ? 'rgba(233,184,114,.94)' : 'rgba(255,255,255,.055)';
    ctx.strokeStyle = outgoing ? 'rgba(233,184,114,.0)' : 'rgba(255,255,255,.1)';
    roundedRect(ctx, x, cursorY, bubbleWidth, bubbleHeight, Math.min(prefs.radius, 24));
    ctx.fill();
    ctx.stroke();

    const ink = outgoing ? '#191307' : '#f4f1ea';
    const muted = outgoing ? 'rgba(25,19,7,.62)' : 'rgba(244,241,234,.55)';
    const padding = 26;
    let textY = cursorY + 38;
    // Vertical offset reserved for the author line on incoming bubbles.
    const head = outgoing ? 0 : 32;

    if (!outgoing) {
      ctx.fillStyle = '#e9b872';
      ctx.font = '700 13px "Space Grotesk", Arial, sans-serif';
      ctx.fillText((author?.name ?? 'Personnage').toUpperCase(), x + padding, textY - 10);
      textY += 14;
    }

    ctx.fillStyle = ink;
    ctx.font = `400 ${bodySize}px Inter, Arial, sans-serif`;

    if (message.kind === 'image' || message.kind === 'video') {
      const imageHeight = 320;
      const mediaY = cursorY + 20 + head;
      ctx.fillStyle = outgoing ? 'rgba(25,19,7,.16)' : 'rgba(255,255,255,.06)';
      roundedRect(ctx, x + padding, mediaY, bubbleWidth - padding * 2, imageHeight, 14);
      ctx.fill();
      if (message.media?.src) {
        try {
          const image = new Image();
          image.crossOrigin = 'anonymous';
          image.src = message.media.src;
          await new Promise<void>((resolve) => {
            image.onload = () => resolve();
            image.onerror = () => resolve();
            window.setTimeout(resolve, 1200);
          });
          if (image.complete && image.naturalWidth > 0) {
            ctx.save();
            roundedRect(ctx, x + padding, mediaY, bubbleWidth - padding * 2, imageHeight, 14);
            ctx.clip();
            ctx.drawImage(image, x + padding, mediaY, bubbleWidth - padding * 2, imageHeight);
            ctx.restore();
          }
        } catch {
          // Keep the neutral media placeholder when the image cannot be read.
        }
      }
      if (message.kind === 'video') {
        ctx.fillStyle = 'rgba(10,13,19,.76)';
        ctx.beginPath();
        ctx.arc(x + bubbleWidth / 2, mediaY + imageHeight / 2, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f4f1ea';
        ctx.font = '700 16px Inter, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▶', x + bubbleWidth / 2, mediaY + imageHeight / 2 + 6);
        ctx.textAlign = 'left';
      }
      textY = mediaY + imageHeight + 34;
      if (message.caption) {
        ctx.fillStyle = ink;
        ctx.font = `400 ${bodySize}px Inter, Arial, sans-serif`;
        for (const line of wrapLines(ctx, message.caption, bubbleWidth - padding * 2)) {
          ctx.fillText(line, x + padding, textY);
          textY += lineHeight;
        }
      }
    } else if (message.kind === 'voice') {
      ctx.fillStyle = outgoing ? 'rgba(25,19,7,.72)' : '#e9b872';
      const bars = message.media?.waveform ?? [];
      bars.forEach((bar, barIndex) => {
        const barHeight = Math.max(8, (bar / 100) * 44);
        ctx.fillRect(x + padding + barIndex * 12, cursorY + head + 48 - barHeight / 2, 4, barHeight);
      });
      ctx.fillStyle = ink;
      ctx.font = '600 16px Inter, Arial, sans-serif';
      ctx.fillText(`▶  ${message.media?.duration ?? '0:00'}`, x + padding, cursorY + head + 88);
    } else if (message.kind === 'file') {
      ctx.fillStyle = ink;
      ctx.font = '700 18px Inter, Arial, sans-serif';
      ctx.fillText(`📎  ${message.media?.fileName ?? 'Pièce jointe'}`, x + padding, cursorY + head + 42);
      ctx.fillStyle = muted;
      ctx.font = '400 14px Inter, Arial, sans-serif';
      ctx.fillText(message.media?.fileSize ?? '', x + padding, cursorY + head + 66);
      if (message.text) {
        ctx.fillStyle = ink;
        ctx.font = `400 ${bodySize - 2}px Inter, Arial, sans-serif`;
        let fileY = cursorY + head + 96;
        for (const line of wrapLines(ctx, message.text, bubbleWidth - padding * 2 - 90)) {
          ctx.fillText(line, x + padding, fileY);
          fileY += lineHeight - 2;
        }
      }
    } else if (message.kind === 'link' && message.link) {
      ctx.fillStyle = muted;
      ctx.font = '700 12px Inter, Arial, sans-serif';
      ctx.fillText(message.link.domain.toUpperCase(), x + padding, cursorY + head + 34);
      ctx.fillStyle = ink;
      ctx.font = '700 19px Inter, Arial, sans-serif';
      ctx.fillText(message.link.title, x + padding, cursorY + head + 62);
      ctx.fillStyle = muted;
      ctx.font = '400 14px Inter, Arial, sans-serif';
      ctx.fillText(message.link.description, x + padding, cursorY + head + 88);
    } else if (message.kind === 'note') {
      ctx.fillStyle = muted;
      ctx.font = '800 12px Inter, Arial, sans-serif';
      ctx.fillText((message.caption ?? 'NOTE DE PRODUCTION').toUpperCase(), x + padding, cursorY + head + 34);
      ctx.fillStyle = ink;
      ctx.font = `400 ${bodySize - 2}px Inter, Arial, sans-serif`;
      let noteY = cursorY + head + 62;
      for (const line of wrapLines(ctx, message.text ?? '', bubbleWidth - padding * 2)) {
        ctx.fillText(line, x + padding, noteY);
        noteY += lineHeight - 2;
      }
    } else {
      let textLineY = textY;
      for (const line of wrapLines(ctx, message.text ?? '', bubbleWidth - padding * 2 - 96)) {
        ctx.fillText(line, x + padding, textLineY);
        textLineY += lineHeight;
      }
    }

    ctx.fillStyle = muted;
    ctx.font = '400 12px Inter, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${formatTime(message.at)}${outgoing ? ' · Lu' : ''}`, x + bubbleWidth - 18, cursorY + bubbleHeight - 14);
    ctx.textAlign = 'left';

    cursorY += rowHeight;
  }

  // Mandatory watermark band, part of the exported pixels.
  const bandY = height - 96;
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(0, bandY, width, 96);
  ctx.strokeStyle = 'rgba(233,184,114,.5)';
  ctx.beginPath();
  ctx.moveTo(0, bandY);
  ctx.lineTo(width, bandY);
  ctx.stroke();
  ctx.fillStyle = '#e9b872';
  ctx.font = '800 15px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(EXPORT_WATERMARK, width / 2, bandY + 42);
  ctx.fillStyle = 'rgba(244,241,234,.6)';
  ctx.font = '400 13px Inter, Arial, sans-serif';
  ctx.fillText(`Exporté depuis SceneChat Studio v3.1.0 · ${formatFullDay(Date.now())}`, width / 2, bandY + 68);
  ctx.textAlign = 'left';

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  downloadBlob(blob, buildExportFileName(conversation, 'png'));
};
