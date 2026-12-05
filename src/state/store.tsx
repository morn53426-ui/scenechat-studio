import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import type {
  Character,
  Conversation,
  DeliveryStatus,
  FilterId,
  MediaInfo,
  Message,
  MessageKind,
  Preferences,
  SceneChatState,
} from '../types';
import { initialState } from '../data/seed';
import { createId } from '../lib/id';
import { loadState, saveState } from '../lib/storage';
import { scriptedReply } from '../lib/replies';

export type Action =
  | { type: 'conversation/select'; id: string }
  | { type: 'conversation/create'; conversation: Conversation; greeting?: Message; character?: Character }
  | { type: 'conversation/update'; id: string; patch: Partial<Pick<Conversation, 'title' | 'scene' | 'project'>> }
  | { type: 'conversation/pin'; id: string }
  | { type: 'conversation/read'; id: string }
  | { type: 'message/send'; message: Message }
  | { type: 'message/receive'; message: Message }
  | { type: 'message/status'; id: string; status: DeliveryStatus }
  | { type: 'message/reaction'; messageId: string; emoji: string; by: string }
  | { type: 'draft/set'; conversationId: string; value: string }
  | { type: 'reply/set'; messageId: string | null }
  | { type: 'prefs/patch'; patch: Partial<Preferences> }
  | { type: 'character/update'; id: string; patch: Partial<Pick<Character, 'name' | 'initials' | 'hue' | 'hue2'>> }
  | { type: 'search/set'; value: string }
  | { type: 'filter/set'; filter: FilterId }
  | { type: 'state/reset' };

const bumpConversation = (conversations: Conversation[], id: string, unreadDelta = 0) =>
  conversations.map((conversation) =>
    conversation.id === id
      ? {
          ...conversation,
          updatedAt: Date.now(),
          unread: Math.max(0, (conversation.unread ?? 0) + unreadDelta),
        }
      : conversation,
  );

export const reducer = (state: SceneChatState, action: Action): SceneChatState => {
  switch (action.type) {
    case 'conversation/select':
      return {
        ...state,
        activeId: action.id,
        replyTo: null,
        conversations: state.conversations.map((conversation) =>
          conversation.id === action.id ? { ...conversation, unread: 0 } : conversation,
        ),
      };
    case 'conversation/create':
      return {
        ...state,
        characters: action.character ? [...state.characters, action.character] : state.characters,
        conversations: [action.conversation, ...state.conversations],
        messages: action.greeting ? [...state.messages, action.greeting] : state.messages,
        activeId: action.conversation.id,
        replyTo: null,
        filter: 'all',
        search: '',
      };
    case 'conversation/update':
      return {
        ...state,
        conversations: state.conversations.map((conversation) =>
          conversation.id === action.id ? { ...conversation, ...action.patch } : conversation,
        ),
      };
    case 'conversation/pin':
      return {
        ...state,
        conversations: state.conversations.map((conversation) =>
          conversation.id === action.id ? { ...conversation, pinned: !conversation.pinned } : conversation,
        ),
      };
    case 'conversation/read':
      return {
        ...state,
        conversations: state.conversations.map((conversation) =>
          conversation.id === action.id ? { ...conversation, unread: 0 } : conversation,
        ),
      };
    case 'message/send':
      return {
        ...state,
        messages: [...state.messages, action.message],
        conversations: bumpConversation(state.conversations, action.message.conversationId),
        drafts: { ...state.drafts, [action.message.conversationId]: '' },
        replyTo: null,
      };
    case 'message/receive':
      return {
        ...state,
        messages: [...state.messages, action.message],
        conversations: bumpConversation(
          state.conversations,
          action.message.conversationId,
          state.activeId === action.message.conversationId ? 0 : 1,
        ),
      };
    case 'message/status':
      return {
        ...state,
        messages: state.messages.map((message) =>
          message.id === action.id ? { ...message, status: action.status } : message,
        ),
      };
    case 'message/reaction':
      return {
        ...state,
        messages: state.messages.map((message) => {
          if (message.id !== action.messageId) return message;
          const existing = message.reactions.find((reaction) => reaction.by === action.by);
          if (existing?.emoji === action.emoji) {
            return { ...message, reactions: message.reactions.filter((reaction) => reaction.by !== action.by) };
          }
          const withoutUser = message.reactions.filter((reaction) => reaction.by !== action.by);
          return { ...message, reactions: [...withoutUser, { emoji: action.emoji, by: action.by }] };
        }),
      };
    case 'draft/set':
      return { ...state, drafts: { ...state.drafts, [action.conversationId]: action.value } };
    case 'reply/set':
      return { ...state, replyTo: action.messageId };
    case 'prefs/patch':
      return { ...state, prefs: { ...state.prefs, ...action.patch } };
    case 'character/update':
      return {
        ...state,
        characters: state.characters.map((character) =>
          character.id === action.id ? { ...character, ...action.patch } : character,
        ),
      };
    case 'search/set':
      return { ...state, search: action.value };
    case 'filter/set':
      return { ...state, filter: action.filter };
    case 'state/reset':
      return JSON.parse(JSON.stringify(initialState)) as SceneChatState;
    default:
      return state;
  }
};

