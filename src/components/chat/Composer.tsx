import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  ArrowUp,
  Check,
  Circle,
  FileText,
  ImagePlus,
  Mic,
  Paperclip,
  Smile,
  Square,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type { MediaInfo, MessageKind } from '../../types';
import { SIMULATION_LABEL } from '../../types';
import { useSceneChat } from '../../state/store';

const EMOJIS = [
  '😀', '😄', '😉', '😍', '🥹', '😅', '😮', '🤔', '😢', '😡',
  '❤️', '🔥', '✨', '🎬', '👏', '🙌', '🤝', '💡', '🎞️', '📽️',
  '🌙', '🌆', '☕', '🍷', '🎧', '🎙️', '📎', '📝', '✅', '👀',
];

interface PendingAttachment {
  kind: MessageKind;
  name: string;
  size: string;
  src?: string;
  duration?: string;
  waveform?: number[];
}

const formatBytes = (bytes: number) => {
  if (!bytes) return '0 Ko';
  if (bytes < 1_024 * 1_024) return `${Math.max(1, Math.round(bytes / 1_024))} Ko`;
  return `${(bytes / (1_024 * 1_024)).toFixed(1)} Mo`;
};

const makeWaveform = (seed = 1) =>
  Array.from({ length: 26 }, (_, index) => 24 + Math.round(Math.abs(Math.sin(index * 1.7 + seed)) * 62));

