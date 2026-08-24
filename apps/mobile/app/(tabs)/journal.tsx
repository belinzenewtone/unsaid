import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { View, Text, TextInput, Pressable, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { useState } from 'react';
import { formatRelative } from '@/lib/utils';

export default function JournalScreen() {
  const [content, setContent] = useState('');
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['journal'], queryFn: () => getClient().listJournal() });
  const create = useMutation({
    mutationFn: () => getClient().createJournalEntry({ content }),
    onSuccess: () => {
      setContent('');
      qc.invalidateQueries({ queryKey: ['journal'] });
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => getClient().deleteJournalEntry(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['journal'] }),
  });
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="px-4 pt-3 pb-2">
        <Text className="text-2xl font-semibold text-text">Journal</Text>
        <Text className="mt-1 text-muted">A private space that stays yours.</Text>
      </View>
      <View className="mx-4 rounded-2xl border border-border bg-white p-4">
        <TextInput
          value={content}
          onChangeText={setContent}
          placeholder="Write whatever is here right now…"
          multiline
          className="min-h-[100px] text-[15px] text-text"
        />
        <View className="mt-3 flex-row justify-end">
          <Pressable
            onPress={() => create.mutate()}
            disabled={!content.trim() || create.isPending}
            className="h-10 items-center justify-center rounded-xl bg-text px-4"
          >
            <Text className="font-medium text-white">Save</Text>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={list.data ?? []}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 16 }}
        ItemSeparatorComponent={() => <View className="h-3" />}
        renderItem={({ item }) => (
          <View className="rounded-2xl border border-border bg-white p-4">
            <View className="mb-1 flex-row items-center justify-between">
              <Text className="text-[12px] text-muted">{formatRelative(item.createdAt)}</Text>
              <Pressable onPress={() => del.mutate(item.id)}>
                <Text className="text-[12px] text-muted">Delete</Text>
              </Pressable>
            </View>
            <Text className="text-[15px] leading-relaxed text-text">{item.content}</Text>
          </View>
        )}
        ListEmptyComponent={
          !list.isLoading ? (
            <View className="items-center pt-12">
              <Text className="text-muted">Your journal is empty.</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}
