import { useQuery } from '@tanstack/react-query';
import { View, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { PostCard } from '@/components/post-card';
import { useQueryClient } from '@tanstack/react-query';
import { FlatList } from 'react-native';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ['post', id], queryFn: () => getClient().getPost(id) });
  const replies = useQuery({ queryKey: ['replies', id], queryFn: () => getClient().listReplies(id) });
  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        data={replies.data ?? []}
        keyExtractor={(it) => it.id}
        ListHeaderComponent={q.data ? <PostCard post={q.data} /> : null}
        renderItem={({ item }) => (
          <View className="px-4 py-2">
            <Text className="text-[12px] text-muted">{item.identity.displayName}</Text>
            <Text className="mt-1 text-[15px] text-text">{item.content}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
