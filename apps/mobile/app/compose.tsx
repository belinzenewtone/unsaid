import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { router } from 'expo-router';
import { EMOTIONS, EMOTION_META, type Emotion } from '@unsaid/types/emotions';

export default function ComposeScreen() {
  const [content, setContent] = useState('');
  const [emotion, setEmotion] = useState<Emotion>('sad');
  const qc = useQueryClient();

  const me = useQuery({ queryKey: ['me'], queryFn: () => getClient().me(), staleTime: 60_000 });

  const create = useMutation({
    mutationFn: () => getClient().createPost({ content: content.trim(), emotion, visibility: 'public' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['posts'] });
      setContent('');
      router.back();
    },
    onError: (e) => Alert.alert('Could not post', e instanceof Error ? e.message : 'Try again.'),
  });

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16 }} keyboardShouldPersistTaps="handled">

          {/* Identity pill */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 8,
            backgroundColor: '#F3EFE8', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8,
            marginBottom: 16,
          }}>
            <Text style={{ fontSize: 12, color: '#8E8775', textTransform: 'uppercase', letterSpacing: 1 }}>Will appear as</Text>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#1F1B16' }}>
              🌙 {me.data?.identity.displayName ?? 'You'}
            </Text>
          </View>

          {/* Content input */}
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="What is weighing on you?"
            multiline
            maxLength={2000}
            autoFocus
            style={{
              minHeight: 160, borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 16,
              backgroundColor: '#fff', padding: 16, fontSize: 15, color: '#1F1B16',
              textAlignVertical: 'top',
            }}
          />
          <Text style={{ marginTop: 4, textAlign: 'right', fontSize: 12, color: '#8E8775' }}>
            {content.length}/2000
          </Text>

          {/* Emotion picker */}
          <Text style={{ marginTop: 20, fontSize: 12, color: '#8E8775', textTransform: 'uppercase', letterSpacing: 1 }}>
            How are you feeling?
          </Text>
          <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {EMOTIONS.map((e) => {
              const m = EMOTION_META[e];
              const active = emotion === e;
              return (
                <Pressable
                  key={e}
                  onPress={() => setEmotion(e)}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 4,
                    borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7,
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
          </View>

          <Pressable
            onPress={() => create.mutate()}
            disabled={!content.trim() || create.isPending}
            style={{
              marginTop: 24, height: 52, alignItems: 'center', justifyContent: 'center',
              borderRadius: 16, backgroundColor: '#1F1B16',
              opacity: !content.trim() || create.isPending ? 0.5 : 1,
            }}
          >
            {create.isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Release it</Text>}
          </Pressable>

          <Text style={{ marginTop: 12, textAlign: 'center', fontSize: 12, color: '#8E8775' }}>
            No public name or email will be shown.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
