import { useQuery } from '@tanstack/react-query';
import { View, Text, FlatList, Pressable, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { PostCard } from '@/components/post-card';
import { useState } from 'react';
import { EMOTIONS, EMOTION_META, type Emotion } from '@unsaid/types/emotions';

export default function ExploreScreen() {
  const [emotion, setEmotion] = useState<Emotion | 'all'>('all');
  const q = useQuery({
    queryKey: ['explore', emotion],
    queryFn: () =>
      getClient().listPosts({ emotion: emotion === 'all' ? undefined : emotion, feed: 'supported', limit: 30 }),
  });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#1F1B16' }}>Explore</Text>
      </View>

      {/* Emotion filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
      >
        <Pressable
          onPress={() => setEmotion('all')}
          style={{
            borderRadius: 20, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7,
            borderColor: emotion === 'all' ? '#1F1B16' : '#E7E1D5',
            backgroundColor: emotion === 'all' ? '#1F1B16' : '#fff',
          }}
        >
          <Text style={{ fontSize: 13, color: emotion === 'all' ? '#FAF7F2' : '#6B655A', fontWeight: emotion === 'all' ? '600' : '400' }}>
            All feelings
          </Text>
        </Pressable>
        {EMOTIONS.map((e) => {
          const m = EMOTION_META[e];
          const active = emotion === e;
          return (
            <Pressable
              key={e}
              onPress={() => setEmotion(e)}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 4,
                borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7,
                borderColor: active ? '#1F1B16' : '#E7E1D5',
                backgroundColor: active ? '#1F1B16' : '#fff',
              }}
            >
              <Text style={{ fontSize: 14 }}>{m.emoji}</Text>
              <Text style={{ fontSize: 13, color: active ? '#FAF7F2' : '#6B655A', fontWeight: active ? '600' : '400' }}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={q.data?.items ?? []}
        keyExtractor={(it) => it.id}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={
          <RefreshControl refreshing={q.isFetching && !q.isLoading} onRefresh={() => q.refetch()} tintColor="#6B655A" />
        }
        ListEmptyComponent={
          q.isLoading ? (
            <ActivityIndicator color="#6B655A" style={{ marginTop: 32 }} />
          ) : (
            <View style={{ alignItems: 'center', paddingTop: 32 }}>
              <Text style={{ fontSize: 14, color: '#8E8775' }}>Nothing here yet.</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