export const selectVisibleConversations = (state: SceneChatState) => {
  const query = state.search.trim().toLowerCase();
  return state.conversations
    .filter((conversation) => {
      if (state.filter === 'unread' && !conversation.unread) return false;
      if (state.filter === 'drafts' && !state.drafts[conversation.id]?.trim()) return false;
      if (!query) return true;
      const names = conversation.participants
        .map((id) => state.characters.find((character) => character.id === id)?.name ?? '')
        .join(' ');
      const texts = state.messages
        .filter((message) => message.conversationId === conversation.id)
        .map((message) => `${message.text ?? ''} ${message.caption ?? ''}`)
        .join(' ');
      return `${conversation.title} ${conversation.scene} ${conversation.project} ${names} ${texts}`
        .toLowerCase()
        .includes(query);
    })
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);
};

export const conversationMessages = (state: SceneChatState, conversationId: string) =>
  state.messages
    .filter((message) => message.conversationId === conversationId)
    .sort((a, b) => a.at - b.at);

export interface OutgoingPayload {
  kind: MessageKind;
  text?: string;
  caption?: string;
  media?: MediaInfo;
  link?: Message['link'];
  replyToId?: string | null;
}

interface SceneChatApi {
  state: SceneChatState;
  dispatch: Dispatch<Action>;
  send: (payload: OutgoingPayload) => string | null;
  activeConversation: Conversation;
  activeMessages: Message[];
  typingFor: string | null;
  visibleConversations: Conversation[];
  resetDemo: () => void;
}

const SceneChatContext = createContext<SceneChatApi | null>(null);

export const SceneChatProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState());
  const [typingFor, setTypingFor] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  const schedule = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(callback, delay);
    timers.current.push(timer);
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => saveState(state), 220);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.prefs.theme;
    root.dataset.accent = state.prefs.accent;
    root.dataset.wallpaper = state.prefs.wallpaper;
    root.dataset.density = state.prefs.density;
    root.dataset.font = state.prefs.font;
    root.style.setProperty('--bubble-scale', String(state.prefs.bubbleScale));
    root.style.setProperty('--bubble-radius', `${state.prefs.radius}px`);
  }, [state.prefs]);

  const activeConversation = useMemo(
    () => state.conversations.find((conversation) => conversation.id === state.activeId) ?? state.conversations[0],
    [state.conversations, state.activeId],
  );

  const activeMessages = useMemo(
    () => conversationMessages(state, activeConversation.id),
    [state, activeConversation.id],
  );

  const send = useCallback(
    (payload: OutgoingPayload) => {
      if (!activeConversation) return null;
      const author =
        state.characters.find(
          (character) => character.role === 'me' && activeConversation.participants.includes(character.id),
        ) ??
        state.characters.find((character) => activeConversation.participants.includes(character.id)) ??
        state.characters[0];
      if (!author) return null;

      const message: Message = {
        id: createId('msg'),
        conversationId: activeConversation.id,
        authorId: author.id,
        kind: payload.kind,
        text: payload.text,
        caption: payload.caption,
        media: payload.media,
        link: payload.link,
        replyToId: payload.replyToId ?? undefined,
        reactions: [],
        at: Date.now(),
        status: 'sent',
      };

      dispatch({ type: 'message/send', message });
      schedule(() => dispatch({ type: 'message/status', id: message.id, status: 'delivered' }), 650);
      schedule(() => dispatch({ type: 'message/status', id: message.id, status: 'read' }), 1_500);

      if (state.prefs.autoReply) {
        const reply = scriptedReply(activeConversation, [...state.messages, message], state.characters);
        if (reply) {
          schedule(() => setTypingFor(activeConversation.id), 500);
          schedule(() => {
            setTypingFor(null);
            dispatch({
              type: 'message/receive',
              message: {
                id: createId('msg'),
                conversationId: activeConversation.id,
                authorId: reply.authorId,
                kind: 'text',
                text: reply.text,
                reactions: [],
                at: Date.now(),
                status: 'read',
              },
            });
          }, 2_600);
        }
      }

      return message.id;
    },
    [activeConversation, schedule, state.characters, state.messages, state.prefs.autoReply],
  );

  const resetDemo = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    setTypingFor(null);
    dispatch({ type: 'state/reset' });
  }, []);

  const value = useMemo<SceneChatApi>(
    () => ({
      state,
      dispatch,
      send,
      activeConversation,
      activeMessages,
      typingFor,
      visibleConversations: selectVisibleConversations(state),
      resetDemo,
    }),
    [state, send, activeConversation, activeMessages, typingFor, resetDemo],
  );

  return <SceneChatContext.Provider value={value}>{children}</SceneChatContext.Provider>;
};

export const useSceneChat = () => {
  const context = useContext(SceneChatContext);
  if (!context) throw new Error('useSceneChat must be used inside SceneChatProvider');
  return context;
};
