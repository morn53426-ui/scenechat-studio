import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  CornerUpLeft,
  ExternalLink,
  FileText,
  Pause,
  Play,
  Repeat2,
  SmilePlus,
  Volume2,
} from 'lucide-react';
import type { Character, MediaInfo, Message, MessageKind, SceneChatState } from '../../types';
import { REACTION_PALETTE } from '../../types';
import { formatTime } from '../../lib/format';
import { Avatar } from '../ui';

interface MessageBubbleProps {
  message: Message;
  state: SceneChatState;
  replyTarget?: Message;
  firstInGroup: boolean;
  lastInGroup: boolean;
  onReply: (message: Message) => void;
  onReact: (message: Message, emoji: string) => void;
  onOpenMedia: (message: Message) => void;
  onToast: (message: string) => void;
}

const statusLabel = (status: Message['status']) => {
  if (status === 'sent') return 'Envoyé';
  if (status === 'delivered') return 'Distribué';
  return 'Lu';
};

const StatusIcon = ({ status }: { status: Message['status'] }) => {
  if (status === 'sent') return <Check size={13} />;
  return <CheckCheck size={13} className={status === 'read' ? 'is-read' : ''} />;
};

const quoteText = (message: Message) => {
  if (message.text) return message.text;
  if (message.caption) return message.caption;
  if (message.kind === 'image') return 'Photo';
  if (message.kind === 'video') return 'Vidéo';
  if (message.kind === 'voice') return 'Note vocale';
  if (message.kind === 'file') return message.media?.fileName ?? 'Pièce jointe';
  if (message.kind === 'link') return message.link?.title ?? 'Lien';
  return 'Message';
};

const Waveform = ({
  media,
  progress,
  playing,
}: {
  media: MediaInfo;
  progress: number;
  playing: boolean;
}) => {
  const bars = media.waveform ?? [30, 50, 40, 70, 55, 80, 45, 65, 35, 58, 72, 48, 62, 38, 76, 52];
  return (
    <span className={`waveform ${playing ? 'is-playing' : ''}`} aria-hidden="true">
      {bars.map((bar, index) => {
        const active = index / bars.length <= progress;
        return (
          <i
            key={`${bar}-${index}`}
            style={{
              height: `${Math.round((bar / 100) * 34) + 4}px`,
              animationDelay: `${index * 55}ms`,
            }}
            className={active ? 'is-played' : ''}
          />
        );
      })}
    </span>
  );
};

const VoicePlayer = ({ media, label = 'Note vocale' }: { media: MediaInfo; label?: string }) => {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);
  const total = media.duration ?? '0:14';

  useEffect(() => {
    if (!playing) {
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    timer.current = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 1) {
          setPlaying(false);
          return 0;
        }
        return current + 0.02;
      });
    }, 110);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing]);

  return (
    <button
      type="button"
      className={`voice-player ${playing ? 'is-playing' : ''}`}
      onClick={() => setPlaying((current) => !current)}
      aria-label={`${playing ? 'Mettre en pause' : 'Écouter'} ${label} de ${total}`}
    >
      <span className="voice-play">{playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</span>
      <Waveform media={media} progress={progress} playing={playing} />
      <span className="voice-meta">
        <span>{total}</span>
        <small>{playing ? 'Écoute…' : label}</small>
      </span>
    </button>
  );
};

const MediaBlock = ({
  message,
  onOpen,
  onToast,
}: {
  message: Message;
  onOpen: () => void;
  onToast: (message: string) => void;
}) => {
  const [playing, setPlaying] = useState(false);
  const isVideo = message.kind === 'video';
  const media = message.media;
  if (!media?.src) return null;

  return (
    <div className={`media-block ${isVideo ? 'is-video' : ''} ${playing ? 'is-playing' : ''}`}>
      <button
        className="media-open"
        onClick={isVideo ? () => setPlaying((value) => !value) : onOpen}
        aria-label={isVideo ? (playing ? 'Mettre la vidéo en pause' : 'Lire la vidéo') : 'Agrandir la photo'}
      >
        <img src={media.src} alt={media.alt ?? ''} loading="lazy" />
        <span className="media-vignette" aria-hidden="true" />
        {isVideo ? (
          <>
            <span className="media-play">{playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}</span>
            <span className="media-duration">{media.duration}</span>
            <span className="media-progress" aria-hidden="true">
              <i />
            </span>
          </>
        ) : (
          <span className="media-zoom">Agrandir</span>
        )}
        <span className="media-fictif">SIMULATION</span>
      </button>
      {message.caption ? <p className="media-caption">{message.caption}</p> : null}
      {isVideo ? (
        <button
          className="media-attach"
          onClick={() => onToast(`${media.fileName ?? 'Vidéo'} — aperçu fictif, aucune diffusion réelle.`)}
        >
          <FileText size={12} /> {media.fileName ?? 'Fichier vidéo'}
        </button>
      ) : null}
    </div>
  );
};

