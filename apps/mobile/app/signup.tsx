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

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    if (!email.trim() || !password || !accepted) return;
    if (password.length < 10) {
      Alert.alert('Password too short', 'Use at least 10 characters.');
      return;
    }
    setLoading(true);
    try {
      const auth = await getClient().signup({
        email: email.trim().toLowerCase(),
        password,
        acceptTerms: true,
      });
      await persistTokens(auth.accessToken, auth.refreshToken);
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Could not create account', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const ready = !!email.trim() && password.length >= 10 && accepted;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 64, paddingBottom: 32 }}>
            <Text style={{ fontSize: 28, fontWeight: '600', color: '#1F1B16' }}>Create account</Text>
            <Text style={{ marginTop: 8, fontSize: 15, color: '#6B655A' }}>
              You&apos;ll get a private account and an anonymous public identity.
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
                <Text style={{ fontSize: 13, fontWeight: '500', color: '#1F1B16', marginBottom: 6 }}>
                  Password{' '}
                  <Text style={{ fontWeight: '400', color: '#8E8775' }}>(at least 10 characters)</Text>
                </Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Choose a strong password"
                  secureTextEntry
                  autoComplete="new-password"
                  style={{
                    height: 48, borderWidth: 1, borderColor: '#E7E1D5', borderRadius: 12,
                    paddingHorizontal: 14, fontSize: 15, color: '#1F1B16', backgroundColor: '#fff',
                  }}
                />
              </View>
            </View>

            {/* Terms — must NOT be pre-checked (GDPR Art. 7) */}
            <Pressable
              onPress={() => setAccepted((v) => !v)}
              style={{ marginTop: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
            >
              <View style={{
                marginTop: 2, width: 20, height: 20, borderRadius: 4,
                borderWidth: 1.5, borderColor: accepted ? '#1F1B16' : '#D6CFBF',
                backgroundColor: accepted ? '#1F1B16' : '#fff',
                alignItems: 'center', justifyContent: 'center',
              }}>
                {accepted && <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>✓</Text>}
              </View>
              <Text style={{ flex: 1, fontSize: 13, color: '#6B655A', lineHeight: 20 }}>
                I have read and accept the terms of service and privacy policy.
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSignup}
              disabled={loading || !ready}
              style={{
                marginTop: 24, height: 52, alignItems: 'center', justifyContent: 'center',
                borderRadius: 16, backgroundColor: '#1F1B16',
                opacity: loading || !ready ? 0.5 : 1,
              }}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Create account</Text>}
            </Pressable>

            <View style={{ marginTop: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 14, color: '#6B655A' }}>
                Already have an account?{' '}
                <Link href="/login" style={{ color: '#1F1B16', textDecorationLine: 'underline' }}>
                  Sign in
                </Link>
              </Text>
            </View>

            <Text style={{ marginTop: 24, textAlign: 'center', fontSize: 12, color: '#8E8775' }}>
              🛡 Your email is never shown publicly.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
