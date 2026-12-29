import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, Label, Loading, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { useBgm } from '../lib/bgm';
import { C, F } from '../lib/theme';

const GENRES = [
  { code: 'NONE', label: '없음' }, { code: 'CLASSIC', label: '클래식' }, { code: 'PIANO', label: '피아노' },
  { code: 'NATURE', label: '자연 소리' }, { code: 'AMBIENT', label: '앰비언트' }, { code: 'MODERN', label: '현대 음악' },
];

/** M-03 배경음악 (UX 캔버스 Med_Music). 장르마다 3곡, ▶로 미리 듣기 */
export default function Music() {
  const [tracks, setTracks] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);
  const [genre, setGenre] = useState('PIANO');
  const [pick, setPick] = useState<number | null>(null);
  const [sync, setSync] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const previewUrl = tracks.find((t) => t.id === preview)?.url ?? null;
  useBgm(previewUrl, preview !== null, 0.6);

  useFocusEffect(useCallback(() => {
    Promise.all([api('/bgm-tracks'), api('/me')]).then(([t, m]) => {
      setTracks(t.items);
      setMe(m);
      const cur = t.items.find((x: any) => x.id === m.default_meditation.bgm_track_id);
      setPick(cur?.id ?? null);
      setGenre(cur?.genre ?? 'NONE');
      setSync(m.default_meditation.bgm_breath_sync);
    }).catch((e) => setErr(e.message));
  }, []));

  const save = async () => {
    try {
      await api('/me/settings', { method: 'PATCH', body: { bgm_track_id: genre === 'NONE' ? 0 : pick ?? 0, bgm_breath_sync: sync } });
      router.back();
    } catch (e: any) { setErr(e.message); }
  };

  if (!me) return <Screen><Loading /><ErrorText msg={err} /></Screen>;
  const list = tracks.filter((t) => t.genre === genre);
  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/meditation'))} />
      <H1>배경음악</H1>
      <View style={st.chips}>{GENRES.map((g) => <Chip key={g.code} label={g.label} on={genre === g.code} onPress={() => { setPreview(null); setGenre(g.code); setPick(tracks.find((t) => t.genre === g.code)?.id ?? null); }} />)}</View>
      {genre !== 'NONE' ? (
        <View>
          {list.map((t) => (
            <Pressable key={t.id} onPress={() => setPick(t.id)} style={st.row}>
              <Pressable accessibilityRole="button" accessibilityLabel={preview === t.id ? `${t.title} 멈추기` : `${t.title} 미리 듣기`}
                onPress={() => { if (!t.url) { setNote('이 곡은 음원이 아직 없어요'); return; } setNote(null); setPreview(preview === t.id ? null : t.id); setPick(t.id); }}
                style={[st.play, preview === t.id && { backgroundColor: C.strong }]}>
                <Text style={{ color: preview === t.id ? '#FFFFFF' : C.strong }}>{preview === t.id ? '■' : '▶'}</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={[st.t, pick === t.id && { fontWeight: '700' }]}>{t.title}</Text>
                <Text style={st.small}>{GENRES.find((g) => g.code === t.genre)?.label} · {t.url ? '반복 재생' : '음원 준비 중'}</Text>
              </View>
              {pick === t.id ? <Text style={{ color: C.strong, fontSize: 18 }}>✓</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : <Text style={st.small}>배경음악 없이 안내 음성만 들려요</Text>}
      {note ? <Text style={[st.small, { color: C.strong }]}>{note}</Text> : null}
      <View style={st.line}>
        <View style={{ flex: 1 }}>
          <Text style={st.t}>호흡 템포에 맞춰 재생</Text>
          <Text style={st.small}>들숨에 조금 커지고 날숨에 잦아들어요</Text>
        </View>
        <Switch value={sync} onValueChange={setSync} trackColor={{ true: C.strong, false: C.line }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />
      </View>
      <Label>내 음악</Label>
      <View style={st.soon}><Text style={st.t}>내 음악 불러오기</Text><Text style={st.small}>준비 중</Text></View>
      <View style={st.soon}><Text style={st.t}>음악 플레이리스트 연결</Text><Text style={st.small}>준비 중</Text></View>
      <ErrorText msg={err} />
      <View style={{ flex: 1, minHeight: 10 }} />
      <Btn title="이 음악으로 하기" disabled={genre !== 'NONE' && !pick} onPress={save} />
    </Screen>
  );
}

const st = StyleSheet.create({
  t: { fontFamily: F.body, fontSize: 15, color: C.ink },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderBottomWidth: 1, borderBottomColor: C.line },
  play: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  soon: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#CFC6E3' },
});
