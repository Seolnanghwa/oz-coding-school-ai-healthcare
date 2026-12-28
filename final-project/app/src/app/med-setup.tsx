import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, Label, Loading, P, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { FLOWS, freqSessionSec, loadFreqPrefs, saveFreqPrefs, SINGLE_MINS, SINGLE_OPTIONS, singleHz, type FreqPrefs } from '../lib/freqPrefs';
import { MODE_LABEL, STAGE_LABEL } from '../lib/labels';
import { C, F } from '../lib/theme';

const MINS = [1, 3, 5, 7, 10, 15];

/** M-02 명상 설정 (UX 캔버스 Med_Setup). 종류별 시간 · 호흡 길이 · 배경음악 · 안내 음성 */
export default function MedSetup() {
  const { mode = 'BREATHING' } = useLocalSearchParams<{ mode?: string }>();
  const [me, setMe] = useState<any>(null);
  const [pats, setPats] = useState<any[]>([]);
  const [min, setMin] = useState<number | 'custom'>(5);
  const [custom, setCustom] = useState('');
  const [code, setCode] = useState('T33');
  const [voice, setVoice] = useState(true);
  const [asDefault, setAsDefault] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [fp, setFp] = useState<FreqPrefs>(loadFreqPrefs);
  const setF = (patch: Partial<FreqPrefs>) => setFp((v) => ({ ...v, ...patch }));

  useFocusEffect(useCallback(() => {
    Promise.all([api('/me'), api('/breathing-patterns')]).then(([m, p]) => {
      setMe(m);
      setPats(p.items.filter((x: any) => !x.is_deep_breath));
      const dm = m.default_meditation;
      const mm = Math.round(dm.duration_sec / 60);
      if (MINS.includes(mm)) setMin(mm); else { setMin('custom'); setCustom(String(mm)); }
      setCode(dm.pattern_code);
      setVoice(m.voice.on);
    }).catch((e) => setErr(e.message));
  }, []));

  const freq = mode === 'FREQUENCY';
  const hzOk = fp.band !== 'CUSTOM' || (Number(fp.customHz) >= 1 && Number(fp.customHz) <= 50);
  const band = SINGLE_OPTIONS.find((b) => b.code === fp.band);
  const curHz = singleHz(fp.band, fp.customHz, fp.bandHz);
  const sec = mode === 'DEEP_BREATH' ? 30 : freq ? freqSessionSec(fp) : (min === 'custom' ? Math.max(1, Number(custom) || 0) : min) * 60;
  const start = async () => {
    try {
      if (asDefault && mode !== 'DEEP_BREATH') await api('/me/settings', { method: 'PATCH', body: { meditation_mode: mode, default_duration_sec: sec, pattern_code: code, voice_on: voice } });
      else await api('/me/settings', { method: 'PATCH', body: { voice_on: voice } });
      if (freq) {
        saveFreqPrefs({ kind: fp.kind, band: fp.band, bandHz: fp.bandHz, customHz: fp.customHz, min: fp.min, custom: fp.custom, preset: fp.preset });
        router.replace(`/meditate?mode=FREQUENCY&sec=${sec}&kind=${fp.kind}&band=${fp.band}&hz=${curHz}&preset=${fp.preset}`);
        return;
      }
      router.replace(`/meditate?mode=${mode}&sec=${sec}&code=${code}`);
    } catch (e: any) { setErr(e.message); }
  };

  if (!me) return <Screen><Loading /><ErrorText msg={err} /></Screen>;
  const breathing = mode === 'BREATHING' || mode === 'COUNTING';
  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/meditation'))} />
      <H1>{MODE_LABEL[mode] ?? '명상'}</H1>
      {mode === 'FREQUENCY' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <P style={{ color: C.strong, fontWeight: '600', flex: 1 }}>{fp.wave === 'binaural' ? '🎧 바이노럴은 이어폰·(오버이어)헤드폰을 끼고 들어 주세요' : '소리에 귀를 맡기고 머무는 명상입니다'}</P>
          <Pressable accessibilityRole="link" onPress={() => router.push('/freq-guide')} style={st.guideBtn}><Text style={st.guideT}>사용법 ›</Text></Pressable>
        </View>
      ) : null}
      {freq ? (
        <>
          <Label>방식</Label>
          <View style={st.chips}>
            <Chip label="한 가지 파장" on={fp.kind === 'single'} onPress={() => setF({ kind: 'single' })} />
            <Chip label="흐름" on={fp.kind === 'flow'} onPress={() => setF({ kind: 'flow' })} />
          </View>
          {fp.kind === 'single' ? (
            <>
              <Label>파장</Label>
              <View style={st.chips}>
                {SINGLE_OPTIONS.map((b) => <Chip key={b.code} label={`${b.label} ${b.hz}Hz`} on={fp.band === b.code} onPress={() => setF({ band: b.code, bandHz: b.hz })} />)}
                <Chip label="직접" on={fp.band === 'CUSTOM'} onPress={() => setF({ band: 'CUSTOM' })} />
              </View>
              {band && band.min < band.max ? (
                <View style={st.tune}>
                  <Pressable accessibilityRole="button" accessibilityLabel="파장 0.5Hz 낮추기" disabled={curHz <= band.min} onPress={() => setF({ bandHz: curHz - 0.5 })} style={[st.tuneBtn, curHz <= band.min && { opacity: 0.35 }]}><Text style={st.tuneT}>−</Text></Pressable>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={st.tuneV}>{curHz.toFixed(1)}Hz</Text>
                    <Text style={st.small}>{band.label} {band.min}~{band.max}Hz 안에서 0.5Hz씩</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel="파장 0.5Hz 높이기" disabled={curHz >= band.max} onPress={() => setF({ bandHz: curHz + 0.5 })} style={[st.tuneBtn, curHz >= band.max && { opacity: 0.35 }]}><Text style={st.tuneT}>+</Text></Pressable>
                </View>
              ) : null}
              {fp.band === 'CUSTOM' ? <TextInput style={st.input} placeholder="1~50Hz (예: 4.5)" keyboardType="decimal-pad" value={fp.customHz} onChangeText={(t) => setF({ customHz: t })} placeholderTextColor="#A79FBA" /> : null}
              <Text style={st.small}>{fp.band === 'CUSTOM' ? (hzOk ? `${singleHz('CUSTOM', fp.customHz)}Hz · ` : '1~50 사이 숫자를 넣어 주세요 · ') : `${SINGLE_OPTIONS.find((b) => b.code === fp.band)?.phase} · `}처음부터 끝까지 같은 파장으로 들려요</Text>
              <Label>시간</Label>
              <View style={st.chips}>
                {SINGLE_MINS.map((m) => <Chip key={m} label={`${m}분`} on={fp.min === m} onPress={() => setF({ min: m })} />)}
                <Chip label="직접" on={fp.min === 'custom'} onPress={() => setF({ min: 'custom' })} />
              </View>
              {fp.min === 'custom' ? <TextInput style={st.input} placeholder="분 (예: 20)" keyboardType="number-pad" value={fp.custom} onChangeText={(t) => setF({ custom: t })} placeholderTextColor="#A79FBA" /> : null}
            </>
          ) : (
            <>
              <Label>흐름</Label>
              <View style={{ gap: 8 }}>
                {FLOWS.map((f) => (
                  <Pressable key={f.code} onPress={() => setF({ preset: f.code })} style={[st.flow, fp.preset === f.code && st.cellOn]}>
                    <Text style={[st.t, fp.preset === f.code && { fontWeight: '700' }]}>{f.title}</Text>
                    <Text style={st.small}>{f.desc}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={st.small}>흐름은 시간을 줄이지 않고 처음 만든 길이 그대로 재생해요. 중간에 마쳐도 기록돼요.</Text>
            </>
          )}
        </>
      ) : mode === 'DEEP_BREATH' ? (
        <Text style={st.small}>깊은 심호흡 세 번 · 들숨 3초 · 날숨 7초 · 약 30초</Text>
      ) : (
        <>
          <Label>시간</Label>
          <View style={st.chips}>
            {MINS.map((m) => <Chip key={m} label={`${m}분`} on={min === m} onPress={() => setMin(m)} />)}
            <Chip label="직접" on={min === 'custom'} onPress={() => setMin('custom')} />
          </View>
          {min === 'custom' ? <TextInput style={st.input} placeholder="분 (예: 20)" keyboardType="number-pad" value={custom} onChangeText={setCustom} placeholderTextColor="#A79FBA" /> : null}
        </>
      )}
      {breathing ? (
        <>
          <Label>호흡 길이 (초)</Label>
          <View style={st.grid}>
            {pats.map((p) => {
              const [a, b] = (p.label as string).split('·');
              const on = code === p.code;
              return (
                <Pressable key={p.code} disabled={p.locked} onPress={() => setCode(p.code)} style={[st.cell, p.locked && st.cellLock, on && st.cellOn]}>
                  <Text style={[st.cellT, p.locked && { color: '#A79FBA' }, on && { fontWeight: '700' }]}>{a} · {b}</Text>
                  <Text style={st.cellS}>{p.locked ? `🔒 ${(STAGE_LABEL[p.unlock_stage] ?? '').split(' ')[0]}단계` : '들숨 · 날숨'}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={st.small}>멈춤 포함 · 3·3은 숨 한 번 6초 · 나머지는 단계가 오르면 열려요</Text>
        </>
      ) : null}
      {mode !== 'FREQUENCY' ? (
        <Pressable style={st.bgm} onPress={() => router.push('/music')}>
          <View>
            <Text style={st.small}>배경음악 · 호흡 템포에 맞춤</Text>
            <Text style={st.t}>{me.bgm_title ?? '없음'}</Text>
          </View>
          <Text style={{ fontSize: 20, color: C.muted }}>›</Text>
        </Pressable>
      ) : <Text style={st.small}>주파수 명상은 배경음악 대신 핑크·브라운 소음을 재생 화면에서 고를 수 있어요</Text>}
      <View style={st.line}>
        <Text style={st.t}>안내 음성</Text>
        <Switch value={voice} onValueChange={setVoice} trackColor={{ true: C.strong, false: C.line }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />
      </View>
      {mode !== 'DEEP_BREATH' ? (
        <Pressable style={st.check} onPress={() => setAsDefault(!asDefault)} accessibilityRole="checkbox" accessibilityState={{ checked: asDefault }}>
          <View style={[st.box, asDefault && st.boxOn]}>{asDefault ? <Text style={st.tick}>✓</Text> : null}</View>
          <Text style={st.t}>이 설정을 내 기본 명상으로</Text>
        </Pressable>
      ) : null}
      <ErrorText msg={err} />
      <View style={{ flex: 1, minHeight: 10 }} />
      <Btn title="시작" disabled={freq ? fp.kind === 'single' && ((fp.min === 'custom' && !Number(fp.custom)) || !hzOk) : mode !== 'DEEP_BREATH' && min === 'custom' && !Number(custom)} onPress={start} />
    </Screen>
  );
}

const st = StyleSheet.create({
  t: { fontFamily: F.body, fontSize: 15, color: C.ink },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '23%', minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  cellLock: { backgroundColor: C.soft, borderStyle: 'dashed', borderColor: '#CFC6E3' },
  cellOn: { borderWidth: 1.5, borderColor: C.strong, backgroundColor: C.soft },
  cellT: { fontFamily: F.body, fontSize: 15, color: C.ink },
  cellS: { fontFamily: F.body, fontSize: 10.5, color: C.muted, marginTop: 2 },
  tune: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  tuneBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  tuneT: { fontSize: 22, color: C.strong },
  tuneV: { fontFamily: F.title, fontSize: 22, fontWeight: '700', color: C.ink },
  guideBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  guideT: { fontFamily: F.body, fontSize: 13, fontWeight: '600', color: C.strong },
  flow: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, gap: 2 },
  bgm: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: '#B9AFD2', backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.strong, borderColor: C.strong },
  tick: { color: '#fff', fontSize: 14, fontWeight: '700', lineHeight: 16 },
});
