import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Btn, Chip, ErrorText, H1, P, Screen } from '../components/ui';
import { api } from '../lib/api';
import { MOODS } from '../lib/labels';
import { scanPhoto, takePhoto } from '../lib/photo';
import { C, F } from '../lib/theme';
import { st } from './login';

export default function PurchaseScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [pid, setPid] = useState<number | null>(null);
  const [price, setPrice] = useState('4500');
  const [mood, setMood] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fromPhoto = async (kind: 'PACK' | 'RECEIPT') => {
    const shot = await takePhoto().catch(() => null);
    if (!shot) return;
    setBusy(true);
    try {
      const r = await scanPhoto(shot, kind);
      if (r.matched) { setPid(r.product.id); if (r.price) setPrice(String(r.price)); }
      setMsg(r.matched ? `${r.message} · ${r.price ? r.price.toLocaleString() + '원' : ''}` : r.message);
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  };
  useEffect(() => { api('/products/search').then((r) => setItems(r.items)).catch((e) => setErr(e.message)); }, []);
  const save = async () => {
    try {
      await api('/purchases', { body: { product_id: pid, price: Number(price), mood, mood_other: mood === 'OTHER' ? other : null } });
      setDone(true);
    } catch (e: any) { setErr(e.message); }
  };
  if (done) return <Screen><H1>기록했어요</H1><P muted>산 담배는 흡연 기록 › 기록에서 볼 수 있어요.</P><Btn title="홈으로" onPress={() => router.back()} /></Screen>;
  return (
    <Screen>
      <H1>담배를 샀어요</H1>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn title={busy ? '읽는 중…' : '담뱃갑 찍기'} kind="soft" style={{ flex: 1 }} disabled={busy} onPress={() => fromPhoto('PACK')} />
        <Btn title={busy ? '읽는 중…' : '영수증 찍기'} kind="soft" style={{ flex: 1 }} disabled={busy} onPress={() => fromPhoto('RECEIPT')} />
      </View>
      {msg ? <P style={{ color: C.strong }}>{msg}</P> : <P muted>사진을 찍으면 브랜드와 가격을 채워 드려요. 직접 골라도 돼요.</P>}
      <Text style={{ fontFamily: F.body, color: C.muted }}>브랜드</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {items.map((p) => <Chip key={p.id} label={`${p.brand} ${p.name}`} on={pid === p.id} onPress={() => { setPid(p.id); setPrice(String(p.standard_price)); }} />)}
      </View>
      <TextInput style={st.input} keyboardType="number-pad" value={price} onChangeText={setPrice} placeholder="가격" />
      <Text style={{ fontFamily: F.body, color: C.muted }}>살 때 기분 · 분위기</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[...MOODS, { code: 'OTHER', label: '기타' }].map((m) => <Chip key={m.code} label={m.label} on={mood === m.code} onPress={() => setMood(m.code)} />)}
      </View>
      {mood === 'OTHER' && <TextInput style={st.input} value={other} onChangeText={setOther} placeholder="직접 입력" />}
      <ErrorText msg={err} />
      <Btn title="기록하기" disabled={!pid} onPress={save} />
    </Screen>
  );
}
