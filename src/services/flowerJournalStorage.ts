
import AsyncStorage from '@react-native-async-storage/async-storage';

const JOURNAL_STORAGE_KEY = 'flore_flower_journals';

export type FlowerJournal = {
  id: string;
  flowerId: number;
  flowerName: string;
  discoveredDate: string;
  location: string;
  memo: string;
  createdAt: string;
  updatedAt: string;
};

export type FlowerJournalInput = {
  flowerId: number;
  flowerName: string;
  discoveredDate: string;
  location: string;
  memo: string;
};

// 저장된 일지 전체 조회
export async function getFlowerJournals(): Promise<FlowerJournal[]> {
  try {
    const stored = await AsyncStorage.getItem(
      JOURNAL_STORAGE_KEY
    );

    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return (parsed as FlowerJournal[]).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );
  } catch (error) {
    console.error('꽃 일지 조회 실패:', error);
    throw error;
  }
}

// 일지 전체 저장
async function saveJournals(
  journals: FlowerJournal[]
): Promise<void> {
  await AsyncStorage.setItem(
    JOURNAL_STORAGE_KEY,
    JSON.stringify(journals)
  );
}

// 새 일지 등록
export async function addFlowerJournal(
  input: FlowerJournalInput
): Promise<FlowerJournal> {
  const journals = await getFlowerJournals();
  const now = new Date().toISOString();

  const newJournal: FlowerJournal = {
    id: `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`,
    flowerId: input.flowerId,
    flowerName: input.flowerName.trim(),
    discoveredDate: input.discoveredDate,
    location: input.location.trim(),
    memo: input.memo.trim(),
    createdAt: now,
    updatedAt: now,
  };

  await saveJournals([newJournal, ...journals]);

  return newJournal;
}

// 기존 일지 수정
export async function updateFlowerJournal(
  id: string,
  input: FlowerJournalInput
): Promise<FlowerJournal> {
  const journals = await getFlowerJournals();

  const existing = journals.find(
    (journal) => journal.id === id
  );

  if (!existing) {
    throw new Error('수정할 꽃 일지를 찾을 수 없습니다.');
  }

  const updated: FlowerJournal = {
    ...existing,
    flowerId: input.flowerId,
    flowerName: input.flowerName.trim(),
    discoveredDate: input.discoveredDate,
    location: input.location.trim(),
    memo: input.memo.trim(),
    updatedAt: new Date().toISOString(),
  };

  await saveJournals(
    journals.map((journal) =>
      journal.id === id ? updated : journal
    )
  );

  return updated;
}

// 일지 삭제
export async function deleteFlowerJournal(
  id: string
): Promise<void> {
  const journals = await getFlowerJournals();

  await saveJournals(
    journals.filter((journal) => journal.id !== id)
  );
}

// 특정 꽃의 일지만 조회
export async function getJournalsByFlowerId(
  flowerId: number
): Promise<FlowerJournal[]> {
  const journals = await getFlowerJournals();

  return journals.filter(
    (journal) => journal.flowerId === flowerId
  );
}
