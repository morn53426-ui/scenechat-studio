import { useEffect, useMemo, useRef } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Link2,
  Mic,
  PenLine,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type { Message } from '../types';
import { useSceneChat } from '../state/store';
import { formatRelativeShort } from '../lib/format';
import { GroupAvatar, LogoMark, SimBadge } from './ui';

interface SidebarProps {
  onNewScene: () => void;
  onClose: () => void;
}

const previewOf = (message: Message | undefined, authorName: string) => {
  if (!message) return 'Scène vierge — à vous de jouer.';
  const prefix = authorName ? `${authorName} : ` : '';
  switch (message.kind) {
    case 'image':
      return `${prefix}📷 Photo${message.caption ? ` — ${message.caption}` : ''}`;
    case 'video':
      return `${prefix}🎬 Vidéo${message.caption ? ` — ${message.caption}` : ''}`;
    case 'voice':
    case 'audio':
      return `${prefix}🎙 Note vocale · ${message.media?.duration ?? ''}`;
    case 'file':
      return `${prefix}📎 ${message.media?.fileName ?? 'Pièce jointe'}`;
    case 'link':
      return `${prefix}🔗 ${message.link?.title ?? 'Lien'}`;
    case 'note':
      return `${prefix}📝 ${message.caption ?? 'Note de production'}`;
    default:
      return `${prefix}${message.text ?? ''}`;
  }
};

const kindIcon = (message: Message | undefined) => {
  if (!message) return null;
  if (message.kind === 'image') return <ImageIcon size={12} />;
  if (message.kind === 'video') return <Video size={12} />;
  if (message.kind === 'voice' || message.kind === 'audio') return <Mic size={12} />;
  if (message.kind === 'link') return <Link2 size={12} />;
  if (message.kind === 'file' || message.kind === 'note') return <FileText size={12} />;
  return null;
};

