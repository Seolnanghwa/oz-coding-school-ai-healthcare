import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Btn, H1, P, Screen, TopBar } from '../components/ui';
import { C, F } from '../lib/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/meditation'));

/** 주파수 명상 사용법 */
export default function FreqGuide() {
  return (
    <Screen>
      <TopBar onBack={back} />
      <H1>{'주파수 명상\n사용법'}</H1>
      <P muted>소리에 귀를 맡기고 머무는 명상입니다. 처음이라면 아래 순서대로 해 보세요.</P>

      <Step n="1" title="준비">
        <Line>🎧 이어폰을 끼고 들어 주세요.</Line>
        <Line>소리 크기는 작게 시작해서 편한 만큼만 올려 주세요.</Line>
        <Line>편히 앉거나 누운 자세에서 시작합니다. 운전 중이나 걷는 중에는 쓰지 마세요.</Line>
      </Step>

      <Step n="2" title="들어가기 전 깊은 심호흡 세 번">
        <Line>시작을 누르면 깊은 심호흡 세 번을 먼저 하고, 이어서 소리가 시작됩니다.</Line>
      </Step>

      <Step n="3" title="방식 고르기">
        <Line><B>한 가지 파장</B>: 처음부터 끝까지 같은 파장으로 듣습니다. 1분부터 45분까지 고를 수 있어요.</Line>
        <Line><B>흐름 (원본)</B>: 파장이 정해진 순서대로 천천히 바뀝니다. 시간을 줄이지 않고 처음 만든 길이 그대로 들려요.</Line>
      </Step>

      <Step n="4" title="파장 고르기">
        <Row k="감마 40Hz" v="또렷하게 깨어 있기" />
        <Row k="베타 14Hz" v="긴장 풀기, 생각 정리" />
        <Row k="알파 10Hz" v="편안하면서 깨어 있기 · 처음이라면 여기서 시작" />
        <Row k="세타 6Hz" v="생각 가라앉히기" />
        <Row k="세타·델타 4Hz" v="깊은 이완, 잠들기 직전" />
        <Row k="델타 3Hz" v="깊이 쉬기" />
        <Row k="직접" v="1~40Hz 사이에서 원하는 값을 넣습니다" />
        <Line>세타·델타처럼 낮은 파장은 졸음이 올 수 있어요. 쉬는 시간이나 잠들기 전에 들어 주세요.</Line>
      </Step>

      <Step n="5" title="기준음 고르기">
        <Line>기준음은 귀에 들리는 소리의 높낮이입니다. 숫자가 낮을수록 낮고 차분한 소리, 높을수록 맑고 또렷한 소리예요.</Line>
        <Line>10가지 중에 고르거나, '직접'을 눌러 20~400Hz 사이에서 막대와 −·+ 버튼으로 1Hz씩 맞출 수 있어요.</Line>
        <Line>100Hz보다 낮은 소리는 오버이어 헤드폰이나 귀를 막는 커널형 이어폰으로 들어 주세요.</Line>
      </Step>

      <Step n="6" title="소리 방식">
        <Line>바이노럴과 아이소크로닉 두 가지가 있어요. 들어 보고 더 편한 쪽을 고르세요.</Line>
      </Step>

      <Step n="7" title="배경 소리">
        <Row k="핑크 소음" v="고르게 내리는 빗소리처럼 부드러운 소리" />
        <Row k="브라운 소음" v="멀리 파도나 폭포처럼 낮고 묵직한 소리" />
        <Row k="없음" v="주파수 소리만 듣기" />
      </Step>

      <Step n="8" title="듣는 동안">
        <Line>잠시 멈춤을 누르면 소리가 멈추고, 이어 하기를 누르면 그 자리에서 다시 시작해요.</Line>
        <Line>머리가 무겁거나 어지럽거나 불편하면 바로 마치기를 누르세요.</Line>
        <Line>고른 설정은 기억해 두었다가 다음에 그대로 쓸게요.</Line>
      </Step>

      <Btn title="알겠어요" onPress={back} />
    </Screen>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <View style={st.step}>
      <View style={st.head}><Text style={st.num}>{n}</Text><Text style={st.title}>{title}</Text></View>
      <View style={{ gap: 6 }}>{children}</View>
    </View>
  );
}
function Line({ children }: { children: React.ReactNode }) {
  return <Text style={st.line}>{children}</Text>;
}
function B({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontWeight: '700', color: C.ink }}>{children}</Text>;
}
function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={st.row}>
      <Text style={st.k}>{k}</Text>
      <Text style={st.v}>{v}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  step: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 16, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.soft, color: C.strong, textAlign: 'center', lineHeight: 26, fontFamily: F.body, fontWeight: '700', overflow: 'hidden' },
  title: { fontFamily: F.title, fontSize: 17, fontWeight: '700', color: C.ink },
  line: { fontFamily: F.body, fontSize: 14, color: C.ink, lineHeight: 21 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  k: { width: 96, fontFamily: F.body, fontSize: 13.5, fontWeight: '700', color: C.strong },
  v: { flex: 1, fontFamily: F.body, fontSize: 13.5, color: C.ink, lineHeight: 20 },
});
