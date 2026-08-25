import '../global.css';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, ActivityIndicator } from 'react-native';
import { loadTokens } from '@/lib/api';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    loadTokens().then((hasTokens) => {
      setAuthed(hasTokens);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    const inAuthGroup = segments[0] === 'login' || segments[0] === 'signup';
    if (!authed && !inAuthGroup) {
      router.replace('/login');
    } else if (authed && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [ready, authed, segments]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF7F2' }}>
        <ActivityIndicator color="#3F4A4F" />
      </View>
    );
  }

  return <>{children}</>;
}

export { queryClient };

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <AuthGate>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: '#FAF7F2' },
              headerTitleStyle: { fontWeight: '600' },
              contentStyle: { backgroundColor: '#FAF7F2' },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="signup" options={{ headerShown: false }} />
            <Stack.Screen name="compose" options={{ title: 'Share', presentation: 'modal' }} />
            <Stack.Screen name="post/[id]" options={{ title: '' }} />
          </Stack>
        </AuthGate>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
