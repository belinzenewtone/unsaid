export const REACTION_TYPES = [
  'hear_you',
  'not_alone',
  'sending_strength',
  'felt_this_too',
  'gave_hope',
] as const;

export type ReactionType = (typeof REACTION_TYPES)[number];

export interface ReactionMeta {
  id: ReactionType;
  label: string;
  emoji: string;
}

export const REACTION_META: Record<ReactionType, ReactionMeta> = {
  hear_you: { id: 'hear_you', label: 'I hear you', emoji: '🫂' },
  not_alone: { id: 'not_alone', label: "You're not alone", emoji: '💙' },
  sending_strength: { id: 'sending_strength', label: 'Sending strength', emoji: '🌱' },
  felt_this_too: { id: 'felt_this_too', label: "I've felt this too", emoji: '🕯️' },
  gave_hope: { id: 'gave_hope', label: 'This gave me hope', emoji: '☀️' },
};