export const Sidebar = ({ onNewScene, onClose }: SidebarProps) => {
  const { state, dispatch, visibleConversations, activeConversation } = useSceneChat();
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const lastMessages = useMemo(() => {
    const map = new Map<string, Message>();
    state.messages.forEach((message) => {
      const current = map.get(message.conversationId);
      if (!current || message.at > current.at) map.set(message.conversationId, message);
    });
    return map;
  }, [state.messages]);

  const counts = useMemo(
    () => ({
      all: state.conversations.length,
      unread: state.conversations.filter((conversation) => conversation.unread).length,
      drafts: state.conversations.filter((conversation) => state.drafts[conversation.id]?.trim()).length,
    }),
    [state.conversations, state.drafts],
  );

  const activeDraft = state.drafts[activeConversation.id]?.trim();
  const project = activeConversation.project;

  return (
    <aside className="sidebar" aria-label="Conversations">
      <header className="sidebar-head">
        <div className="wordmark">
          <LogoMark size={36} />
          <div>
            <strong>
              SceneChat<span>Studio</span>
            </strong>
            <small>Atelier de conversations fictives</small>
          </div>
        </div>
        <span className="version-chip">v3.1.0</span>
        <button className="sidebar-close" aria-label="Fermer le panneau" onClick={onClose}>
          <X size={18} />
        </button>
      </header>

      <div className="sidebar-actions">
        <button className="new-scene" onClick={onNewScene}>
          <span className="new-scene-icon">
            <Plus size={18} strokeWidth={2.2} />
          </span>
          Nouvelle scène
          <kbd>N</kbd>
        </button>
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={state.search}
            placeholder="Rechercher une scène, un personnage…"
            aria-label="Rechercher une conversation"
            onChange={(event) => dispatch({ type: 'search/set', value: event.target.value })}
          />
          <kbd>Ctrl K</kbd>
        </label>
        <div className="filter-row" role="tablist" aria-label="Filtrer les conversations">
          <button
            role="tab"
            aria-selected={state.filter === 'all'}
            className={state.filter === 'all' ? 'is-active' : ''}
            onClick={() => dispatch({ type: 'filter/set', filter: 'all' })}
          >
            Toutes <span>{counts.all}</span>
          </button>
          <button
            role="tab"
            aria-selected={state.filter === 'unread'}
            className={state.filter === 'unread' ? 'is-active' : ''}
            onClick={() => dispatch({ type: 'filter/set', filter: 'unread' })}
          >
            Non lues <span>{counts.unread}</span>
          </button>
          <button
            role="tab"
            aria-selected={state.filter === 'drafts'}
            className={state.filter === 'drafts' ? 'is-active' : ''}
            onClick={() => dispatch({ type: 'filter/set', filter: 'drafts' })}
          >
            Brouillons <span>{counts.drafts}</span>
          </button>
        </div>
      </div>

      <div className="conversation-list" role="list">
        {visibleConversations.map((conversation) => {
          const last = lastMessages.get(conversation.id);
          const author = last ? state.characters.find((character) => character.id === last.authorId) : undefined;
          const authorName = author?.role === 'me' ? 'Vous' : (author?.name ?? '');
          const draft = state.drafts[conversation.id]?.trim();
          const active = conversation.id === activeConversation.id;
          const isGroup = conversation.participants.length > 2;
          return (
            <article
              className={`conversation ${active ? 'is-active' : ''}`}
              key={conversation.id}
              role="listitem"
            >
              <button
                className="conversation-hit"
                onClick={() => {
                  dispatch({ type: 'conversation/select', id: conversation.id });
                  onClose();
                }}
                aria-current={active ? 'page' : undefined}
              >
                <GroupAvatar conversation={conversation} characters={state.characters} size={isGroup ? 34 : 46} />
                <span className="conversation-main">
                  <span className="conversation-line">
                    <strong>{conversation.title}</strong>
                    <time dateTime={new Date(last?.at ?? conversation.updatedAt).toISOString()}>
                      {formatRelativeShort(last?.at ?? conversation.updatedAt)}
                    </time>
                  </span>
                  <span className="conversation-line">
                    <span className={`preview ${draft ? 'has-draft' : ''}`}>
                      {kindIcon(last)}
                      <span className="preview-text">
                        {draft ? (
                          <>
                            <PenLine size={12} /> Brouillon : {draft}
                          </>
                        ) : (
                          previewOf(last, authorName)
                        )}
                      </span>
                    </span>
                    {conversation.unread ? <span className="unread-badge">{conversation.unread}</span> : null}
                  </span>
                  <span className="conversation-scene">
                    {conversation.pinned ? <Pin size={11} className="pin" /> : null}
                    <span className="scene-text">
                      {conversation.project} · {conversation.scene}
                    </span>
                  </span>
                </span>
              </button>
              <button
                className={`pin-btn ${conversation.pinned ? 'is-pinned' : ''}`}
                aria-label={conversation.pinned ? 'Désépingler' : 'Épingler'}
                title={conversation.pinned ? 'Désépingler' : 'Épingler'}
                onClick={() => dispatch({ type: 'conversation/pin', id: conversation.id })}
              >
                <Pin size={13} />
              </button>
            </article>
          );
        })}

        {visibleConversations.length === 0 ? (
          <div className="empty-list">
            <Search size={22} />
            <p>Aucune scène ne correspond à cette recherche.</p>
            <button
              onClick={() => {
                dispatch({ type: 'search/set', value: '' });
                dispatch({ type: 'filter/set', filter: 'all' });
              }}
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : null}
      </div>

      <div className="sidebar-foot">
        <div className="project-card">
          <span className="project-eyebrow">
            <Sparkles size={12} /> Projet en cours
          </span>
          <strong>{project}</strong>
          <span>
            {activeConversation.scene}
            {activeDraft ? ' · brouillon en cours' : ''}
          </span>
          <span className="project-progress" aria-hidden="true">
            <i style={{ width: '64%' }} />
          </span>
        </div>
        <div className="sidebar-legal">
          <SimBadge compact />
          <span>Toutes les conversations sont fictives.</span>
          <ShieldCheck size={13} aria-hidden="true" />
        </div>
      </div>
    </aside>
  );
};
