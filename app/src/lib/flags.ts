import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** 한 번만 보여 줄 안내 등 작은 표시를 기기에 남긴다 */
export async function getFlag(key: string): Promise<boolean> {
  try {
    const v = Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) : await SecureStore.getItemAsync(key);
    return v === '1';
  } catch {
    return false;
  }
}

export async function setFlag(key: string) {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, '1');
    else await SecureStore.setItemAsync(key, '1');
  } catch {
    // 저장이 안 되면 다음에 다시 보여 준다
  }
}
