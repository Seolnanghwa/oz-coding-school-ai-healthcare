import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'sum_token';
let mem: string | null = null;

export async function getToken(): Promise<string | null> {
  if (mem) return mem;
  try {
    mem = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) ?? null : await SecureStore.getItemAsync(KEY);
  } catch {
    mem = null;
  }
  return mem;
}

export async function setToken(t: string | null) {
  mem = t;
  try {
    if (Platform.OS === 'web') {
      if (t) globalThis.localStorage?.setItem(KEY, t);
      else globalThis.localStorage?.removeItem(KEY);
    } else if (t) await SecureStore.setItemAsync(KEY, t);
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    // 저장이 안 되는 환경이면 메모리에만 둔다
  }
}
