import type { Conversation, Message } from '../types';

const lines: Record<string, string[]> = {
  metro: [
    'Je note. On garde le silence, alors — et on laisse la rame partir sur le noir.',
    'Ça marche pour moi. Je prépare la version étalonnée pour demain matin.',
    'Vu. Je bloque le quai à 22 h 30 pour poser les lumières tranquillement.',
  ],
  belleville: [
    'Je monte avec le boîtier à 4 h 45. Si le ciel est dégagé, on tient la scène en une prise.',
    'Parfait. Je prends la longue focale, on gardera la ville floue derrière.',
    'Je t’envoie les repérages dès que je redescends.',
  ],
  appel: [
    'C’est ça. Plus on entend le souffle, moins on a besoin de montrer le visage.',
    'Je garde la réplique telle quelle. Le silence fera le travail.',
  ],
  studio: [
    'Reçu. Je préviens la régie et je décale le plan de deux minutes.',
    'Les feuilles sont imprimées, je les pose près du moniteur.',
  ],
};

const genericLines = [
  'C’est noté. On garde ça pour la prochaine répétition.',
  'Très juste. Je le couche sur la feuille de service.',
];

export interface ScriptedReply {
  authorId: string;
  text: string;
}

export const scriptedReply = (
  conversation: Conversation,
  messages: Message[],
  characters: { id: string; role: 'me' | 'contact'; name: string }[],
): ScriptedReply | null => {
  const contact = conversation.participants
    .map((id) => characters.find((character) => character.id === id))
    .find((character) => character && character.role === 'contact');
  if (!contact) return null;

  const conversationMessages = messages.filter((message) => message.conversationId === conversation.id);
  const outgoingCount = conversationMessages.filter((message) => message.authorId === 'camille').length;
  const pool = lines[conversation.id] ?? genericLines;
  const text = pool[outgoingCount % pool.length];
  return { authorId: contact.id, text };
};
