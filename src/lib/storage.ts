import type { SceneChatState } from '../types';
import { initialState } from '../data/seed';

export const STORAGE_KEY = 'scenechat-studio:v3.1.0';

type Persisted = Pick<SceneChatState, 'messages' | 'activeId' | 'drafts' | 'prefs' | 'characters'> & {
  conversations?: SceneChatState['conversations'];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export const loadState = (storage: Storage | undefined = globalThis.localStorage): SceneChatState => {
  if (!storage) return initialState;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return initialState;
    const data = parsed as unknown as Partial<Persisted>;

    const conversations = Array.isArray(data.conversations) && data.conversations.length
      ? data.conversations
      : initialState.conversations;
    const activeId = conversations.some((conversation) => conversation.id === data.activeId)
      ? (data.activeId as string)
      : conversations[0].id;

    return {
      ...initialState,
      characters: Array.isArray(data.characters) && data.characters.length ? data.characters : initialState.characters,
      conversations,
      messages: Array.isArray(data.messages) ? data.messages : initialState.messages,
      activeId,
      drafts: isRecord(data.drafts) ? (data.drafts as Record<string, string>) : {},
      prefs: { ...initialState.prefs, ...(isRecord(data.prefs) ? data.prefs : {}) },
      replyTo: null,
      search: '',
      filter: 'all',
    };
  } catch {
    return initialState;
  }
};

export const saveState = (state: SceneChatState, storage: Storage | undefined = globalThis.localStorage) => {
  if (!storage) return;
  try {
    const persisted: Persisted = {
      characters: state.characters,
      conversations: state.conversations,
      messages: state.messages,
      activeId: state.activeId,
      drafts: state.drafts,
      prefs: state.prefs,
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Storage can be unavailable (private mode, quota). The studio keeps working in memory.
  }
};
