import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Btn, ErrorText, H1, Loading, Screen, TopBar } from '../../components/ui';
import { api } from '../../lib/api';
import { demoPhoto } from '../../lib/demoPhotos';
import { C, F } from '../../lib/theme';

const flowLabel = (d: any) => (d.outcome === 'NOT_SMOKED' ? '꺼냄 → 넣어 둠' : d.outcome === 'SMOKED' ? `꺼냄 → ${d.finish_type === 'STUBBED' ? '중간에 끔' : '피움'}` : '꺼냄');

/** L-03 자세히 (UX 캔버스 Flow17 사건 자세히) */
export default function RecordDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api(`/smoking-events/${id}`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (!d) return <Screen><ErrorText msg={err} />{!err && <Loading />}</Screen>;
  const end = d.timeline.length ? d.timeline[d.timeline.length - 1].at : null;
  const rows: [string, string | null][] = [
    ['종류', flowLabel(d)], ['장소', d.place], ['함께', d.companions.join(', ') || (d.companion_context === 'ALONE' ? '혼자' : null)],
    ['담배', d.product], ['그때 마음', d.mood_label], ['단계', d.stage_label],
  ];
  return (
    <Screen>
      <TopBar onBack={() => router.back()} right="오늘의 흡연 기록" />
      <Text style={st.small}>{d.date.slice(5).replace('-', '/')} {d.time}{end && end !== d.time ? ` ~ ${end}` : ''}</Text>
      <H1>{flowLabel(d)}</H1>
      {d.photos.length ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {d.photos.map((p: string) => {
            const img = d.is_demo ? demoPhoto(p, Number(id)) : null;
            return (
              <View key={p} style={st.photo}>
                {img ? <Image source={img} style={st.photoImg} accessibilityLabel={p} /> : null}
                <Text style={[st.small, img ? st.onImg : null]}>{p}</Text>
              </View>
            );
          })}
        </View>
      ) : null}
      <View>
        {rows.map(([k, v]) => (
          <View key={k} style={st.row}>
            <Text style={st.k}>{k}</Text>
            <Text style={st.v}>{v ?? '-'}</Text>
          </View>
        ))}
      </View>
      <Text style={st.tag}>이어진 순서</Text>
      <Text style={[st.v, { textAlign: 'left' }]}>{d.timeline.map((t: any) => t.label).join(' → ') || '-'}</Text>
      <View style={{ flex: 1 }} />
      <Btn title="닫기" kind="soft" onPress={() => router.back()} />
    </Screen>
  );
}

const st = StyleSheet.create({
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  tag: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong, marginTop: 8 },
  photo: { flex: 1, height: 110, borderRadius: 12, backgroundColor: '#E2D8F8', justifyContent: 'flex-end', padding: 8, overflow: 'hidden' },
  photoImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  onImg: { color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line },
  k: { fontFamily: F.body, fontSize: 14, color: C.muted },
  v: { fontFamily: F.body, fontSize: 15, color: C.ink, flexShrink: 1, textAlign: 'right' },
});
