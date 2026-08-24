import { useQuery } from '@tanstack/react-query';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { PostCard } from '@/components/post-card';
import { useState } from 'react';

export default function HomeScreen() {
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const q = useQuery({
    queryKey: ['posts', cursor],
    queryFn: () => getClient().listPosts({ cursor, limit: 20 }),
  });
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="px-4 pt-3 pb-2">
        <Text className="text-[12px] uppercase tracking-widest text-muted">Today</Text>
        <Text className="text-2xl font-semibold text-text">Community</Text>
      </View>
      <FlatList
        data={q.data?.items ?? []}
        keyExtractor={(it) => it.id}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View className="h-3" />}
        refreshControl={
          <RefreshControl refreshing={q.isFetching && !q.isLoading} onRefresh={() => q.refetch()} />
        }
        onEndReached={() => {
          if (q.data?.nextCursor && !q.isFetching) setCursor(q.data.nextCursor);
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          q.isLoading ? null : (
            <View className="items-center pt-16">
              <Text className="text-text">Nothing here yet.</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
