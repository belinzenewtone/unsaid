export const EMOTIONS = [
  'sad',
  'lonely',
  'anxious',
  'angry',
  'overwhelmed',
  'heartbroken',
  'confused',
  'hopeful',
  'happy',
  'grateful',
  'proud',
  'calm',
  'excited',
  'numb',
] as const;

export type Emotion = (typeof EMOTIONS)[number];

export interface EmotionMeta {
  id: Emotion;
  label: string;
  emoji: string;
  accent: string;
}

export const EMOTION_META: Record<Emotion, EmotionMeta> = {
  sad: { id: 'sad', label: 'Sad', emoji: '😔', accent: 'sad' },
  lonely: { id: 'lonely', label: 'Lonely', emoji: '😶', accent: 'lonely' },
  anxious: { id: 'anxious', label: 'Anxious', emoji: '😰', accent: 'anxious' },
  angry: { id: 'angry', label: 'Angry', emoji: '😡', accent: 'angry' },
  overwhelmed: { id: 'overwhelmed', label: 'Overwhelmed', emoji: '🌀', accent: 'overwhelmed' },
  heartbroken: { id: 'heartbroken', label: 'Heartbroken', emoji: '💔', accent: 'heartbroken' },
  confused: { id: 'confused', label: 'Confused', emoji: '❓', accent: 'confused' },
  hopeful: { id: 'hopeful', label: 'Hopeful', emoji: '🌱', accent: 'hopeful' },
  happy: { id: 'happy', label: 'Happy', emoji: '☀️', accent: 'happy' },
  grateful: { id: 'grateful', label: 'Grateful', emoji: '🙏', accent: 'grateful' },
  proud: { id: 'proud', label: 'Proud', emoji: '✨', accent: 'proud' },
  calm: { id: 'calm', label: 'Calm', emoji: '🌙', accent: 'calm' },
  excited: { id: 'excited', label: 'Excited', emoji: '🌟', accent: 'excited' },
  numb: { id: 'numb', label: 'Numb', emoji: '🌫️', accent: 'numb' },
};
