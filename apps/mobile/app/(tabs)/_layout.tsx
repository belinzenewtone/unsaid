import { Tabs } from 'expo-router';
import { Home, Compass, Sparkles, BookHeart, User } from 'lucide-react-native';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#1F1B16',
        tabBarInactiveTintColor: '#8E8775',
        tabBarStyle: { backgroundColor: '#FAF7F2', borderTopColor: '#E7E1D5' },
        headerStyle: { backgroundColor: '#FAF7F2' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Home color={color} /> }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: ({ color }) => <Compass color={color} /> }} />
      <Tabs.Screen name="match" options={{ title: 'Match', tabBarIcon: ({ color }) => <Sparkles color={color} /> }} />
      <Tabs.Screen name="journal" options={{ title: 'Journal', tabBarIcon: ({ color }) => <BookHeart color={color} /> }} />
      <Tabs.Screen name="you" options={{ title: 'You', tabBarIcon: ({ color }) => <User color={color} /> }} />
    </Tabs>
  );
}
