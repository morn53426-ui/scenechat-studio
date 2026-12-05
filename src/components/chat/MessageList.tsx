import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Download, Film, Sparkles, X } from 'lucide-react';
import type { Message } from '../../types';
import { SIMULATION_LONG } from '../../types';
import { useSceneChat } from '../../state/store';
import { dayKey, formatDay, formatFullDay } from '../../lib/format';
import { MessageBubble, TypingIndicator } from './MessageBubble';
import { SimBadge } from '../ui';

interface MessageListProps {
  onToast: (message: string) => void;
  onOpenExport: () => void;
}

export const MessageList = ({ onToast, onOpenExport }: MessageListProps) => {
  const { state, dispatch, activeConversation, activeMessages, typingFor } = useSceneChat();
  const [lightbox, setLightbox] = useState<Message | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);

  useEffect(() => {
    firstScroll.current = true;
    const scroller = scrollRef.current;
    if (!scroller) return;
    const frame = window.requestAnimationFrame(() => {
      scroller.scrollTop = scroller.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeConversation.id]);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (firstScroll.current) {
      const jump = () => {
        scroller.scrollTop = scroller.scrollHeight;
      };
      const frame = window.requestAnimationFrame(jump);
      const late = window.setTimeout(() => {
        jump();
        firstScroll.current = false;
      }, 120);
      const settle = window.setTimeout(jump, 420);
      return () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(late);
        window.clearTimeout(settle);
      };
    }
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
  }, [activeConversation.id, activeMessages.length, typingFor]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const contact = state.characters.find(
    (character) =>
      character.role === 'contact' && activeConversation.participants.includes(character.id),
  );

  const items = useMemo(() => {
    const rows: Array<
      | { type: 'day'; key: string; at: number }
      | { type: 'message'; message: Message; first: boolean; last: boolean }
    > = [];
    activeMessages.forEach((message, index) => {
      const previous = activeMessages[index - 1];
      const next = activeMessages[index + 1];
      if (!previous || dayKey(previous.at) !== dayKey(message.at)) {
        rows.push({ type: 'day', key: dayKey(message.at), at: message.at });
      }
      const sameAsPrevious =
        Boolean(previous) &&
        previous.authorId === message.authorId &&
        dayKey(previous.at) === dayKey(message.at) &&
        message.at - previous.at < 5 * 60_000;
      const sameAsNext =
        Boolean(next) &&
        next.authorId === message.authorId &&
        dayKey(next.at) === dayKey(message.at) &&
        next.at - message.at < 5 * 60_000;
      rows.push({ type: 'message', message, first: !sameAsPrevious, last: !sameAsNext });
    });
    return rows;
  }, [activeMessages]);

  const sceneNumber = activeConversation.scene.match(/Scène\s+(\d+)/i)?.[1] ?? '—';
  const mediaCount = activeMessages.filter((message) =>
    ['image', 'video', 'voice', 'audio', 'file'].includes(message.kind),
  ).length;
  const replyTarget = state.replyTo
    ? activeMessages.find((message) => message.id === state.replyTo)
    : undefined;
  const currentUser = state.characters.find((character) => character.role === 'me') ?? state.characters[0];

  return (
    <div className="chat-scroll" ref={scrollRef}>
      <div className="stage-bg" aria-hidden="true">
        <span className="stage-glow stage-glow-a" />
        <span className="stage-glow stage-glow-b" />
        <span className="stage-vignette" />
        <span className="stage-grain" />
      </div>

      <div className="chat-stage">
        <section className="scene-intro" aria-label="Informations de la scène">
          <div className="scene-slate">
            <span className="slate-top">
              <Clapperboard size={12} /> INT.
            </span>
            <strong>{sceneNumber}</strong>
            <span className="slate-bottom">SCÈNE</span>
          </div>
          <div className="scene-intro-main">
            <span className="intro-eyebrow">
              <span className="pulse-dot" /> Scène ouverte · simulation fictive
            </span>
            <h2>{activeConversation.title}</h2>
            <p className="intro-project">
              <Film size={13} /> {activeConversation.project}
            </p>
            <p className="intro-scene">{activeConversation.scene}</p>
            <div className="intro-stats">
              <span>{activeConversation.participants.length} personnages</span>
              <span>{activeMessages.length} messages</span>
              <span>{mediaCount} médias</span>
            </div>
          </div>
          <div className="intro-side">
            <SimBadge />
            <p>Conversation créée pour un tournage. Aucun échange réel.</p>
            <button className="intro-export" onClick={onOpenExport}>
              <Download size={13} /> Exporter la scène
            </button>
          </div>
        </section>

        <div className="scene-divider" aria-hidden="true">
          <span />
          <Sparkles size={12} />
          <span />
        </div>

        {items.map((item) =>
          item.type === 'day' ? (
            <div className="day-separator" key={`day-${item.key}`}>
              <span />
              <time dateTime={new Date(item.at).toISOString()}>{formatDay(item.at)}</time>
              <span />
            </div>
          ) : (
            <MessageBubble
              key={item.message.id}
              message={item.message}
              state={state}
              replyTarget={
                item.message.replyToId
                  ? activeMessages.find((message) => message.id === item.message.replyToId)
                  : undefined
              }
              firstInGroup={item.first}
              lastInGroup={item.last}
              onReply={(message) => {
                dispatch({ type: 'reply/set', messageId: message.id });
                requestAnimationFrame(() => document.getElementById('composer-input')?.focus());
              }}
              onReact={(message, emoji) => {
                if (!currentUser) return;
                dispatch({ type: 'message/reaction', messageId: message.id, emoji, by: currentUser.id });
              }}
              onOpenMedia={(message) => setLightbox(message)}
              onToast={onToast}
            />
          ),
        )}

        {typingFor === activeConversation.id && contact ? <TypingIndicator character={contact} /> : null}

        <div className="scene-end">
          <span />
          <p>
            <strong>Fin de la scène</strong>
            <small>{SIMULATION_LONG}</small>
          </p>
          <span />
        </div>
        <div ref={endRef} className="scroll-anchor" />
      </div>

      {lightbox ? (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Aperçu du média"
          onClick={() => setLightbox(null)}
        >
          <div className="lightbox-inner" onClick={(event) => event.stopPropagation()}>
            <button className="lightbox-close" aria-label="Fermer l’aperçu" onClick={() => setLightbox(null)}>
              <X size={20} />
            </button>
            <div className="lightbox-media">
              <img src={lightbox.media?.src} alt={lightbox.media?.alt ?? ''} />
              <span className="lightbox-watermark">SIMULATION FICTIVE</span>
              <span className="lightbox-caption">
                {lightbox.media?.fileName ?? 'média fictif'} · {formatFullDay(lightbox.at)}
              </span>
            </div>
            {lightbox.caption ? <p>{lightbox.caption}</p> : null}
            <small>Média de démonstration — aucune diffusion réelle.</small>
          </div>
        </div>
      ) : null}

      {replyTarget ? <span className="reply-shadow" aria-hidden="true" /> : null}
    </div>
  );
};