const FileBlock = ({ message, onToast }: { message: Message; onToast: (message: string) => void }) => (
  <div className="file-block">
    <div className="file-icon">
      <FileText size={20} />
      <span>PDF</span>
    </div>
    <div className="file-main">
      <strong>{message.media?.fileName ?? 'document.pdf'}</strong>
      <small>
        {message.media?.fileSize ?? '—'} · pièce jointe fictive
      </small>
      {message.text ? <p>{message.text}</p> : null}
    </div>
    <button
      className="file-download"
      aria-label={`Aperçu de ${message.media?.fileName ?? 'la pièce jointe'}`}
      onClick={() => onToast(`${message.media?.fileName ?? 'Pièce jointe'} — document de démonstration, téléchargement désactivé.`)}
    >
      <ExternalLink size={16} />
    </button>
  </div>
);

const LinkBlock = ({ message, onToast }: { message: Message; onToast: (message: string) => void }) => (
  <button className="link-block" onClick={() => onToast('Lien de production fictif — aucune destination réelle.')}>
    <span className="link-domain">
      <ExternalLink size={11} /> {message.link?.domain ?? 'studio.local'}
    </span>
    <strong>{message.link?.title}</strong>
    <span>{message.link?.description}</span>
  </button>
);

const NoteBlock = ({ message }: { message: Message }) => (
  <div className="note-block">
    <span className="note-pin" aria-hidden="true" />
    <small>{message.caption ?? 'Note de production'}</small>
    <p>{message.text}</p>
    <span className="note-tape" aria-hidden="true" />
  </div>
);

const ReactionPicker = ({
  onPick,
  onClose,
}: {
  onPick: (emoji: string) => void;
  onClose: () => void;
}) => (
  <div className="reaction-picker" role="menu" aria-label="Choisir une réaction" onMouseLeave={onClose}>
    {REACTION_PALETTE.map((emoji) => (
      <button key={emoji} role="menuitem" aria-label={`Réagir ${emoji}`} onClick={() => onPick(emoji)}>
        {emoji}
      </button>
    ))}
  </div>
);

const renderContent = (
  kind: MessageKind,
  message: Message,
  onOpenMedia: () => void,
  onToast: (message: string) => void,
) => {
  switch (kind) {
    case 'image':
    case 'video':
      return <MediaBlock message={message} onOpen={onOpenMedia} onToast={onToast} />;
    case 'voice':
    case 'audio':
      return <VoicePlayer media={message.media ?? {}} />;
    case 'file':
      return <FileBlock message={message} onToast={onToast} />;
    case 'link':
      return <LinkBlock message={message} onToast={onToast} />;
    case 'note':
      return <NoteBlock message={message} />;
    default:
      return <p className="message-text">{message.text}</p>;
  }
};

