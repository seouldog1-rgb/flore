
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type { FlowerPhoto } from '../types/photo';

const STORAGE_KEY = 'flore_flower_photos';

const DB_NAME = 'flore_photo_database';
const STORE_NAME = 'photos';
const DB_VERSION = 1;

// 웹 환경에서 IndexedDB 열기
function openWebDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB를 사용할 수 없습니다.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(
        request.error ??
          new Error('사진 데이터베이스 연결 실패')
      );
    };
  });
}

// 웹 사진을 Blob으로 변환
async function getImageBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);

  if (!response.ok) {
    throw new Error('사진 데이터를 읽을 수 없습니다.');
  }

  return response.blob();
}

// IndexedDB에 실제 사진 파일 저장
async function saveWebImage(
  photoId: string,
  sourceUri: string
): Promise<void> {
  const blob = await getImageBlob(sourceUri);
  const database = await openWebDatabase();

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(
        STORE_NAME,
        'readwrite'
      );

      transaction.objectStore(STORE_NAME).put(blob, photoId);

      transaction.oncomplete = () => resolve();

      transaction.onerror = () =>
        reject(
          transaction.error ??
            new Error('웹 사진 저장 실패')
        );

      transaction.onabort = () =>
        reject(
          transaction.error ??
            new Error('웹 사진 저장 취소')
        );
    });
  } finally {
    database.close();
  }
}

// IndexedDB에서 사진 파일 불러오기
async function loadWebImage(
  photoId: string
): Promise<string | null> {
  const database = await openWebDatabase();

  try {
    const blob = await new Promise<Blob | undefined>(
      (resolve, reject) => {
        const transaction = database.transaction(
          STORE_NAME,
          'readonly'
        );

        const request = transaction
          .objectStore(STORE_NAME)
          .get(photoId);

        request.onsuccess = () => {
          resolve(request.result as Blob | undefined);
        };

        request.onerror = () => {
          reject(request.error);
        };
      }
    );

    if (!blob) {
      return null;
    }

    return URL.createObjectURL(blob);
  } finally {
    database.close();
  }
}

// 저장된 사진 목록 조회
export async function getFlowerPhotos(): Promise<FlowerPhoto[]> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return [];
    }

    const photos = JSON.parse(saved) as FlowerPhoto[];

    if (Platform.OS !== 'web') {
      return photos;
    }

    // 웹에서는 IndexedDB의 실제 사진을 다시 읽음
    const restoredPhotos = await Promise.all(
      photos.map(async (photo) => {
        try {
          const restoredUri = await loadWebImage(photo.id);

          if (!restoredUri) {
            return null;
          }

          return {
            ...photo,
            uri: restoredUri,
          };
        } catch (error) {
          console.error('웹 사진 복원 실패:', error);
          return null;
        }
      })
    );

    return restoredPhotos.filter(
      (photo): photo is FlowerPhoto => photo !== null
    );
  } catch (error) {
    console.error('사진 목록 조회 실패:', error);
    return [];
  }
}

// 꽃 사진 저장
export async function saveFlowerPhoto(
  sourceUri: string,
  flowerId: number
): Promise<FlowerPhoto> {
  const id = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;

  let savedUri = sourceUri;

  if (Platform.OS === 'web') {
    // 웹에서는 실제 사진 데이터를 IndexedDB에 저장
    await saveWebImage(id, sourceUri);

    // 임시 URL 대신 사진 ID를 기록
    savedUri = `indexeddb:${id}`;
  } else {
    // Android / iOS에서는 앱 내부 파일 저장
    const { Directory, File, Paths } =
      require('expo-file-system');

    const photoDirectory = new Directory(
      Paths.document,
      'flower-photos'
    );

    if (!photoDirectory.exists) {
      photoDirectory.create({
        intermediates: true,
        idempotent: true,
      });
    }

    const source = new File(sourceUri);
    const extension = source.extension || '.jpg';

    const destination = new File(
      photoDirectory,
      `${id}${extension}`
    );

    source.copy(destination);
    savedUri = destination.uri;
  }

  const newPhoto: FlowerPhoto = {
    id,
    flowerId,
    uri: savedUri,
    createdAt: new Date().toISOString(),
  };

  // 저장된 원본 메타데이터를 읽음
  const saved = await AsyncStorage.getItem(STORAGE_KEY);

  const existingPhotos: FlowerPhoto[] = saved
    ? JSON.parse(saved)
    : [];

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([newPhoto, ...existingPhotos])
  );

  // 저장 직후 화면 표시를 위해 웹 URI 복원
  if (Platform.OS === 'web') {
    const restoredUri = await loadWebImage(id);

    return {
      ...newPhoto,
      uri: restoredUri ?? sourceUri,
    };
  }

  return newPhoto;
}

// 꽃 종류별 사진 조회
export async function getPhotosByFlowerId(
  flowerId: number
): Promise<FlowerPhoto[]> {
  const photos = await getFlowerPhotos();

  return photos.filter(
    (photo) => photo.flowerId === flowerId
  );
}
