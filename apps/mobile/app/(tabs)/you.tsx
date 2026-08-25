import { View, Text, Pressable, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getClient, clearTokens } from '@/lib/api';
import { router } from 'expo-router';

export default function YouScreen() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: () => getClient().me() });

  async function handleLogout() {
    try {
      await getClient().logout();
    } catch {
      // Backend logout failing should not block local sign-out.
    }
    await clearTokens();
    qc.clear();
    router.replace('/login');
  }

  function confirmLogout() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: handleLogout },
    ]);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
        <Text style={{ fontSize: 24, fontWeight: '600', color: '#1F1B16' }}>You</Text>
      </View>

      {/* Identity card */}
      <View style={{
        marginHorizontal: 16, marginTop: 16, borderRadius: 16,
        borderWidth: 1, borderColor: '#E7E1D5', backgroundColor: '#fff', padding: 20,
      }}>
        <Text style={{ fontSize: 11, color: '#8E8775', textTransform: 'uppercase', letterSpacing: 1 }}>
          Anonymous identity
        </Text>
        {me.isLoading ? (
          <ActivityIndicator color="#6B655A" style={{ marginTop: 12 }} />
        ) : (
          <>
            <View style={{
              marginTop: 12, width: 52, height: 52, borderRadius: 26,
              backgroundColor: '#3F4A4F', alignItems: 'center', justifyContent: 'center',
            }}>
              <Text style={{ color: '#FAF7F2', fontSize: 18, fontWeight: '600' }}>
                {(me.data?.identity.displayName ?? 'U').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <Text style={{ marginTop: 10, fontSize: 20, fontWeight: '600', color: '#1F1B16' }}>
              {me.data?.identity.displayName ?? '—'}
            </Text>
            <Text style={{ marginTop: 4, fontSize: 13, color: '#6B655A' }}>
              Your real identity is never shown publicly.
            </Text>
          </>
        )}
      </View>

      {/* Privacy list */}
      <View style={{
        marginHorizontal: 16, marginTop: 12, borderRadius: 16,
        borderWidth: 1, borderColor: '#E7E1D5', backgroundColor: '#fff', padding: 20,
      }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: '#1F1B16', marginBottom: 12 }}>Privacy</Text>
        {[
          'Your email is never shown publicly.',
          'Your journal is private and only visible to you.',
          'All connections happen through public replies — no private messages.',
        ].map((line) => (
          <View key={line} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <Text style={{ color: '#7aaa84', fontSize: 14 }}>✓</Text>
            <Text style={{ flex: 1, fontSize: 13, color: '#6B655A', lineHeight: 20 }}>{line}</Text>
          </View>
        ))}
      </View>

      {/* Sign out */}
      <Pressable
        onPress={confirmLogout}
        style={{
          marginHorizontal: 16, marginTop: 16, height: 48,
          alignItems: 'center', justifyContent: 'center',
          borderRadius: 14, borderWidth: 1, borderColor: '#E7E1D5', backgroundColor: '#fff',
        }}
      >
        <Text style={{ fontSize: 15, color: '#A85A55', fontWeight: '500' }}>Sign out</Text>
      </Pressable>
    </SafeAreaView>
  );
}
