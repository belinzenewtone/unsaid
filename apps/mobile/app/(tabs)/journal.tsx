import { useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getClient } from '@/lib/api';
import { formatRelative } from '@/lib/utils';
import { EMOTIONS, EMOTION_META, type Emotion } from '@unsaid/types/emotions';

export default function JournalScreen() {
  const [content, setContent] = useState('');
  const [emotion, setEmotion] = useState<Emotion | null>(null);
  const qc = useQueryClient();

  const list = useQuery({ queryKey: ['journal'], queryFn: () => getClient().listJournal() });
  const insights = useQuery({ queryKey: ['journal-insights'], queryFn: () => getClient().journalInsights() });

  const create = useMutation({
    mutationFn: () => getClient().createJournalEntry({ content: content.trim(), emotion }),
    onSuccess: () => {
      setContent('');
      setEmotion(null);
      qc.invalidateQueries({ queryKey: ['journal'] });
      qc.invalidateQueries({ queryKey: ['journal-insights'] });
    },
    onError: (e) => Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again.'),
  });

  const del = useMutation({
    mutationFn: (id: string) => getClient().deleteJournalEntry(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['journal'] }),
    onError: (e) => Alert.alert('Could not delete', e instanceof Error ? e.message : 'Try again.'),
  });

  function confirmDelete(id: string) {
    Alert.alert(
      'Delete this entry?',
      'This cannot be undone. The entry will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => del.mutate(id) },
      ],
    );
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <FlatList
          data={list.data ?? []}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListHeaderComponent={
            <View>
              <Text style={{ fontSize: 24, fontWeight: '600', color: '#1F1B16' }}>Journal</Text>
              <Text style={{ marginTop: 4, fontSize: 14, color: '#6B655A', marginBottom: 16 }}>
                A private space that stays yours.
              </Text>

              {/* Insights strip */}
              {insights.data && (insights.data.dominantEmotion || insights.data.entriesThisWeek > 0) && (
                <View style={{
                  flexDirection: 'row', gap: 12, backgroundColor: '#F3EFE8',
                  borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16,
                }}>
                  {insights.data.entriesThisWeek > 0 && (
                    <Text style={{ fontSize: 13, color: '#6B655A' }}>
                      <Text style={{ fontWeight: '600', color: '#1F1B16' }}>{insights.data.entriesThisWeek}</Text>
                      {' '}{insights.data.entriesThisWeek === 1 ? 'entry' : 'entries'} this week
                    </Text>
                  )}
                  {insights.data.dominantEmotion && (
                    <Text style={{ fontSize: 13, color: '#6B655A' }}>
                      Mostly{' '}
                      <Text style={{ fontWeight: '600', color: '#1F1B16' }}>
                        {EMOTION_META[insights.data.dominantEmotion as Emotion]?.label ?? insights.data.dominantEmotion}
                      </Text>
                    </Text>
                  )}
                </View>
              )}

              {/* Compose box */}
              <View style={{
                borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 16,
                backgroundColor: '#fff', padding: 16, marginBottom: 20,
              }}>
                <TextInput
                  value={content}
                  onChangeText={setContent}
                  placeholder="Write whatever is here right now…"
                  multiline
                  maxLength={10000}
                  style={{ minHeight: 100, fontSize: 15, color: '#1F1B16', textAlignVertical: 'top' }}
                />
                {/* Emotion chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                  {EMOTIONS.map((e) => {
                    const m = EMOTION_META[e];
                    const active = emotion === e;
                    return (
                      <Pressable
                        key={e}
                        onPress={() => setEmotion(emotion === e ? null : e)}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 8,
                          borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
                          borderColor: active ? '#1F1B16' : '#E7E1D5',
                          backgroundColor: active ? '#1F1B16' : '#F3EFE8',
                        }}
                      >
                        <Text style={{ fontSize: 13 }}>{m.emoji}</Text>
                        <Text style={{ fontSize: 12, color: active ? '#FAF7F2' : '#6B655A' }}>{m.label}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 12, color: '#8E8775' }}>{content.length}/10000</Text>
                  <Pressable
                    onPress={() => create.mutate()}
                    disabled={!content.trim() || create.isPending}
                    style={{
                      height: 40, paddingHorizontal: 16, borderRadius: 12,
                      backgroundColor: '#1F1B16', alignItems: 'center', justifyContent: 'center',
                      opacity: !content.trim() || create.isPending ? 0.5 : 1,
                    }}
                  >
                    {create.isPending
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text>}
                  </Pressable>
                </View>
              </View>

              <Text style={{ fontSize: 13, fontWeight: '600', color: '#6B655A', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                Entries
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={{
              borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 16,
              backgroundColor: '#fff', padding: 16,
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 12, color: '#8E8775' }}>{formatRelative(item.createdAt)}</Text>
                  {item.emotion && (
                    <Text style={{
                      fontSize: 11, color: '#6B655A', backgroundColor: '#F3EFE8',
                      paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10,
                    }}>
                      {EMOTION_META[item.emotion as Emotion]?.emoji} {item.emotion}
                    </Text>
                  )}
                </View>
                <Pressable onPress={() => confirmDelete(item.id)}>
                  <Text style={{ fontSize: 12, color: '#A85A55' }}>Delete</Text>
                </Pressable>
              </View>
              <Text style={{ fontSize: 15, color: '#1F1B16', lineHeight: 22 }}>{item.content}</Text>
            </View>
          )}
          ListEmptyComponent={
            list.isLoading ? (
              <ActivityIndicator color="#6B655A" style={{ marginTop: 24 }} />
            ) : (
              <View style={{ alignItems: 'center', paddingTop: 24 }}>
                <Text style={{ fontSize: 14, color: '#8E8775' }}>Your journal is empty.</Text>
                <Text style={{ fontSize: 13, color: '#8E8775', marginTop: 4 }}>A small note is enough to start.</Text>
              </View>
            )
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
