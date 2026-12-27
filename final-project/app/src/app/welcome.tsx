import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Brand, Logo } from '../components/Brand';
import { DEEP, Orb } from '../components/Orb';
import { Btn } from '../components/ui';
import { C, F } from '../lib/theme';

const BG = '#F4EFFF';
const NOTICE = '숨 한모금은 호흡과 명상을 돕는 도구이며, 진단이나 치료를 대신하지 않습니다.';

/** 로그인 전 첫 화면. 휴대폰은 시작 화면(SampleL_Start), 넓은 화면은 웹 메인(W-01) */
export default function Welcome() {
  const { width } = useWindowDimensions();
  return width >= 900 ? <WebMain wide={width >= 1200} /> : <Start />;
}

// 휴대폰 시작 화면: 깊은 심호흡 세 번을 먼저 체험하고 시작
function Start() {
  const [adult, setAdult] = useState(false);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BG }}>
      <View style={st.start}>
        <View style={st.row}>
          <Brand mark />
          <Pressable accessibilityRole="link" hitSlop={10} onPress={() => router.push('/login')}><Text style={st.link}>로그인</Text></Pressable>
        </View>
        <Text style={st.h1}>{'깊은 심호흡\n세 번 하겠습니다.'}</Text>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Orb pattern={DEEP} size={200} cueIn="들이쉬세요" cueOut="내쉬세요" />
          <Text style={st.small}>심호흡 3번 · 들숨 3초 · 날숨 7초</Text>
        </View>
        <View style={{ gap: 12 }}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: adult }} onPress={() => setAdult(!adult)} style={st.check}>
            <Text style={st.box}>{adult ? '☑' : '☐'}</Text>
            <Text style={st.body}>만 19세 이상입니다</Text>
          </Pressable>
          <Btn title="숨 고르기 시작 →" disabled={!adult} onPress={() => router.push('/signup')} />
          <Text style={[st.small, { textAlign: 'center' }]}>{NOTICE}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const SITUATIONS = [
  ['담배를 꺼냈어요', '담뱃갑과 한 개비를 찍고, 심호흡 3번부터.'],
  ['아직 안 꺼냈어요', '꺼내면서 기록하고 숨을 고릅니다.'],
  ['담배를 샀어요', '브랜드 · 개수 · 가격 · 그때 기분.'],
  ['담배를 건네받았어요', '누구에게, 어디서, 어떤 분위기에서.'],
];
const MEDS = [
  ['심호흡', '깊게 들이쉬고 길게 내쉬기'],
  ['호흡 명상', '숨의 흐름을 따라가기'],
  ['호흡세기 명상', '숨마다 하나에서 열까지'],
  ['주파수 명상', '소리에 머물기'],
];
const STAGES = [
  ['Ⅰ 기록', '①–④ · 꺼내고 찍으며 알아차리기'],
  ['Ⅱ 지연', '⑤–⑨ · 피우기 전 심호흡하고 기다리기'],
  ['Ⅲ 명상 대체', '⑩–⑭ · 담배 대신 명상으로'],
  ['Ⅳ 금연 도전', '⑮–⑱ · 피우지 않는 날을 이어가기'],
];
const WEEK = [4, 3, 4, 2, 3, 2, 1]; // 예시 그림

