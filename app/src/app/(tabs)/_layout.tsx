import { router, Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { C, F } from '../../lib/theme';

const Icon = ({ ch, color }: { ch: string; color: any }) => <Text style={{ fontSize: 18, color }}>{ch}</Text>;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.strong,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { height: 72, paddingTop: 6, paddingBottom: 10, borderTopColor: C.line, backgroundColor: '#fff' },
        tabBarLabelStyle: { fontFamily: F.body, fontSize: 11.5 },
      }}>
      <Tabs.Screen name="index" options={{ title: '홈', tabBarIcon: ({ color }) => <Icon ch="⌂" color={color} /> }} />
      <Tabs.Screen name="records" options={{ title: '흡연 기록', tabBarIcon: ({ color }) => <Icon ch="▤" color={color} /> }} />
      <Tabs.Screen
        name="breath"
        options={{
          title: '숨 한모금',
          tabBarButton: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="숨 한모금 — 사진 없이 바로 심호흡" onPress={() => router.push('/flow?entry=CENTER_BUTTON')}
              style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.acc, marginTop: -22, alignItems: 'center', justifyContent: 'center', shadowColor: C.acc, shadowOpacity: 0.4, shadowRadius: 12 }}>
                <Text style={{ color: '#fff', fontSize: 24 }}>≋</Text>
              </View>
              <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.ink, fontWeight: '600', marginTop: 3 }}>숨 한모금</Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="meditation" options={{ title: '명상', tabBarIcon: ({ color }) => <Icon ch="◎" color={color} /> }} />
      <Tabs.Screen name="me" options={{ title: '내 설정', tabBarIcon: ({ color }) => <Icon ch="◯" color={color} /> }} />
    </Tabs>
  );
}
