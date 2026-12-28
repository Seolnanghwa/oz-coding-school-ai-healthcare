import type { ImageSourcePropType } from 'react-native';

/** 시연 계정의 '가상 데이터' 사진 자리에 넣는 그림 (실제 사진이 아니라 앱에 들어 있는 그림) */
const DEMO: Record<string, ImageSourcePropType[]> = {
  PACK: [require('../../assets/images/demo/pack_1.jpg'), require('../../assets/images/demo/pack_2.jpg'), require('../../assets/images/demo/pack_3.jpg'), require('../../assets/images/demo/pack_4.jpg')],
  SINGLE: [require('../../assets/images/demo/single_1.jpg'), require('../../assets/images/demo/single_2.jpg'), require('../../assets/images/demo/single_3.jpg'), require('../../assets/images/demo/single_4.jpg')],
  BUTT: [require('../../assets/images/demo/butt_1.jpg'), require('../../assets/images/demo/butt_2.jpg'), require('../../assets/images/demo/butt_3.jpg'), require('../../assets/images/demo/butt_4.jpg')],
  PURCHASE: [require('../../assets/images/demo/purchase_1.jpg'), require('../../assets/images/demo/purchase_2.jpg'), require('../../assets/images/demo/purchase_3.jpg')],
};

const BY_LABEL: Record<string, string> = { '담뱃갑 사진': 'PACK', '한 개비 사진': 'SINGLE', '꽁초 사진': 'BUTT', '산 담배 사진': 'PURCHASE' };

export function demoPhoto(kind: string, n: number): ImageSourcePropType | null {
  const k = BY_LABEL[kind] ?? kind;
  const list = DEMO[k];
  return list ? list[Math.abs(n) % list.length] : null;
}
