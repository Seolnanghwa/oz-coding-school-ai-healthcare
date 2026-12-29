import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { API_URL } from './api';
import { getToken } from './session';

export type Shot = { uri: string; mime: string; name: string };

/** 사진 찍기: 휴대폰 앱은 카메라, 웹은 카메라·사진 선택 창. 취소하면 null */
export async function takePhoto(): Promise<Shot | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, allowsEditing: false };
  let res: ImagePicker.ImagePickerResult;
  if (Platform.OS === 'web') {
    res = await ImagePicker.launchImageLibraryAsync(opts);
  } else {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
    res = await ImagePicker.launchCameraAsync(opts);
  }
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  const mime = a.mimeType ?? 'image/jpeg';
  return { uri: a.uri, mime, name: a.fileName ?? `photo.${mime.includes('png') ? 'png' : 'jpg'}` };
}

/** 담뱃갑·영수증 사진 → 브랜드·가격 (서버에서 글자 읽기 후 정리) */
export async function scanPhoto(shot: Shot, kind: 'PACK' | 'RECEIPT', smokingEventId?: number | null) {
  const fd = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(shot.uri)).blob();
    fd.append('file', blob, shot.name);
  } else {
    fd.append('file', { uri: shot.uri, name: shot.name, type: shot.mime } as any);
  }
  fd.append('kind', kind);
  if (smokingEventId) fd.append('smoking_event_id', String(smokingEventId));
  const t = await getToken();
  const res = await fetch(`${API_URL}/api/v1/ocr/scan`, { method: 'POST', headers: t ? { Authorization: `Bearer ${t}` } : {}, body: fd });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body?.error?.message ?? '사진을 읽지 못했어요');
  return body.data as { matched: boolean; product: any; price: number; quantity: number; message: string };
}
