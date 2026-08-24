export interface Room {
  id: string;
  slug: string;
  name: string;
  emoji: string;
  description: string;
  accent: string;
}

export const ROOMS: Room[] = [
  {
    id: 'heavy',
    slug: 'heavy',
    name: 'Feeling Heavy',
    emoji: '🌧',
    description: 'For the weight you cannot name yet.',
    accent: 'sad',
  },
  {
    id: 'rant',
    slug: 'rant',
    name: 'Need to Rant',
    emoji: '🔥',
    description: 'A safe place to let it out.',
    accent: 'angry',
  },
  {
    id: 'heartbroken',
    slug: 'heartbroken',
    name: 'Heartbroken',
    emoji: '💔',
    description: 'For grief, endings, and slow healing.',
    accent: 'heartbroken',
  },
  {
    id: 'overwhelmed',
    slug: 'overwhelmed',
    name: 'Overwhelmed',
    emoji: '😰',
    description: 'Too much, all at once.',
    accent: 'overwhelmed',
  },
  {
    id: 'lonely',
    slug: 'lonely',
    name: 'Lonely',
    emoji: '😶',
    description: 'When nobody seems to be around.',
    accent: 'lonely',
  },
  {
    id: 'wins',
    slug: 'wins',
    name: 'Small Wins',
    emoji: '🌱',
    description: 'Tiny victories worth noticing.',
    accent: 'hopeful',
  },
  {
    id: 'good',
    slug: 'good',
    name: 'Good Things',
    emoji: '☀️',
    description: 'Moments of warmth and gratitude.',
    accent: 'happy',
  },
  {
    id: 'perspective',
    slug: 'perspective',
    name: 'Need Perspective',
    emoji: '❓',
    description: 'When you cannot see the whole picture.',
    accent: 'confused',
  },
  {
    id: 'cant_tell',
    slug: 'cant-tell',
    name: "Something I Can't Tell Anyone",
    emoji: '🤐',
    description: 'For secrets that need somewhere to land.',
    accent: 'calm',
  },
];
