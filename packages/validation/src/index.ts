import { z } from 'zod';
import { EMOTIONS, REACTION_TYPES } from '@unsaid/types';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(254)
  .email('Please enter a valid email.');

export const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters.')
  .max(200, 'That password is too long.');

export const signupSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the terms to continue.' }),
    }),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Enter your password.'),
  })
  .strict();

export const magicLinkRequestSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const postContentSchema = z
  .string()
  .trim()
  .min(1, 'Write something to share.')
  .max(2000, 'Posts are limited to 2000 characters.');

export const POST_INTENTS = ['support', 'vent', 'perspective'] as const;
export type PostIntent = (typeof POST_INTENTS)[number];

export const createPostSchema = z
  .object({
    content: postContentSchema,
    emotion: z.enum(EMOTIONS),
    roomId: z.string().uuid().nullable().optional(),
    visibility: z.enum(['public', 'rooms']).default('public'),
    intent: z.enum(POST_INTENTS).optional(),
  })
  .strict();

export const updatePostSchema = createPostSchema.partial().strict();

export const createReplySchema = z
  .object({
    content: z.string().trim().min(1).max(1000),
  })
  .strict();

export const reactionSchema = z
  .object({
    reactionType: z.enum(REACTION_TYPES),
  })
  .strict();

export const reportSchema = z
  .object({
    targetType: z.enum(['post', 'reply', 'message', 'identity']),
    targetId: z.string().uuid(),
    reason: z.enum([
      'spam',
      'harassment',
      'hate',
      'self_harm',
      'sexual_content',
      'doxxing',
      'threats',
      'other',
    ]),
    details: z.string().max(500).optional(),
  })
  .strict();

export const blockSchema = z
  .object({
    identityId: z.string().uuid(),
  })
  .strict();

export const matchRequestSchema = z
  .object({
    emotion: z.enum(EMOTIONS),
    conversationPreference: z.enum(['listen', 'talk', 'either']).default('either'),
    language: z.string().length(2).default('en'),
    timezoneBucket: z.string().max(64).optional(),
  })
  .strict();

export const sendMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(2000),
  })
  .strict();

export const journalEntrySchema = z
  .object({
    content: z.string().trim().min(1).max(10000),
    emotion: z.enum(EMOTIONS).nullable().optional(),
  })
  .strict();

export const updateJournalEntrySchema = journalEntrySchema.partial().strict();

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type CreateReplyInput = z.infer<typeof createReplySchema>;
export type ReportInput = z.infer<typeof reportSchema>;
export type BlockInput = z.infer<typeof blockSchema>;
export type MatchRequestInput = z.infer<typeof matchRequestSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type JournalEntryInput = z.infer<typeof journalEntrySchema>;
export type UpdateJournalEntryInput = z.infer<typeof updateJournalEntrySchema>;
