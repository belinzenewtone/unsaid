import { useMutation, useQuery } from '@tanstack/react-query';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EMOTIONS, EMOTION_META, type Emotion } from '@unsaid/types/emotions';
import { getClient } from '@/lib/api';
import { useState } from 'react';

export default function MatchScreen() {
  const [emotion, setEmotion] = useState<Emotion>('overwhelmed');
  const status = useQuery({ queryKey: ['match'], queryFn: () => getClient().matchStatus(), refetchInterval: 4000 });
  const request = useMutation({ mutationFn: () => getClient().requestMatch({ emotion, conversationPreference: 'either', language: 'en' }) });

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="px-4 pt-3 pb-2">
        <Text className="text-2xl font-semibold text-text">Match</Text>
        <Text className="mt-1 text-muted">Find someone feeling something similar.</Text>
      </View>

      {status.data?.status === 'matched' ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-2xl font-semibold text-center">You found someone who is here too.</Text>
          <Text className="mt-2 text-center text-muted">{status.data.match?.partner.displayName}</Text>
        </View>
      ) : status.data?.status === 'queued' ? (
        <View className="flex-1 items-center justify-center">
          <View className="h-28 w-28 items-center justify-center rounded-full border border-border bg-white">
            <View className="h-14 w-14 animate-pulse rounded-full bg-sad/30" />
          </View>
          <Text className="mt-6 text-lg font-semibold">Finding someone who understands</Text>
        </View>
      ) : (
        <View className="px-4">
          <View className="flex-row flex-wrap gap-2">
            {EMOTIONS.slice(0, 9).map((e) => {
              const m = EMOTION_META[e];
              const active = emotion === e;
              return (
                <Pressable
                  key={e}
                  onPress={() => setEmotion(e)}
                  className={`min-w-[44%] flex-1 flex-row items-center gap-2 rounded-2xl border px-4 py-3 ${active ? 'border-text bg-text' : 'border-border bg-white'}`}
                >
                  <Text className="text-xl">{m.emoji}</Text>
                  <Text className={active ? 'text-white' : 'text-text'}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={() => request.mutate()}
            disabled={request.isPending}
            className="mt-6 h-12 items-center justify-center rounded-2xl bg-text"
          >
            {request.isPending ? <ActivityIndicator color="#fff" /> : <Text className="font-medium text-white">Find someone</Text>}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}
