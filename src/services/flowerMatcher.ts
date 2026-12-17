
import { flowers, type Flower } from '../data/flowers';

export type FlowerMatchResult = {
  flower: Flower | null;
  matchType: 'exact' | 'alias' | 'none';
};

// 도감 이름과 다르게 표현될 수 있는 꽃 이름
const FLOWER_ALIASES: Record<string, string[]> = {
  장미: ['장미꽃', '로즈', 'rose'],
  튤립: ['튤립꽃', 'tulip'],
  코스모스: ['코스모스꽃', 'cosmos'],
  해바라기: ['해바라기꽃', 'sunflower'],
  민들레: ['민들레꽃', 'dandelion'],
  데이지: ['데이지꽃', 'daisy'],
  벚꽃: ['벚나무꽃', '벚나무', 'cherry blossom'],
  수국: ['수국꽃', 'hydrangea'],
  라벤더: ['라벤더꽃', 'lavender'],
  동백꽃: ['동백', 'camellia'],
  백합: ['백합꽃', 'lily'],
  안개꽃: ['안개', 'babys breath', "baby's breath"],
  무궁화: ['무궁화꽃', 'rose of sharon'],
  작약: ['작약꽃', 'peony'],
  금잔화: ['금잔화꽃', 'calendula'],
  팬지: ['팬지꽃', 'pansy'],
  제비꽃: ['제비꽃꽃', 'violet'],
  아네모네: ['아네모네꽃', 'anemone'],
  아이리스: ['붓꽃', 'iris'],
  프리지아: ['프리지어', 'freesia'],
  히아신스: ['히아신스꽃', 'hyacinth'],
  수선화: ['수선화꽃', 'daffodil', 'narcissus'],
  카네이션: ['카네이션꽃', 'carnation'],
  매화: ['매화꽃', '매실나무꽃', 'plum blossom'],
  복수초: ['복수초꽃', 'adonis'],
  접시꽃: ['접시꽃꽃', 'hollyhock'],
  클로버: ['토끼풀', 'clover'],
  양귀비: ['양귀비꽃', 'poppy'],
  초롱꽃: ['초롱꽃꽃', 'bellflower'],
  물망초: ['물망초꽃', 'forget me not'],
};

// 공백, 일부 문장부호, 대소문자 차이 정리
function normalizeFlowerName(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s\-_.']/g, '');
}

// AI 이름을 도감 데이터와 비교
export function matchFlowerName(
  aiName: string | null | undefined
): FlowerMatchResult {
  if (!aiName || !aiName.trim()) {
    return {
      flower: null,
      matchType: 'none',
    };
  }

  const normalized = normalizeFlowerName(aiName);

  // 1. 도감 이름과 정확하게 일치
  const exactFlower = flowers.find(
    (flower) =>
      normalizeFlowerName(flower.name) === normalized ||
      (flower.scientificName.trim().length > 0 &&
        normalizeFlowerName(flower.scientificName) === normalized)
  );

  if (exactFlower) {
    return {
      flower: exactFlower,
      matchType: 'exact',
    };
  }

  // 2. 미리 정의한 별칭과 일치
  const aliasFlower = flowers.find((flower) => {
    const aliases = FLOWER_ALIASES[flower.name] ?? [];

    return aliases.some(
      (alias) => normalizeFlowerName(alias) === normalized
    );
  });

  if (aliasFlower) {
    return {
      flower: aliasFlower,
      matchType: 'alias',
    };
  }

  // 3. 임의의 부분 문자열은 자동 연결하지 않음
  // 예: 비슷한 이름의 다른 꽃을 잘못 해금하지 않도록 방지
  return {
    flower: null,
    matchType: 'none',
  };
}
