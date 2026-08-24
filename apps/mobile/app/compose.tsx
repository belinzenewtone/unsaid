import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';
import { getClient, persistTokens, clearTokens } from '@/lib/api';
import { router } from 'expo-router';

export default function ComposeScreen() {
  const [content, setContent] = useState('');
  const [emotion, setEmotion] = useState('sad');
  const create = useMutation({
    mutationFn: () => getClient().createPost({ content, emotion, visibility: 'public' }),
    onSuccess: () => {
      setContent('');
      router.back();
    },
    onError: (e) => Alert.alert('Could not post', e instanceof Error ? e.message : 'Try again.'),
  });
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-4 pt-4">
        <Text className="text-[12px] uppercase tracking-widest text-muted">Will appear as</Text>
        <Text className="mt-1 text-lg font-semibold">🌙 You</Text>
        <TextInput
          className="mt-4 min-h-[160px] rounded-2xl border border-border bg-white p-4 text-[15px]"
          placeholder="What is weighing on you?"
          multiline
          value={content}
          onChangeText={setContent}
          maxLength={2000}
        />
        <Text className="mt-1 text-right text-[12px] text-muted">{content.length}/2000</Text>
        <Pressable
          onPress={() => create.mutate()}
          disabled={!content.trim() || create.isPending}
          className="mt-4 h-12 items-center justify-center rounded-2xl bg-text"
        >
          {create.isPending ? <ActivityIndicator color="#fff" /> : <Text className="font-medium text-white">Release it</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
