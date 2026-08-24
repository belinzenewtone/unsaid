import { View, Text, Pressable } from 'react-native';
import type { PostDto } from '@unsaid/types/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { useRouter } from 'expo-router';
import { REACTION_META, type ReactionType } from '@unsaid/types/reactions';
import { formatRelative } from '@/lib/utils';

export function PostCard({ post }: { post: PostDto }) {
  const router = useRouter();
  const qc = useQueryClient();
  const react = useMutation({
    mutationFn: (type: ReactionType) => getClient().toggleReaction(post.id, type),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['posts'] }),
  });
  return (
    <Pressable onPress={() => router.push(`/post/${post.id}`)} className="rounded-[20px] border border-border bg-white p-4">
      <View className="flex-row items-center">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-brand">
          <Text className="text-[12px] font-semibold text-white">{post.identity.displayName.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-[14px] font-semibold text-text">{post.identity.displayName}</Text>
          <Text className="text-[12px] text-muted">{formatRelative(post.createdAt)}</Text>
        </View>
      </View>
      <Text className="mt-3 text-[15px] leading-relaxed text-text">{post.content}</Text>
      <View className="mt-3 flex-row flex-wrap gap-1.5">
        {(Object.keys(REACTION_META) as ReactionType[]).map((rt) => {
          const r = REACTION_META[rt];
          const count = post.reactionCounts[rt] ?? 0;
          return (
            <Pressable
              key={rt}
              onPress={() => react.mutate(rt)}
              className={`flex-row items-center rounded-full border px-2.5 py-1 ${post.viewerReactions.includes(rt) ? 'border-text bg-text/5' : 'border-border'}`}
            >
              <Text className="mr-1">{r.emoji}</Text>
              {count > 0 && <Text className="text-[12px] text-muted">{count}</Text>}
            </Pressable>
          );
        })}
      </View>
    </Pressable>
  );
}