export const Composer = ({ onToast }: { onToast: (message: string) => void }) => {
  const { state, dispatch, send, activeConversation, activeMessages } = useSceneChat();
  const [text, setText] = useState(state.drafts[activeConversation.id] ?? '');
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [noteMode, setNoteMode] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [pulse, setPulse] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const recordTimer = useRef<number | null>(null);

  const draft = state.drafts[activeConversation.id] ?? '';
  const replyTarget = state.replyTo
    ? activeMessages.find((message) => message.id === state.replyTo)
    : undefined;
  const replyAuthor = replyTarget
    ? state.characters.find((character) => character.id === replyTarget.authorId)
    : undefined;
  const currentUser = state.characters.find(
    (character) =>
      character.role === 'me' && activeConversation.participants.includes(character.id),
  );
  const contact = state.characters.find(
    (character) =>
      character.role === 'contact' && activeConversation.participants.includes(character.id),
  );

  useEffect(() => {
    setText(state.drafts[activeConversation.id] ?? '');
    setAttachment(null);
    setEmojiOpen(false);
    setNoteMode(false);
    setRecording(false);
    // Drafts are read only when the scene changes; typing must not reset the composer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversation.id]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(148, Math.max(26, textarea.scrollHeight))}px`;
  }, [text]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setEmojiOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!emojiOpen) return;
    const onDown = (event: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(event.target as Node)) setEmojiOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [emojiOpen]);

  useEffect(
    () => () => {
      if (recordTimer.current) window.clearInterval(recordTimer.current);
    },
    [],
  );

  const updateDraft = (value: string) => {
    setText(value);
    dispatch({ type: 'draft/set', conversationId: activeConversation.id, value });
  };

  const startVoice = () => {
    if (recording) return;
    setRecording(true);
    setRecordSeconds(0);
    recordTimer.current = window.setInterval(() => {
      setRecordSeconds((seconds) => {
        if (seconds >= 29) {
          setRecording(false);
          return 30;
        }
        return seconds + 1;
      });
    }, 1_000);
    onToast('Enregistrement fictif — aucun micro n’est activé.');
  };

  const stopVoice = () => {
    if (recordTimer.current) window.clearInterval(recordTimer.current);
    recordTimer.current = null;
    const seconds = Math.max(1, recordSeconds);
    setRecording(false);
    setAttachment({
      kind: 'voice',
      name: 'Note vocale',
      size: 'Audio fictif',
      duration: `0:${String(seconds).padStart(2, '0')}`,
      waveform: makeWaveform(seconds),
    });
  };

  const cancelVoice = () => {
    if (recordTimer.current) window.clearInterval(recordTimer.current);
    recordTimer.current = null;
    setRecording(false);
    setRecordSeconds(0);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1_024 * 1_024) {
      onToast('Fichier trop lourd pour la démo (25 Mo maximum).');
      event.target.value = '';
      return;
    }
    const type = file.type;
    if (type.startsWith('image/')) {
      setAttachment({
        kind: 'image',
        name: file.name,
        size: formatBytes(file.size),
        src: URL.createObjectURL(file),
      });
    } else if (type.startsWith('video/')) {
      setAttachment({
        kind: 'video',
        name: file.name,
        size: formatBytes(file.size),
        src: '/media/quai.svg',
        duration: '0:12',
      });
    } else if (type.startsWith('audio/')) {
      setAttachment({
        kind: 'voice',
        name: file.name,
        size: formatBytes(file.size),
        duration: '0:18',
        waveform: makeWaveform(4),
      });
    } else {
      setAttachment({ kind: 'file', name: file.name, size: formatBytes(file.size) });
    }
    event.target.value = '';
    onToast('Média ajouté à la rédaction. Il ne sera pas envoyé réellement.');
  };

  const insertEmoji = (emoji: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      updateDraft(`${text}${emoji}`);
      return;
    }
    const start = textarea.selectionStart ?? text.length;
    const end = textarea.selectionEnd ?? text.length;
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`;
    updateDraft(next);
    requestAnimationFrame(() => {
      textarea.focus();
      const caret = start + emoji.length;
      textarea.setSelectionRange(caret, caret);
    });
  };

  const canSend = Boolean(text.trim() || attachment) && !recording;

  const submit = () => {
    if (!canSend) return;
    const caption = text.trim();
    let payload: Parameters<typeof send>[0] | null = null;
    const media: MediaInfo | undefined = attachment
      ? {
          src: attachment.src,
          fileName: attachment.kind === 'voice' ? 'note-vocale_fictive.mp3' : attachment.name,
          fileSize: attachment.size,
          duration: attachment.duration,
          waveform: attachment.waveform,
          alt: attachment.kind === 'image' ? `Média ajouté — ${attachment.name}` : undefined,
        }
      : undefined;

    if (attachment) {
      payload = {
        kind: attachment.kind,
        text: attachment.kind === 'file' ? caption || undefined : undefined,
        caption: attachment.kind === 'image' || attachment.kind === 'video' ? caption || undefined : undefined,
        media,
        replyToId: state.replyTo,
      };
    } else if (noteMode) {
      payload = { kind: 'note', text: caption, caption: 'Note de production', replyToId: state.replyTo };
    } else {
      payload = { kind: 'text', text: caption, replyToId: state.replyTo };
    }

    if (!payload) return;
    send(payload);
    setText('');
    dispatch({ type: 'draft/set', conversationId: activeConversation.id, value: '' });
    setAttachment(null);
    setNoteMode(false);
    setPulse(true);
    window.setTimeout(() => setPulse(false), 420);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className={`composer-shell ${noteMode ? 'is-note-mode' : ''}`}>
      {replyTarget ? (
        <div className="reply-banner">
          <span className="reply-banner-bar" />
          <span className="reply-banner-text">
            <small>Réponse à {replyAuthor?.name ?? 'ce message'}</small>
            <span>{replyTarget.text ?? replyTarget.caption ?? replyTarget.media?.fileName ?? 'Média'}</span>
          </span>
          <button aria-label="Annuler la réponse" onClick={() => dispatch({ type: 'reply/set', messageId: null })}>
            <X size={15} />
          </button>
        </div>
      ) : null}

      {noteMode ? (
        <div className="note-mode-banner">
          <StickyNote size={13} />
          Note de production — elle apparaîtra comme une carte spéciale dans la scène.
          <button aria-label="Quitter le mode note" onClick={() => setNoteMode(false)}>
            <X size={13} />
          </button>
        </div>
      ) : null}

      <div className={`composer ${recording ? 'is-recording' : ''} ${pulse ? 'is-pulse' : ''}`}>
        {attachment && !recording ? (
          <div className={`pending-attachment kind-${attachment.kind}`}>
            {attachment.kind === 'image' && attachment.src ? (
              <img src={attachment.src} alt="Aperçu du média à envoyer" />
            ) : attachment.kind === 'voice' ? (
              <span className="pending-wave">
                {(attachment.waveform ?? makeWaveform()).slice(0, 16).map((bar, index) => (
                  <i key={`${bar}-${index}`} style={{ height: `${Math.round(bar / 3.2)}px` }} />
                ))}
              </span>
            ) : (
              <span className="pending-file">
                {attachment.kind === 'video' ? <ImagePlus size={18} /> : <FileText size={18} />}
              </span>
            )}
            <span className="pending-main">
              <strong>{attachment.kind === 'voice' ? `Note vocale · ${attachment.duration}` : attachment.name}</strong>
              <small>
                {attachment.size} · {attachment.kind === 'voice' ? 'prête à être envoyée' : 'aperçu avant insertion'}
              </small>
            </span>
            <button aria-label="Retirer la pièce jointe" onClick={() => setAttachment(null)}>
              <Trash2 size={15} />
            </button>
            <span className="pending-sim">FICTIF</span>
          </div>
        ) : null}

        {recording ? (
          <div className="recording-bar" aria-live="polite">
            <span className="record-dot" />
            <span className="record-time">00:{String(recordSeconds).padStart(2, '0')}</span>
            <span className="record-wave" aria-hidden="true">
              {Array.from({ length: 28 }).map((_, index) => (
                <i key={index} style={{ animationDelay: `${index * 60}ms` }} />
              ))}
            </span>
            <span className="record-label">Enregistrement fictif</span>
            <button className="record-cancel" onClick={cancelVoice} aria-label="Annuler l’enregistrement">
              <Trash2 size={15} />
            </button>
            <button className="record-stop" onClick={stopVoice}>
              <Square size={12} fill="currentColor" /> Terminer
            </button>
          </div>
        ) : (
          <>
            <div className="composer-input-row">
              <textarea
                id="composer-input"
                ref={textareaRef}
                value={text}
                rows={1}
                placeholder={
                  noteMode
                    ? 'Écrire une note de production…'
                    : `Écrire la réplique de ${currentUser?.name ?? 'votre personnage'}…`
                }
                aria-label="Écrire un message"
                onChange={(event) => updateDraft(event.target.value)}
                onKeyDown={onKeyDown}
              />
              <button
                className={`send-btn ${canSend ? 'is-ready' : ''}`}
                onClick={submit}
                disabled={!canSend}
                aria-label="Envoyer le message"
              >
                <ArrowUp size={20} strokeWidth={2.4} />
              </button>
            </div>

            <div className="composer-toolbar">
              <div className="tool-group">
                <input
                  ref={fileRef}
                  type="file"
                  className="sr-only"
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                  aria-label="Ajouter un média"
                  onChange={onFile}
                />
                <button title="Ajouter un média" aria-label="Ajouter un média" onClick={() => fileRef.current?.click()}>
                  <Paperclip size={17} />
                </button>
                <button title="Ajouter une image" aria-label="Ajouter une image" onClick={() => fileRef.current?.click()}>
                  <ImagePlus size={17} />
                </button>
                <button
                  className={recording ? 'is-active' : ''}
                  title="Note vocale fictive"
                  aria-label="Enregistrer une note vocale fictive"
                  onClick={startVoice}
                >
                  <Mic size={17} />
                </button>
                <button
                  className={emojiOpen ? 'is-active' : ''}
                  title="Emojis"
                  aria-label="Choisir un emoji"
                  onClick={() => setEmojiOpen((open) => !open)}
                >
                  <Smile size={17} />
                </button>
                <button
                  className={noteMode ? 'is-active' : ''}
                  title="Note de production"
                  aria-label="Insérer une note de production"
                  onClick={() => setNoteMode((mode) => !mode)}
                >
                  <StickyNote size={17} />
                </button>
                <span className="tool-divider" aria-hidden="true" />
                <span className="sim-inline" title="Les messages ne sont jamais envoyés à un vrai contact">
                  <Circle size={6} fill="currentColor" /> {SIMULATION_LABEL}
                </span>
              </div>
              <div className="composer-hints">
                <span className="draft-state">
                  {draft.trim() ? (
                    <>
                      <Check size={13} /> Brouillon enregistré
                    </>
                  ) : (
                    <>Entrée pour envoyer · Maj + Entrée pour un retour</>
                  )}
                </span>
                <span className="char-count">{text.length > 0 ? `${text.length}/900` : ''}</span>
              </div>
            </div>

            {emojiOpen ? (
              <div className="emoji-pop" ref={emojiRef} role="dialog" aria-label="Emojis">
                <header>
                  <strong>Réactions & ton</strong>
                  <button aria-label="Fermer les emojis" onClick={() => setEmojiOpen(false)}>
                    <X size={14} />
                  </button>
                </header>
                <div className="emoji-grid">
                  {EMOJIS.map((emoji) => (
                    <button key={emoji} aria-label={`Insérer ${emoji}`} onClick={() => insertEmoji(emoji)}>
                      {emoji}
                    </button>
                  ))}
                </div>
                <footer>
                  Cliquez pour insérer dans la rédaction
                  <Mic size={12} />
                </footer>
              </div>
            ) : null}
          </>
        )}
      </div>

      <p className="composer-legal">
        {SIMULATION_LABEL} — les conversations ne sont jamais transmises.
        {contact ? ` · réponse auto de ${contact.name}` : ''}
      </p>
    </div>
  );
};
