import { useQuery } from '@tanstack/react-query';
import { View, Text, FlatList, RefreshControl, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { PostCard } from '@/components/post-card';
import { useState } from 'react';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const q = useQuery({
    queryKey: ['posts', cursor],
    queryFn: () => getClient().listPosts({ cursor, limit: 20 }),
  });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
        <Text style={{ fontSize: 11, color: '#8E8775', textTransform: 'uppercase', letterSpacing: 1 }}>Today</Text>
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#1F1B16' }}>Community</Text>
        <Text style={{ marginTop: 4, fontSize: 13, color: '#6B655A' }}>
          Share what is on your mind. Reply to let someone know they are not alone.
        </Text>
      </View>

      <FlatList
        data={q.data?.items ?? []}
        keyExtractor={(it) => it.id}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={
          <RefreshControl
            refreshing={q.isFetching && !q.isLoading}
            onRefresh={() => { setCursor(undefined); q.refetch(); }}
            tintColor="#6B655A"
          />
        }
        onEndReached={() => {
          if (q.data?.nextCursor && !q.isFetching) setCursor(q.data.nextCursor);
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          q.isLoading ? (
            <ActivityIndicator color="#6B655A" style={{ marginTop: 48 }} />
          ) : (
            <View style={{ alignItems: 'center', paddingTop: 48 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1F1B16' }}>Nothing here yet.</Text>
              <Text style={{ fontSize: 14, color: '#6B655A', marginTop: 6 }}>Be the first to share something.</Text>
            </View>
          )
        }
      />

      {/* Compose FAB */}
      <Pressable
        onPress={() => router.push('/compose')}
        style={{
          position: 'absolute', bottom: 24, right: 20,
          width: 56, height: 56, borderRadius: 28,
          backgroundColor: '#1F1B16', alignItems: 'center', justifyContent: 'center',
          shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 8,
          elevation: 6,
        }}
        accessibilityLabel="Share what is on your mind"
      >
        <Text style={{ color: '#FAF7F2', fontSize: 26, lineHeight: 30 }}>＋</Text>
      </Pressable>
    </SafeAreaView>
  );
}
