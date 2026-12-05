export type AccentId = 'or' | 'menthe' | 'rose' | 'ciel' | 'ambre';
export type WallpaperId = 'studios' | 'noir' | 'belleville' | 'papier' | 'aurore';
export type Density = 'compact' | 'confort' | 'ample';
export type FontId = 'editorial' | 'classique' | 'technique';
export type AppTheme = 'cinema' | 'papier';
export type MessageKind = 'text' | 'image' | 'video' | 'voice' | 'audio' | 'file' | 'link' | 'note';
export type DeliveryStatus = 'sent' | 'delivered' | 'read';
export type FilterId = 'all' | 'unread' | 'drafts';

export interface Character {
  id: string;
  name: string;
  role: 'me' | 'contact';
  initials: string;
  hue: number;
  hue2: number;
  note?: string;
}

export interface Reaction {
  emoji: string;
  by: string;
}

export interface MediaInfo {
  src?: string;
  alt?: string;
  duration?: string;
  fileName?: string;
  fileSize?: string;
  waveform?: number[];
}

export interface LinkInfo {
  domain: string;
  title: string;
  description: string;
}

export interface Message {
  id: string;
  conversationId: string;
  authorId: string;
  kind: MessageKind;
  text?: string;
  caption?: string;
  media?: MediaInfo;
  link?: LinkInfo;
  replyToId?: string;
  reactions: Reaction[];
  at: number;
  status: DeliveryStatus;
}

export interface Conversation {
  id: string;
  title: string;
  scene: string;
  project: string;
  participants: string[];
  pinned?: boolean;
  unread?: number;
  updatedAt: number;
}

export interface Preferences {
  theme: AppTheme;
  accent: AccentId;
  wallpaper: WallpaperId;
  density: Density;
  font: FontId;
  bubbleScale: number;
  radius: number;
  showInspector: boolean;
  showTimestamps: boolean;
  autoReply: boolean;
}

export interface SceneChatState {
  characters: Character[];
  conversations: Conversation[];
  messages: Message[];
  activeId: string;
  drafts: Record<string, string>;
  replyTo: string | null;
  search: string;
  filter: FilterId;
  prefs: Preferences;
}

export interface NewConversationInput {
  title: string;
  scene: string;
  contactName: string;
  contactInitials: string;
  hue: number;
}

export const ACCENTS: { id: AccentId; label: string; swatch: string; paper: boolean }[] = [
  { id: 'or', label: 'Or cinéma', swatch: '#e9b872', paper: false },
  { id: 'menthe', label: 'Menthe studio', swatch: '#6fe3cf', paper: false },
  { id: 'rose', label: 'Rose pellicule', swatch: '#f18bab', paper: false },
  { id: 'ciel', label: 'Bleu projecteur', swatch: '#7fb8ff', paper: false },
  { id: 'ambre', label: 'Ambre brûlé', swatch: '#f08a4b', paper: true },
];

export const WALLPAPERS: { id: WallpaperId; label: string }[] = [
  { id: 'studios', label: 'Studios' },
  { id: 'noir', label: 'Noir & or' },
  { id: 'belleville', label: 'Belleville' },
  { id: 'aurore', label: 'Aurore' },
  { id: 'papier', label: 'Papier' },
];

export const DENSITIES: { id: Density; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'confort', label: 'Confort' },
  { id: 'ample', label: 'Ample' },
];

export const FONTS: { id: FontId; label: string; hint: string }[] = [
  { id: 'editorial', label: 'Éditorial', hint: 'Grotesk + Inter' },
  { id: 'classique', label: 'Classique', hint: 'Serif de cinéma' },
  { id: 'technique', label: 'Technique', hint: 'Mono de plateau' },
];

export const REACTION_PALETTE = ['❤️', '😂', '🔥', '👏', '😮', '🥲', '🎬', '✨'] as const;

export const SIMULATION_LABEL = 'SIMULATION FICTIVE';
export const SIMULATION_LONG = 'SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE';
export const EXPORT_WATERMARK = 'SIMULATION FICTIVE — MAQUETTE NON OFFICIELLE · SceneChat Studio';
