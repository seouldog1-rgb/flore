
import AsyncStorage from '@react-native-async-storage/async-storage';

import { flowers, type Flower } from '../data/flowers';

const STORAGE_KEY = 'flore_custom_flowers';

const CUSTOM_ID_START = 1000;

// 사용자 등록 꽃 목록 불러오기
export async function getCustomFlowers(): Promise<Flower[]> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return [];
    }

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is Flower =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'number' &&
        Number.isInteger(item.id) &&
        item.id >= CUSTOM_ID_START &&
        typeof item.name === 'string' &&
        typeof item.scientificName === 'string' &&
        typeof item.meaning === 'string' &&
        typeof item.bloomingSeason === 'string' &&
        typeof item.description === 'string' &&
        item.discovered === true
    );
  } catch (error) {
    console.error('사용자 꽃 목록 조회 실패:', error);
    throw new Error('등록한 꽃 목록을 불러오지 못했어요.');
  }
}

// 꽃 이름 비교용 정규화
function normalizeName(name: string): string {
  return name
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

export type AddCustomFlowerInput = {
  name: string;
  scientificName?: string;
  meaning?: string;
  bloomingSeason?: string;
  description?: string;
};

export type UpdateCustomFlowerInput = AddCustomFlowerInput;

// 꽃 이름 유효성 검사
function validateFlowerName(name: string): string {
  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error('꽃 이름을 입력해 주세요.');
  }

  if (trimmedName.length > 60) {
    throw new Error('꽃 이름은 60자 이내로 입력해 주세요.');
  }

  return trimmedName;
}

// 기본 도감과 이름 중복 검사
function checkDefaultFlowerDuplicate(name: string): void {
  const normalized = normalizeName(name);

  const exists = flowers.some(
    (flower) =>
      normalizeName(flower.name) === normalized
  );

  if (exists) {
    throw new Error('이미 기본 도감에 등록된 꽃이에요.');
  }
}

// 새로운 꽃 등록
export async function addCustomFlower(
  input: AddCustomFlowerInput
): Promise<Flower> {
  const name = validateFlowerName(input.name);

  const customFlowers = await getCustomFlowers();
  const normalized = normalizeName(name);

  checkDefaultFlowerDuplicate(name);

  const duplicate = customFlowers.some(
    (flower) =>
      normalizeName(flower.name) === normalized
  );

  if (duplicate) {
    throw new Error('이미 직접 등록한 꽃이에요.');
  }

  const maxId = customFlowers.reduce(
    (max, flower) => Math.max(max, flower.id),
    CUSTOM_ID_START - 1
  );

  const newFlower: Flower = {
    id: maxId + 1,
    name,
    scientificName: input.scientificName?.trim() ?? '',
    meaning: input.meaning?.trim() ?? '',
    bloomingSeason: input.bloomingSeason?.trim() ?? '',
    description: input.description?.trim() ?? '',
    discovered: true,
  };

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([...customFlowers, newFlower])
  );

  return newFlower;
}

// 사용자 등록 꽃 정보 수정
export async function updateCustomFlower(
  id: number,
  input: UpdateCustomFlowerInput
): Promise<Flower> {
  // 기본 도감 수정 방지
  if (!Number.isInteger(id) || id < CUSTOM_ID_START) {
    throw new Error('기본 도감의 꽃은 수정할 수 없어요.');
  }

  const name = validateFlowerName(input.name);

  const customFlowers = await getCustomFlowers();

  const targetIndex = customFlowers.findIndex(
    (flower) => flower.id === id
  );

  if (targetIndex === -1) {
    throw new Error('수정할 꽃을 찾을 수 없어요.');
  }

  checkDefaultFlowerDuplicate(name);

  const normalized = normalizeName(name);

  // 자기 자신은 제외하고 중복 검사
  const duplicate = customFlowers.some(
    (flower) =>
      flower.id !== id &&
      normalizeName(flower.name) === normalized
  );

  if (duplicate) {
    throw new Error('이미 직접 등록한 꽃이에요.');
  }

  const originalFlower = customFlowers[targetIndex];

  const updatedFlower: Flower = {
    ...originalFlower,

    // ID는 변경하지 않음
    id: originalFlower.id,

    name,
    scientificName: input.scientificName?.trim() ?? '',
    meaning: input.meaning?.trim() ?? '',
    bloomingSeason: input.bloomingSeason?.trim() ?? '',
    description: input.description?.trim() ?? '',

    discovered: true,
  };

  const updatedFlowers = [...customFlowers];

  updatedFlowers[targetIndex] = updatedFlower;

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedFlowers)
  );

  return updatedFlower;
}

// 기본 도감 + 사용자 등록 꽃 전체 조회
export async function getAllFlowers(): Promise<Flower[]> {
  const customFlowers = await getCustomFlowers();

  return [...flowers, ...customFlowers];
}

// ID로 꽃 검색
export async function getFlowerByIdWithCustom(
  id: number
): Promise<Flower | undefined> {
  const allFlowers = await getAllFlowers();

  return allFlowers.find(
    (flower) => flower.id === id
  );
}

// 이름으로 꽃 검색
export async function getFlowerByNameWithCustom(
  name: string
): Promise<Flower | undefined> {
  const allFlowers = await getAllFlowers();

  const normalized = normalizeName(name);

  return allFlowers.find(
    (flower) =>
      normalizeName(flower.name) === normalized
  );
}
