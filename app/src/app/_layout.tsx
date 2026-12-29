import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FAF8FF' } }}>
        <Stack.Screen name="record/[id]" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}
