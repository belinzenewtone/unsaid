import { Tabs } from 'expo-router';
import { Home, Compass, BookHeart, User } from 'lucide-react-native';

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
      <Tabs.Screen name="journal" options={{ title: 'Journal', tabBarIcon: ({ color }) => <BookHeart color={color} /> }} />
      <Tabs.Screen name="you" options={{ title: 'You', tabBarIcon: ({ color }) => <User color={color} /> }} />
      {/* match tab hidden — private 1-to-1 chat removed for safety */}
      <Tabs.Screen name="match" options={{ href: null }} />
    </Tabs>
  );
}
