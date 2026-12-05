import {
  ChevronRight,
  Download,
  Menu,
  MoreHorizontal,
  PanelRight,
  Pin,
  Play,
  RotateCcw,
  UsersRound,
} from 'lucide-react';
import { useMemo } from 'react';
import { useSceneChat } from '../state/store';
import { Avatar, IconButton, SimBadge } from './ui';

interface ChatHeaderProps {
  onOpenSidebar: () => void;
  onOpenInspector: () => void;
  onOpenExport: () => void;
  onToast: (message: string) => void;
  onReset: () => void;
}

export const ChatHeader = ({
  onOpenSidebar,
  onOpenInspector,
  onOpenExport,
  onToast,
  onReset,
}: ChatHeaderProps) => {
  const { state, dispatch, activeConversation } = useSceneChat();
  const people = useMemo(
    () =>
      activeConversation.participants
        .map((id) => state.characters.find((character) => character.id === id))
        .filter((character): character is NonNullable<typeof character> => Boolean(character)),
    [activeConversation.participants, state.characters],
  );

  const contactNames = people
    .filter((character) => character.role === 'contact')
    .map((character) => character.name)
    .join(' & ');

  return (
    <header className="chat-header">
      <button className="menu-btn" aria-label="Ouvrir les conversations" onClick={onOpenSidebar}>
        <Menu size={20} />
      </button>

      <div className="chat-heading">
        <div className="scene-crumb">
          <span>{activeConversation.project}</span>
          <ChevronRight size={12} aria-hidden="true" />
          <span>{activeConversation.scene}</span>
        </div>
        <div className="title-row">
          <h1>{activeConversation.title}</h1>
          <SimBadge />
        </div>
        <div className="cast-row">
          <span className="cast-avatars">
            {people.slice(0, 3).map((character) => (
              <Avatar key={character.id} character={character} size={22} />
            ))}
          </span>
          <span className="cast-names">
            Avec {contactNames || 'la distribution'}
            {people.length > 2 ? (
              <>
                <span className="dot-sep">·</span>
                <UsersRound size={12} /> {people.length}
              </>
            ) : null}
          </span>
        </div>
      </div>

      <div className="chat-head-actions">
        <button
          className="head-btn ghost play-btn"
          onClick={() => onToast('Mode tournage — lecture fictive de la scène, sans diffusion réelle.')}
        >
          <Play size={15} fill="currentColor" />
          <span>Lire la scène</span>
        </button>
        <button className="head-btn ghost" onClick={() => dispatch({ type: 'conversation/pin', id: activeConversation.id })}>
          <Pin size={15} />
          <span>{activeConversation.pinned ? 'Épinglée' : 'Épingler'}</span>
        </button>
        <button
          className="head-btn export-btn"
          onClick={onOpenExport}
          aria-label="Exporter la scène"
          title="Exporter la scène"
        >
          <Download size={15} />
          <span>Exporter</span>
        </button>
        <IconButton label="Direction artistique" onClick={onOpenInspector}>
          <PanelRight size={18} />
        </IconButton>
        <details className="more-menu">
          <summary aria-label="Plus d’actions" title="Plus d’actions">
            <MoreHorizontal size={19} />
          </summary>
          <div className="menu-pop">
            <button
              onClick={(event) => {
                onOpenExport();
                event.currentTarget.closest('details')?.removeAttribute('open');
              }}
            >
              <Download size={15} /> Exporter la scène
            </button>
            <button
              onClick={(event) => {
                dispatch({ type: 'conversation/read', id: activeConversation.id });
                event.currentTarget.closest('details')?.removeAttribute('open');
              }}
            >
              <RotateCcw size={15} /> Marquer comme lu
            </button>
            <hr />
            <button
              className="danger"
              onClick={(event) => {
                onReset();
                event.currentTarget.closest('details')?.removeAttribute('open');
              }}
            >
              <RotateCcw size={15} /> Réinitialiser la démo
            </button>
          </div>
        </details>
      </div>
    </header>
  );
};
