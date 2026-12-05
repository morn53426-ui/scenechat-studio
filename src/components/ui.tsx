import type { CSSProperties, ReactNode } from 'react';
import { Clapperboard } from 'lucide-react';
import type { Character, Conversation } from '../types';
import { SIMULATION_LONG } from '../types';

export const Avatar = ({
  character,
  size = 40,
  className = '',
  status,
}: {
  character: Character;
  size?: number;
  className?: string;
  status?: 'online' | 'away';
}) => (
  <span
    className={`avatar ${className}`}
    style={{ '--a-size': `${size}px`, '--a-hue': character.hue, '--a-hue2': character.hue2 } as CSSProperties}
    aria-hidden="true"
  >
    <span className="avatar-grain" />
    <span className="avatar-initials">{character.initials}</span>
    {status ? <span className={`avatar-status ${status}`} /> : null}
  </span>
);

export const GroupAvatar = ({
  conversation,
  characters,
  size = 44,
}: {
  conversation: Conversation;
  characters: Character[];
  size?: number;
}) => {
  const people = conversation.participants
    .map((id) => characters.find((character) => character.id === id))
    .filter((character): character is Character => Boolean(character))
    .slice(0, 3);
  return (
    <span className="avatar-stack" style={{ '--stack-size': `${size}px` } as CSSProperties} aria-hidden="true">
      {people.map((character, index) => (
        <Avatar key={character.id} character={character} size={size} className={`stacked stack-${index}`} />
      ))}
      {people.length === 2 ? <span className="avatar-stack-ring" /> : null}
    </span>
  );
};

export const LogoMark = ({ size = 34 }: { size?: number }) => (
  <span className="logo-mark" style={{ width: size, height: size }} aria-hidden="true">
    <Clapperboard strokeWidth={1.7} />
  </span>
);

export const SimBadge = ({ compact = false }: { compact?: boolean }) => (
  <span className={`sim-badge ${compact ? 'compact' : ''}`} title={SIMULATION_LONG} data-testid="simulation-badge">
    <span className="sim-dot" />
    <span>{compact ? 'FICTIF' : 'SIMULATION FICTIVE'}</span>
  </span>
);

export const IconButton = ({
  label,
  children,
  className = '',
  onClick,
  active = false,
  disabled = false,
  type = 'button',
}: {
  label: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) => (
  <button
    type={type}
    className={`icon-btn ${active ? 'is-active' : ''} ${className}`}
    aria-label={label}
    title={label}
    onClick={onClick}
    disabled={disabled}
  >
    {children}
  </button>
);
