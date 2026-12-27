import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Btn, Chip, ErrorText, Label, P, Screen, TopBar } from '../components/ui';
import { api } from '../lib/api';
import { MOODS } from '../lib/labels';
import { scanPhoto, takePhoto } from '../lib/photo';
import { C, F } from '../lib/theme';

/** F-05 담배를 샀어요 (UX 캔버스 Flow05). 기록하면 홈으로 */
export default function PurchaseScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [pid, setPid] = useState<number | null>(null);
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('4500');
  const [mood, setMood] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api('/products/search').then((r) => setItems(r.items)).catch((e) => setErr(e.message)); }, []);

  const fromPhoto = async (kind: 'PACK' | 'RECEIPT') => {
    const shot = await takePhoto().catch(() => null);
    if (!shot) return;
    setBusy(true);
    try {
      const r = await scanPhoto(shot, kind);
      if (r.matched) { setPid(r.product.id); if (r.price) setPrice(String(r.price)); }
      setMsg(r.matched ? `${r.message}${r.price ? ` · ${r.price.toLocaleString()}원` : ''}` : r.message);
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  };
  const save = async () => {
    try {
      await api('/purchases', { body: { product_id: pid, price: Number(price), quantity: Math.max(1, Number(qty) || 1), mood, mood_other: mood === 'OTHER' ? other : null } });
      router.replace('/(tabs)');
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <Screen>
      <TopBar onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} right="기록" />
      <View style={st.checkRow}>
        <View style={st.box}><Text style={st.tick}>✓</Text></View>
        <Text style={st.title}>담배를 샀습니다</Text>
      </View>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => fromPhoto('PACK')} style={st.photo}>
        <Text style={{ fontSize: 22 }}>📷</Text>
        <Text style={st.photoT}>{busy ? '사진을 읽는 중…' : '산 담배 사진 찍기'}</Text>
      </Pressable>
      <Pressable onPress={() => fromPhoto('RECEIPT')} disabled={busy}><Text style={st.link}>영수증으로 찍기</Text></Pressable>
      {msg ? <P style={{ color: C.strong }}>{msg}</P> : null}
      <Label>브랜드</Label>
      <View style={st.chips}>
        {items.map((p) => <Chip key={p.id} label={`${p.brand} ${p.name}`} on={pid === p.id} onPress={() => { setPid(p.id); setPrice(String(p.standard_price)); }} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Label>개수 (갑)</Label>
          <TextInput style={st.input} keyboardType="number-pad" value={qty} onChangeText={setQty} placeholder="1" placeholderTextColor="#A79FBA" />
        </View>
        <View style={{ flex: 1 }}>
          <Label>가격 (원)</Label>
          <TextInput style={st.input} keyboardType="number-pad" value={price} onChangeText={setPrice} placeholder="4500" placeholderTextColor="#A79FBA" />
        </View>
      </View>
      <Label>살 때 기분 · 분위기</Label>
      <View style={st.chips}>
        {[...MOODS, { code: 'OTHER', label: '기타' }].map((m) => <Chip key={m.code} label={m.label} on={mood === m.code} onPress={() => setMood(m.code)} />)}
      </View>
      {mood === 'OTHER' && <TextInput style={st.input} value={other} onChangeText={setOther} placeholder="기타 · 직접 입력" placeholderTextColor="#A79FBA" />}
      <ErrorText msg={err} />
      <View style={{ flex: 1, minHeight: 10 }} />
      <Btn title="기록하고 이어가기" disabled={!pid} onPress={save} />
    </Screen>
  );
}

export const st = StyleSheet.create({
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 24, height: 24, borderRadius: 6, backgroundColor: C.strong, alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#fff', fontWeight: '700' },
  title: { fontFamily: F.title, fontSize: 26, fontWeight: '700', color: C.ink },
  photo: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: '#CFC6E3', backgroundColor: C.soft },
  photoT: { fontFamily: F.body, fontSize: 15.5, fontWeight: '600', color: C.strong },
  link: { fontFamily: F.body, fontSize: 13, color: C.muted, textDecorationLine: 'underline' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontFamily: F.body, fontSize: 15.5, color: C.ink, marginTop: 6 },
});
