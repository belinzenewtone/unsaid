import { View, Text, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { getClient } from '@/lib/api';
import { router } from 'expo-router';

export default function YouScreen() {
  const me = useQuery({ queryKey: ['me'], queryFn: () => getClient().me() });
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="px-4 pt-3 pb-2">
        <Text className="text-2xl font-semibold text-text">You</Text>
      </View>
      <View className="mx-4 mt-4 rounded-2xl border border-border bg-white p-5">
        <Text className="text-[12px] uppercase tracking-widest text-muted">Anonymous identity</Text>
        <Text className="mt-2 text-xl font-semibold">{me.data?.identity.displayName}</Text>
        <Text className="mt-1 text-muted">Your real identity is never shown publicly.</Text>
      </View>
      <Pressable
        onPress={async () => {
          await getClient().logout();
          router.replace('/');
        }}
        className="mx-4 mt-4 h-11 items-center justify-center rounded-xl border border-border bg-white"
      >
        <Text>Sign out</Text>
      </Pressable>
    </SafeAreaView>
  );
}
