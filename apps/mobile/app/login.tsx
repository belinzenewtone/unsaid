import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Link } from 'expo-router';
import { getClient, persistTokens } from '@/lib/api';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      const auth = await getClient().login({ email: email.trim().toLowerCase(), password });
      await persistTokens(auth.accessToken, auth.refreshToken);
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Could not sign in', e instanceof Error ? e.message : 'Check your email and password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32 }}>
            <Text style={{ fontSize: 28, fontWeight: '600', color: '#1F1B16' }}>Welcome back</Text>
            <Text style={{ marginTop: 8, fontSize: 15, color: '#6B655A' }}>
              Sign in to your anonymous account.
            </Text>

            <View style={{ marginTop: 32, gap: 12 }}>
              <View>
                <Text style={{ fontSize: 13, fontWeight: '500', color: '#1F1B16', marginBottom: 6 }}>Email</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  style={{
                    height: 48, borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 12,
                    paddingHorizontal: 14, fontSize: 15, color: '#1F1B16', backgroundColor: '#fff',
                  }}
                />
              </View>
              <View>
                <Text style={{ fontSize: 13, fontWeight: '500', color: '#1F1B16', marginBottom: 6 }}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Your password"
                  secureTextEntry
                  autoComplete="password"
                  style={{
                    height: 48, borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 12,
                    paddingHorizontal: 14, fontSize: 15, color: '#1F1B16', backgroundColor: '#fff',
                  }}
                />
              </View>
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={loading || !email.trim() || !password}
              style={{
                marginTop: 24, height: 52, alignItems: 'center', justifyContent: 'center',
                borderRadius: 16, backgroundColor: '#1F1B16',
                opacity: loading || !email.trim() || !password ? 0.5 : 1,
              }}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Sign in</Text>}
            </Pressable>

            <View style={{ marginTop: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 14, color: '#6B655A' }}>
                Don&apos;t have an account?{' '}
                <Link href="/signup" style={{ color: '#1F1B16', textDecorationLine: 'underline' }}>
                  Create one
                </Link>
              </Text>
            </View>

            <Text style={{ marginTop: 32, textAlign: 'center', fontSize: 12, color: '#8E8775' }}>
              Your email is never shown publicly.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
