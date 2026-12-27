import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Btn, Card, ErrorText, H1, Loading, P, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { C, F } from '../../lib/theme';

export default function RecordDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api(`/smoking-events/${id}`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (!d) return <Screen><ErrorText msg={err} />{!err && <Loading />}</Screen>;
  const rows: [string, string | null][] = [
    ['시간', `${d.date} ${d.time}`], ['단계', d.stage_label], ['장소', d.place], ['함께', d.companions.join(', ') || (d.companion_context === 'ALONE' ? '혼자' : null)],
    ['그때 마음', d.mood_label], ['결과', d.outcome === 'NOT_SMOKED' ? '넣어 둠' : d.outcome === 'SMOKED' ? '피움' : '꺼냄'],
  ];
  return (
    <Screen>
      <H1>자세히</H1>
      <Card style={{ gap: 8 }}>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: F.body, color: C.muted }}>{k}</Text>
            <Text style={{ fontFamily: F.body, color: C.ink }}>{v ?? '-'}</Text>
          </View>
        ))}
      </Card>
      <Text style={{ fontFamily: F.body, color: C.muted }}>이어진 순서</Text>
      {d.timeline.map((t: any, i: number) => (
        <P key={i}>{i + 1}. {t.label}{t.at ? ` · ${t.at}` : ''}</P>
      ))}
      <Btn title="닫기" kind="soft" onPress={() => router.back()} />
    </Screen>
  );
}
