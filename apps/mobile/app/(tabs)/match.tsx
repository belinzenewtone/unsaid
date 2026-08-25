import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

/**
 * Private matching and 1-to-1 chat have been removed for user safety.
 * This screen is kept as a named route (hidden from tab bar) so that any
 * deep-link or old bookmark lands somewhere graceful instead of crashing.
 */
export default function MatchScreen() {
  const router = useRouter();
  return (
    <SafeAreaView edges={['top']} className="flex-1 items-center justify-center bg-background px-8">
      <Text className="text-center text-xl font-semibold text-text">
        Anonymous matching is no longer available
      </Text>
      <Text className="mt-4 text-center text-[14px] leading-relaxed text-muted">
        We removed private one-to-one chat to keep this space safer. You can
        still connect with people by sharing something and replying to each
        other in the community — everything is visible to moderators.
      </Text>
      <Pressable
        onPress={() => router.replace('/')}
        className="mt-8 h-12 items-center justify-center rounded-2xl bg-text px-8"
      >
        <Text className="font-medium text-white">Go to the community</Text>
      </Pressable>
    </SafeAreaView>
  );
}