// 넓은 화면 웹 메인 (연구 근거 칸은 이번 판에서 뺌)
function WebMain({ wide }: { wide: boolean }) {
  const cols = wide ? 4 : 2;
  const go = () => router.push('/login');
  const Section = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => (
    <View style={st.section}>
      <Text style={st.h2}>{title}</Text>
      <Text style={st.sub}>{sub}</Text>
      {children}
    </View>
  );
  const Grid = ({ items, cta }: { items: string[][]; cta?: string }) => (
    <View style={st.grid}>
      {items.map(([t, d]) => (
        <Pressable key={t} onPress={go} style={[st.tile, { width: `${100 / cols - 2}%` as any }]}>
          <Text style={st.tileT}>{t}</Text>
          <Text style={st.body}>{d}</Text>
          {cta ? <Text style={st.link}>{cta} →</Text> : null}
        </Pressable>
      ))}
    </View>
  );
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={st.top}>
        <View style={st.wrap}>
          <View style={st.row}>
            <Brand size={22} mark />
            <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
              <Pressable onPress={go}><Text style={st.link}>로그인</Text></Pressable>
              <Btn title="숨 한모금 시작" onPress={() => router.push('/signup')} style={{ paddingHorizontal: 18 }} />
            </View>
          </View>
        </View>
      </View>
      <View style={[st.hero]}>
        <View style={[st.wrap, { flexDirection: 'row', alignItems: 'center', gap: 40 }]}>
          <View style={{ flex: 1, gap: 16 }}>
            <Text style={st.eyebrow}>담배가 생각나는 그 순간</Text>
            <Text style={st.heroT}>{'깊은 심호흡\n세 번 하겠습니다.'}</Text>
            <Text style={st.lead}>꺼내고, 찍고, 숨 고르고. 끊으라고 다그치지 않고 알아차림부터 시작합니다.</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Btn title="지금 숨 고르기" onPress={() => router.push('/signup')} style={{ paddingHorizontal: 22 }} />
              <Btn title="로그인하고 이어가기" kind="soft" onPress={go} style={{ paddingHorizontal: 22 }} />
            </View>
            <Text style={st.small}>앱과 웹은 같은 계정으로 기록이 이어집니다.</Text>
          </View>
          <View style={{ alignItems: 'center', gap: 8, width: 360 }}>
            <Logo full size={150} />
            <Orb pattern={DEEP} size={200} cueIn="들이쉬세요" cueOut="내쉬세요" />
            <Text style={st.small}>심호흡 3번 · 들숨 3초 · 날숨 7초</Text>
          </View>
        </View>
      </View>
      <View style={st.wrap}>
        <Section title="지금 어떤 상황인가요?" sub="상황을 고르면 바로 그 흐름으로 들어갑니다.">
          <Grid items={SITUATIONS} cta="시작하기" />
        </Section>
        <Section title="네 가지 명상" sub="호흡 길이와 시간, 배경음악을 내게 맞게 정해 둡니다.">
          <Grid items={MEDS} cta="설정하고 시작" />
        </Section>
        <Section title="흡연 기록" sub="오늘부터 3일 · 1주 · 2주 · 1달 · 2달까지, 꺼냄 · 피움 · 넣어 둠을 한눈에 봅니다.">
          <View style={[st.tile, { width: '100%', flexDirection: 'row', gap: 30, alignItems: 'flex-end' }]}>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={st.small}>이번 주 날마다 피운 개비 (예시)</Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 10 }}>
                {WEEK.map((v, i) => (
                  <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View style={{ width: '70%', height: v * 24, borderRadius: 4, backgroundColor: C.acc }} />
                    <Text style={st.small}>{'월화수목금토일'[i]}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={{ gap: 6, minWidth: 180 }}>
              <Text style={st.small}>지난주와 비교 (예시)</Text>
              <Text style={st.body}>피움 21회 ▼6</Text>
              <Text style={[st.body, { color: C.strong }]}>넣어 둠 10회 ▲5</Text>
              <Text style={st.body}>명상 12회 · 71분 ▲3</Text>
              <Pressable onPress={go}><Text style={st.link}>기록 자세히 보기 →</Text></Pressable>
            </View>
          </View>
        </Section>
        <Section title="네 단계로 천천히" sub="다음 단계는 기록을 보고 자동으로 정해집니다.">
          <Grid items={STAGES} />
        </Section>
        <Section title="앱에서도 그대로 이어집니다" sub="웹에서 남긴 기록과 설정이 같은 계정의 앱에 바로 보입니다.">
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={st.store}><Text style={st.body}>App Store · 출시 준비 중</Text></View>
            <View style={st.store}><Text style={st.body}>Google Play · 출시 준비 중</Text></View>
          </View>
        </Section>
      </View>
      <View style={st.footer}>
        <View style={[st.wrap, { gap: 10 }]}>
          <Text style={st.small}>{NOTICE} 금연 성공을 약속하지 않습니다.</Text>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable onPress={() => router.push('/terms?type=TERMS')}><Text style={st.link}>이용약관</Text></Pressable>
            <Pressable onPress={() => router.push('/terms?type=PRIVACY')}><Text style={st.link}>개인정보 수집·이용</Text></Pressable>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  start: { flex: 1, paddingHorizontal: 28, paddingTop: 20, paddingBottom: 28, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { fontFamily: F.title, fontWeight: '700', fontSize: 34, lineHeight: 42, letterSpacing: -0.5, color: C.ink },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.ink },
  small: { fontFamily: F.body, fontSize: 12.5, color: C.muted },
  link: { fontFamily: F.body, fontSize: 14.5, fontWeight: '600', color: C.strong },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: { fontSize: 22, color: C.strong },
  top: { borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.bg, paddingVertical: 14 },
  wrap: { width: '100%', maxWidth: 1120, alignSelf: 'center', paddingHorizontal: 32 },
  hero: { backgroundColor: BG, paddingVertical: 64 },
  eyebrow: { fontFamily: F.body, fontSize: 14, fontWeight: '600', color: C.strong },
  heroT: { fontFamily: F.title, fontWeight: '700', fontSize: 52, lineHeight: 64, letterSpacing: -1, color: C.ink },
  lead: { fontFamily: F.body, fontSize: 18, lineHeight: 28, color: C.muted, maxWidth: 520 },
  section: { paddingVertical: 44, gap: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  h2: { fontFamily: F.title, fontWeight: '700', fontSize: 30, color: C.ink },
  sub: { fontFamily: F.body, fontSize: 15.5, color: C.muted, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  tile: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 20, gap: 8, minHeight: 140 },
  tileT: { fontFamily: F.title, fontWeight: '700', fontSize: 20, color: C.ink },
  store: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  footer: { paddingVertical: 32, backgroundColor: BG, marginTop: 20 },
});
