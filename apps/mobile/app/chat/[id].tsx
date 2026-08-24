import { useState } from 'react';
import { View, Text, TextInput, Pressable, FlatList } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { formatRelative } from '@/lib/utils';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [draft, setDraft] = useState('');
  const detail = useQuery({ queryKey: ['conversation', id], queryFn: () => getClient().getConversation(id) });
  const send = useMutation({ mutationFn: () => getClient().sendMessage(id, { content: draft }), onSuccess: () => setDraft('') });
  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        data={detail.data?.messages ?? []}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <View className="mb-2 rounded-2xl border border-border bg-white px-3 py-2">
            <Text className="text-[15px] text-text">{item.content}</Text>
            <Text className="mt-1 text-[10px] text-muted">{formatRelative(item.createdAt)}</Text>
          </View>
        )}
      />
      <View className="flex-row items-end gap-2 border-t border-border p-3">
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Write something…"
          className="min-h-[44px] flex-1 rounded-xl border border-border bg-white px-3 py-2"
          multiline
        />
        <Pressable
          onPress={() => send.mutate()}
          disabled={!draft.trim() || send.isPending}
          className="h-11 items-center justify-center rounded-xl bg-text px-4"
        >
          <Text className="font-medium text-white">Send</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
