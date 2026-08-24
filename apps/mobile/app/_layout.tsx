import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }));
  return (
    <QueryClientProvider client={client}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#FAF7F2' },
            headerTitleStyle: { fontWeight: '600' },
            contentStyle: { backgroundColor: '#FAF7F2' },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="compose" options={{ title: 'Share', presentation: 'modal' }} />
          <Stack.Screen name="post/[id]" options={{ title: '' }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Anonymous' }} />
        </Stack>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
