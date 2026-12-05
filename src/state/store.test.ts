import { describe, expect, it } from 'vitest';
import type { Message, SceneChatState } from '../types';
import { initialState } from '../data/seed';
import { reducer, selectVisibleConversations } from './store';

const base = (): SceneChatState => JSON.parse(JSON.stringify(initialState)) as SceneChatState;

const sentMessage = (overrides: Partial<Message> = {}): Message => ({
  id: 'msg_test',
  conversationId: 'metro',
  authorId: 'camille',
  kind: 'text',
  text: 'Une réplique de test.',
  reactions: [],
  at: Date.now() + 5_000,
  status: 'sent',
  ...overrides,
});

describe('scenechat reducer', () => {
  it('sends a message, clears the draft and bumps the conversation', () => {
    const state = { ...base(), drafts: { metro: 'brouillon' }, replyTo: 'm1' };
    const next = reducer(state, { type: 'message/send', message: sentMessage() });

    expect(next.messages).toHaveLength(state.messages.length + 1);
    expect(next.messages.at(-1)?.text).toBe('Une réplique de test.');
    expect(next.drafts.metro).toBe('');
    expect(next.replyTo).toBeNull();
    expect(next.conversations.find((conversation) => conversation.id === 'metro')?.updatedAt).toBeGreaterThan(
      state.conversations.find((conversation) => conversation.id === 'metro')!.updatedAt,
    );
  });

  it('keeps unread counts honest when a reply arrives in another scene', () => {
    const state = base();
    const incoming = sentMessage({ id: 'msg_reply', conversationId: 'belleville', authorId: 'ines', status: 'read' });
    const next = reducer(state, { type: 'message/receive', message: incoming });
    expect(next.conversations.find((conversation) => conversation.id === 'belleville')?.unread).toBe(3);

    const active = reducer(state, { type: 'conversation/select', id: 'belleville' });
    const nextActive = reducer(active, { type: 'message/receive', message: incoming });
    expect(nextActive.conversations.find((conversation) => conversation.id === 'belleville')?.unread).toBe(0);
  });

  it('toggles and replaces reactions by the same author', () => {
    const state = base();
    const added = reducer(state, { type: 'message/reaction', messageId: 'm3', emoji: '❤️', by: 'camille' });
    expect(added.messages.find((message) => message.id === 'm3')?.reactions).toEqual([{ emoji: '❤️', by: 'camille' }]);

    const removed = reducer(added, { type: 'message/reaction', messageId: 'm3', emoji: '❤️', by: 'camille' });
    expect(removed.messages.find((message) => message.id === 'm3')?.reactions).toEqual([]);

    const replaced = reducer(added, { type: 'message/reaction', messageId: 'm3', emoji: '🔥', by: 'camille' });
    expect(replaced.messages.find((message) => message.id === 'm3')?.reactions).toEqual([{ emoji: '🔥', by: 'camille' }]);
  });

  it('marks a scene as read and resets the reply target when selecting it', () => {
    const state = { ...base(), replyTo: 'm2' };
    const next = reducer(state, { type: 'conversation/select', id: 'belleville' });
    expect(next.activeId).toBe('belleville');
    expect(next.replyTo).toBeNull();
    expect(next.conversations.find((conversation) => conversation.id === 'belleville')?.unread).toBe(0);
  });

  it('creates a scene with its fictional character and greeting', () => {
    const state = base();
    const next = reducer(state, {
      type: 'conversation/create',
      conversation: {
        id: 'new_scene',
        title: 'Nouvelle scène',
        scene: 'Scène 01',
        project: 'Test',
        participants: ['camille', 'contact_test'],
        updatedAt: Date.now(),
      },
      character: {
        id: 'contact_test',
        name: 'Lou',
        role: 'contact',
        initials: 'LO',
        hue: 200,
        hue2: 240,
      },
      greeting: {
        id: 'greeting',
        conversationId: 'new_scene',
        authorId: 'contact_test',
        kind: 'text',
        text: 'Bonjour',
        reactions: [],
        at: Date.now(),
        status: 'read',
      },
    });

    expect(next.activeId).toBe('new_scene');
    expect(next.characters.some((character) => character.id === 'contact_test')).toBe(true);
    expect(next.messages.at(-1)?.text).toBe('Bonjour');
  });

  it('updates theme preferences and character identity', () => {
    const state = base();
    const themed = reducer(state, { type: 'prefs/patch', patch: { theme: 'papier', accent: 'menthe' } });
    expect(themed.prefs.theme).toBe('papier');
    expect(themed.prefs.accent).toBe('menthe');
    const renamed = reducer(themed, { type: 'character/update', id: 'noah', patch: { name: 'Noé' } });
    expect(renamed.characters.find((character) => character.id === 'noah')?.name).toBe('Noé');
  });
});

describe('conversation selectors', () => {
  it('searches titles, scenes and message contents', () => {
    const state = { ...base(), search: 'storyboard' };
    const visible = selectVisibleConversations(state);
    expect(visible.map((conversation) => conversation.id)).toEqual(['metro']);
  });

  it('filters unread scenes and drafts', () => {
    const state = base();
    const unread = selectVisibleConversations({ ...state, filter: 'unread' });
    expect(unread.map((conversation) => conversation.id)).toEqual(['belleville']);

    const drafts = selectVisibleConversations({ ...state, filter: 'drafts' });
    expect(drafts.map((conversation) => conversation.id)).toEqual(['belleville']);
  });

  it('keeps pinned conversations on top', () => {
    const state = base();
    const visible = selectVisibleConversations(state);
    expect(visible[0].id).toBe('metro');
    expect(visible[0].pinned).toBe(true);
  });
});
