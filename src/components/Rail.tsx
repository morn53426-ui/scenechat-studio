import {
  Clapperboard,
  FolderDown,
  HelpCircle,
  MessagesSquare,
  Plus,
  Settings2,
  UsersRound,
} from 'lucide-react';
import { useSceneChat } from '../state/store';
import { Avatar, LogoMark } from './ui';

interface RailProps {
  onNewScene: () => void;
  onOpenExport: () => void;
  onOpenCharacters: () => void;
  onOpenAppearance: () => void;
  onToast: (message: string) => void;
}

export const Rail = ({ onNewScene, onOpenExport, onOpenCharacters, onOpenAppearance, onToast }: RailProps) => {
  const { state, activeConversation } = useSceneChat();
  const me = state.characters.find((character) => character.role === 'me');

  return (
    <aside className="rail" aria-label="Navigation principale">
      <div className="rail-brand" title="SceneChat Studio">
        <LogoMark size={38} />
        <span className="rail-brand-shine" />
      </div>

      <nav className="rail-nav">
        <button className="rail-btn is-active" aria-label="Discussions" title="Discussions">
          <MessagesSquare strokeWidth={1.8} />
          <span className="rail-dot" />
        </button>
        <button className="rail-btn" aria-label="Personnages" title="Personnages" onClick={onOpenCharacters}>
          <UsersRound strokeWidth={1.8} />
        </button>
        <button
          className="rail-btn"
          aria-label="Scène active"
          title="Scène active"
          onClick={() =>
            onToast(`${activeConversation.title} — ${activeConversation.scene}`)
          }
        >
          <Clapperboard strokeWidth={1.8} />
        </button>
        <button className="rail-btn" aria-label="Exports" title="Exports" onClick={onOpenExport}>
          <FolderDown strokeWidth={1.8} />
        </button>
        <button className="rail-btn" aria-label="Apparence" title="Apparence" onClick={onOpenAppearance}>
          <Settings2 strokeWidth={1.8} />
        </button>
      </nav>

      <div className="rail-bottom">
        <button
          className="rail-btn"
          aria-label="Aide"
          title="Aide"
          onClick={() => onToast('SceneChat Studio v3.1.0 — atelier de simulation fictive.')}
        >
          <HelpCircle strokeWidth={1.8} />
        </button>
        <button
          className="rail-add"
          aria-label="Nouvelle scène"
          title="Nouvelle scène"
          onClick={onNewScene}
        >
          <Plus strokeWidth={2.2} />
        </button>
        {me ? <Avatar character={me} size={34} className="rail-avatar" status="online" /> : null}
      </div>
    </aside>
  );
};
