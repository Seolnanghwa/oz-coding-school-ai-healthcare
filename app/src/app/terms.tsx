import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Card, H1, P, Screen } from '../components/ui';
import { TERMS } from '../lib/terms';
import { C, F } from '../lib/theme';

/** A-03 약관 본문 보기. /terms?type=TERMS */
export default function Terms() {
  const { type = 'TERMS' } = useLocalSearchParams<{ type?: string }>();
  const doc = TERMS[type] ?? TERMS.TERMS;
  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/signup'))}>
        <Text style={{ fontFamily: F.body, color: C.muted, fontSize: 14 }}>‹ 돌아가기</Text>
      </Pressable>
      <H1>{doc.title}</H1>
      <P muted>{doc.updated}</P>
      <Card style={{ gap: 16 }}>
        {doc.sections.map((s) => (
          <View key={s.h} style={{ gap: 6 }}>
            <Text style={{ fontFamily: F.body, fontSize: 15, fontWeight: '600', color: C.strong }}>{s.h}</Text>
            <Text style={{ fontFamily: F.body, fontSize: 14.5, lineHeight: 23, color: C.ink }}>{s.body}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
