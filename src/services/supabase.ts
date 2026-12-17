
import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createClient,
  type SupportedStorage,
} from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL;

const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Supabase 환경 변수가 설정되지 않았습니다. .env 파일을 확인해 주세요.'
  );
}

// Expo Router의 서버 렌더링에서는 window가 존재하지 않는다.
const isWeb = Platform.OS === 'web';
const isBrowser =
  isWeb && typeof window !== 'undefined';

// 서버 렌더링 전용 저장소.
// 브라우저나 모바일의 실제 로그인 정보를 변경하지 않는다.
const serverStorage: SupportedStorage = {
  getItem: async (_key: string): Promise<string | null> => {
    return null;
  },

  setItem: async (
    _key: string,
    _value: string
  ): Promise<void> => {
    // 서버 렌더링에서는 인증 정보를 저장하지 않는다.
  },

  removeItem: async (_key: string): Promise<void> => {
    // 서버 렌더링에서는 인증 정보를 삭제하지 않는다.
  },
};

// 브라우저에서는 localStorage를 사용한다.
// 실제 접근 시점에도 window 존재 여부를 확인한다.
const webStorage: SupportedStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.localStorage.getItem(key);
  },

  setItem: async (
    key: string,
    value: string
  ): Promise<void> => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(key, value);
  },

  removeItem: async (key: string): Promise<void> => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.removeItem(key);
  },
};

// 플랫폼별 인증 저장소 선택
const authStorage: SupportedStorage = isWeb
  ? isBrowser
    ? webStorage
    : serverStorage
  : AsyncStorage;

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      storage: authStorage,
      autoRefreshToken: !isWeb || isBrowser,
      persistSession: !isWeb || isBrowser,
      detectSessionInUrl: false,
    },
  }
);

if (__DEV__) {
  console.log(
    '[FLORÉ] Supabase 초기화:',
    isWeb
      ? isBrowser
        ? '웹 브라우저'
        : '웹 서버 렌더링'
      : Platform.OS
  );
}
