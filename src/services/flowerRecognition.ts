
import { supabase } from './supabase';

export type RecognitionConfidence = 'high' | 'medium' | 'low';

export type FlowerRecognitionResult = {
  success: boolean;
  isFlower: boolean;
  name: string;
  confidence: RecognitionConfidence;
  reason: string;
  matchedFlowerName: string | null;
};

async function ensureAuthenticated(): Promise<void> {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.error(
        '[FLORÉ] Supabase 세션 조회 오류:',
        error.message
      );
    }

    if (!error && data.session) {
      return;
    }

    // 세션이 없거나 세션 조회에 실패한 경우
    // 익명 로그인을 다시 시도한다.
    const { data: signInData, error: signInError } =
      await supabase.auth.signInAnonymously();

    if (signInError) {
      console.error(
        '[FLORÉ] Supabase 익명 로그인 오류:',
        signInError.message
      );

      throw new Error(
        `Supabase 익명 로그인 실패: ${signInError.message}`
      );
    }

    if (!signInData.session) {
      throw new Error(
        'Supabase 인증 세션이 생성되지 않았어요.'
      );
    }
  } catch (error) {
    console.error(
      '[FLORÉ] AI 인증 처리 오류:',
      error
    );

    if (error instanceof Error) {
      throw new Error(
        `AI 인증에 실패했어요. ${error.message}`
      );
    }

    throw new Error(
      'AI 인증에 실패했어요. 네트워크와 Supabase 설정을 확인해 주세요.'
    );
  }
}

async function getFunctionErrorMessage(
  error: unknown
): Promise<string> {
  const fallback =
    'AI 서버에 연결하지 못했어요. 인증 및 함수 배포 상태를 확인해 주세요.';

  if (!error || typeof error !== 'object') {
    return fallback;
  }

  const functionError = error as {
    message?: string;
    context?: Response;
  };

  const context = functionError.context;

  if (context && typeof context.json === 'function') {
    try {
      const details = await context.json();

      if (
        details &&
        typeof details.error === 'string'
      ) {
        return details.error;
      }

      if (
        details &&
        typeof details.message === 'string'
      ) {
        return details.message;
      }
    } catch {
      // JSON 응답이 아닌 경우 기본 오류 메시지를 사용한다.
    }
  }

  return functionError.message || fallback;
}

export async function recognizeFlower(
  imageBase64: string,
  mimeType: string,
  flowerNames: string[]
): Promise<FlowerRecognitionResult> {
  if (!imageBase64 || !imageBase64.trim()) {
    throw new Error(
      'AI 분석에 사용할 이미지가 없어요.'
    );
  }

  if (!mimeType || !mimeType.trim()) {
    throw new Error(
      '이미지 형식을 확인할 수 없어요.'
    );
  }

  // 1. Supabase 인증 확인
  await ensureAuthenticated();

  // 2. 기존 AI Edge Function 호출
  let data: any;

  try {
    const response = await supabase.functions.invoke(
      'recognize-flower',
      {
        body: {
          action: 'recognize',
          imageBase64,
          mimeType,
          flowerNames,
        },
      }
    );

    if (response.error) {
      console.error(
        '[FLORÉ] 꽃 인식 함수 호출 오류:',
        response.error
      );

      const message = await getFunctionErrorMessage(
        response.error
      );

      throw new Error(message);
    }

    data = response.data;
  } catch (error) {
    console.error(
      '[FLORÉ] AI 꽃 인식 요청 실패:',
      error
    );

    if (error instanceof Error) {
      throw error;
    }

    throw new Error(
      'AI 꽃 인식 서버 요청 중 오류가 발생했어요.'
    );
  }

  // 3. AI 분석 결과 확인
  if (!data || data.success !== true) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : 'AI 분석에 실패했어요.'
    );
  }

  // 4. 기존 결과 구조 유지
  return {
    success: true,
    isFlower: data.isFlower === true,
    name:
      typeof data.name === 'string'
        ? data.name
        : '알 수 없음',
    confidence:
      data.confidence === 'high' ||
      data.confidence === 'medium'
        ? data.confidence
        : 'low',
    reason:
      typeof data.reason === 'string'
        ? data.reason
        : '',
    matchedFlowerName:
      typeof data.matchedFlowerName === 'string'
        ? data.matchedFlowerName
        : null,
  };
}
