import { useQuery } from '@tanstack/react-query';
import { View, Text, FlatList, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { PostCard } from '@/components/post-card';
import { useState } from 'react';
import { EMOTIONS, EMOTION_META, type Emotion } from '@unsaid/types/emotions';

export default function ExploreScreen() {
  const [emotion, setEmotion] = useState<Emotion | 'all'>('all');
  const q = useQuery({
    queryKey: ['explore', emotion],
    queryFn: () => getClient().listPosts({ emotion: emotion === 'all' ? undefined : emotion, feed: 'supported', limit: 30 }),
  });
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="px-4 pt-3 pb-2">
        <Text className="text-2xl font-semibold text-text">Explore</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 py-2">
        <Pressable onPress={() => setEmotion('all')} className={`mr-2 rounded-full border px-3 py-1.5 ${emotion === 'all' ? 'border-text bg-text' : 'border-border bg-white'}`}>
          <Text className={emotion === 'all' ? 'text-white' : 'text-muted'}>All feelings</Text>
        </Pressable>
        {EMOTIONS.map((e) => {
          const m = EMOTION_META[e];
          return (
            <Pressable key={e} onPress={() => setEmotion(e)} className={`mr-2 flex-row items-center rounded-full border px-3 py-1.5 ${emotion === e ? 'border-text bg-text' : 'border-border bg-white'}`}>
              <Text className="mr-1">{m.emoji}</Text>
              <Text className={emotion === e ? 'text-white' : 'text-muted'}>{m.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <FlatList
        data={q.data?.items ?? []}
        keyExtractor={(it) => it.id}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        ItemSeparatorComponent={() => <View className="h-3" />}
      />
    </SafeAreaView>
  );
}
