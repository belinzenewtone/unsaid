import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { PostCard } from '@/components/post-card';
import { formatRelative } from '@/lib/utils';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [draft, setDraft] = useState('');

  const post = useQuery({
    queryKey: ['post', id],
    queryFn: () => getClient().getPost(id),
    enabled: !!id,
  });
  const replies = useQuery({
    queryKey: ['replies', id],
    queryFn: () => getClient().listReplies(id),
    enabled: !!id,
  });

  const reply = useMutation({
    mutationFn: () => getClient().createReply(id, { content: draft.trim() }),
    onSuccess: () => {
      setDraft('');
      qc.invalidateQueries({ queryKey: ['replies', id] });
      qc.invalidateQueries({ queryKey: ['post', id] });
    },
    onError: (e) => Alert.alert('Could not send reply', e instanceof Error ? e.message : 'Try again.'),
  });

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <FlatList
          data={replies.data ?? []}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          ListHeaderComponent={
            post.data ? (
              <View style={{ marginBottom: 16 }}>
                <PostCard post={post.data} />
                <Text style={{ marginTop: 16, fontSize: 13, fontWeight: '600', color: '#6B655A', textTransform: 'uppercase', letterSpacing: 1 }}>
                  {replies.data?.length ?? 0} {(replies.data?.length ?? 0) === 1 ? 'response' : 'responses'}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            replies.isLoading ? (
              <ActivityIndicator color="#6B655A" style={{ marginTop: 16 }} />
            ) : (
              <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                <Text style={{ fontSize: 14, color: '#8E8775' }}>Be the first to respond.</Text>
                <Text style={{ fontSize: 13, color: '#8E8775', marginTop: 4 }}>A short, kind note is often enough.</Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <View style={{
              borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 16,
              backgroundColor: '#fff', padding: 14,
            }}>
              <Text style={{ fontSize: 12, color: '#8E8775', marginBottom: 4 }}>
                {item.identity.displayName} · {formatRelative(item.createdAt)}
              </Text>
              <Text style={{ fontSize: 15, color: '#1F1B16', lineHeight: 22 }}>{item.content}</Text>
            </View>
          )}
        />

        {/* Reply composer */}
        <View style={{
          borderTopWidth: 1, borderTopColor: '#E7E1D5',
          padding: 12, backgroundColor: '#FAF7F2',
        }}>
          <Text style={{ fontSize: 11, color: '#8E8775', marginBottom: 6 }}>
            Replying anonymously — visible to the community
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Say something kind…"
              multiline
              maxLength={1000}
              style={{
                flex: 1, minHeight: 44, maxHeight: 120,
                borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 12,
                paddingHorizontal: 12, paddingVertical: 10,
                fontSize: 15, color: '#1F1B16', backgroundColor: '#fff',
              }}
            />
            <Pressable
              onPress={() => reply.mutate()}
              disabled={!draft.trim() || reply.isPending}
              style={{
                height: 44, paddingHorizontal: 16, borderRadius: 12,
                backgroundColor: '#1F1B16', alignItems: 'center', justifyContent: 'center',
                opacity: !draft.trim() || reply.isPending ? 0.4 : 1,
              }}
            >
              {reply.isPending
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={{ color: '#fff', fontWeight: '600' }}>Send</Text>}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