export const MessageBubble = ({
  message,
  state,
  replyTarget,
  firstInGroup,
  lastInGroup,
  onReply,
  onReact,
  onOpenMedia,
  onToast,
}: MessageBubbleProps) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const author = state.characters.find((character) => character.id === message.authorId);
  const me = state.characters.find((character) => character.id === message.authorId);
  const outgoing = me?.role === 'me';
  const currentUser = state.characters.find((character) => character.role === 'me') ?? state.characters[0];
  const replyAuthor = replyTarget
    ? state.characters.find((character) => character.id === replyTarget.authorId)
    : undefined;
  const groupedReactions = Object.entries(
    message.reactions.reduce<Record<string, { count: number; by: string[] }>>((groups, reaction) => {
      groups[reaction.emoji] ??= { count: 0, by: [] };
      groups[reaction.emoji].count += 1;
      groups[reaction.emoji].by.push(reaction.by);
      return groups;
    }, {}),
  );

  return (
    <article
      className={`message ${outgoing ? 'out' : 'in'} ${firstInGroup ? 'is-first' : ''} ${
        lastInGroup ? 'is-last' : ''
      } ${message.kind === 'note' ? 'is-note' : ''}`}
      data-testid={`message-${message.id}`}
      aria-label={`${author?.name ?? 'Personnage'}, ${formatTime(message.at)}`}
    >
      <div className="message-avatar-slot">
        {!outgoing && author && lastInGroup ? <Avatar character={author} size={32} /> : null}
      </div>

      <div className="bubble-wrap">
        <div className="message-tools">
          <button
            aria-label="Réagir au message"
            title="Réagir"
            onClick={() => setPickerOpen((open) => !open)}
          >
            <SmilePlus size={15} />
          </button>
          <button aria-label="Répondre au message" title="Répondre" onClick={() => onReply(message)}>
            <CornerUpLeft size={15} />
          </button>
          <button
            aria-label="Copier le message"
            title="Copier"
            onClick={() => {
              void navigator.clipboard?.writeText(quoteText(message));
              onToast('Message copié dans le presse-papiers.');
            }}
          >
            <Copy size={15} />
          </button>
        </div>

        <div
          className={`bubble ${message.kind === 'note' ? 'bubble-note' : ''}`}
          onDoubleClick={() => onReact(message, '❤️')}
        >
          {firstInGroup && !outgoing && author ? <span className="bubble-author">{author.name}</span> : null}

          {replyTarget ? (
            <button
              className="reply-quote"
              onClick={() => document.getElementById(`message-${replyTarget.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            >
              <span className="reply-bar" />
              <span>
                <strong>{replyAuthor?.name ?? 'Réponse'}</strong>
                <small>{quoteText(replyTarget)}</small>
              </span>
              <CornerUpLeft size={13} />
            </button>
          ) : null}

          {renderContent(message.kind, message, () => onOpenMedia(message), onToast)}

          <footer className="bubble-meta">
            {message.kind === 'note' ? <span className="note-kind">NOTE</span> : null}
            {state.prefs.showTimestamps ? (
              <time dateTime={new Date(message.at).toISOString()}>{formatTime(message.at)}</time>
            ) : null}
            {outgoing ? (
              <span className={`status status-${message.status}`} title={statusLabel(message.status)}>
                <StatusIcon status={message.status} />
              </span>
            ) : null}
          </footer>

          {groupedReactions.length ? (
            <div className="reactions" aria-label="Réactions">
              {groupedReactions.map(([emoji, group]) => {
                const mine = currentUser ? group.by.includes(currentUser.id) : false;
                const names = group.by
                  .map((id) => state.characters.find((character) => character.id === id)?.name ?? '')
                  .filter(Boolean)
                  .join(', ');
                return (
                  <button
                    key={emoji}
                    className={`reaction ${mine ? 'is-mine' : ''}`}
                    onClick={() => onReact(message, emoji)}
                    title={`Réagi par ${names}`}
                    aria-pressed={mine}
                  >
                    <span>{emoji}</span>
                    {group.count > 1 ? <b>{group.count}</b> : null}
                  </button>
                );
              })}
              {pickerOpen ? null : (
                <button
                  className="reaction-add"
                  aria-label="Ajouter une réaction"
                  onClick={() => setPickerOpen(true)}
                >
                  <SmilePlus size={12} />
                </button>
              )}
            </div>
          ) : null}

          {pickerOpen ? (
            <ReactionPicker
              onPick={(emoji) => {
                onReact(message, emoji);
                setPickerOpen(false);
              }}
              onClose={() => setPickerOpen(false)}
            />
          ) : null}
        </div>

        <span className="bubble-time-mobile">{formatTime(message.at)}</span>
      </div>
    </article>
  );
};

export const TypingIndicator = ({ character }: { character: Character }) => (
  <div className="message in typing-row" aria-live="polite">
    <div className="message-avatar-slot">
      <Avatar character={character} size={32} />
    </div>
    <div className="bubble typing-bubble">
      <span className="typing-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="sr-only">{character.name} est en train d’écrire</span>
      <span className="typing-name">{character.name} écrit…</span>
    </div>
    <button className="typing-peek" aria-label="Aperçu de la réponse en cours" title="Aperçu (fictif)">
      <Volume2 size={13} />
    </button>
    <span className="typing-fictif">
      <Repeat2 size={11} /> réponse simulée
    </span>
  </div>
);
