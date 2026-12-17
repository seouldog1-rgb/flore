
import React, { useCallback, useState } from 'react';

import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import { COLORS, SPACING, RADIUS } from '../constants/theme';

import { flowers, type Flower } from '../data/flowers';

import { getFlowerPhotos } from '../services/photoStorage';

import { getAllFlowers } from '../services/customFlowerStorage';

import type { FlowerPhoto } from '../types/photo';

export default function AlbumScreen() {
  const router = useRouter();

  const [photos, setPhotos] = useState<FlowerPhoto[]>([]);

  // 기본 도감 + 사용자 등록 꽃
  const [allFlowers, setAllFlowers] =
    useState<Flower[]>(flowers);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // 앨범 화면에 들어올 때마다
  // 꽃 목록과 사진을 함께 불러오기
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadAlbumData = async () => {
        try {
          setLoading(true);
          setLoadError(false);

          const [flowerData, photoData] =
            await Promise.all([
              getAllFlowers(),
              getFlowerPhotos(),
            ]);

          if (active) {
            setAllFlowers(flowerData);
            setPhotos(photoData);
          }
        } catch (error) {
          console.error(
            '앨범 데이터 조회 오류:',
            error
          );

          if (active) {
            setLoadError(true);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadAlbumData();

      return () => {
        active = false;
      };
    }, [])
  );

  // 새로고침 후에도 안전하게 뒤로가기
  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  // 기본 꽃 + 직접 등록한 꽃에서 이름 조회
  const getFlowerName = (flowerId: number) => {
    return (
      allFlowers.find(
        (flower) => flower.id === flowerId
      )?.name ?? '알 수 없는 꽃'
    );
  };

  // 직접 등록한 꽃인지 확인
  const isCustomFlower = (flowerId: number) => {
    return flowerId >= 1000;
  };

  // 사진을 누르면 꽃 상세 화면으로 이동
  const openFlowerDetail = (flowerId: number) => {
    router.push({
      pathname: '/flower/[id]',
      params: {
        id: String(flowerId),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* 상단 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleGoBack}
            activeOpacity={0.7}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={COLORS.text}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            나의 꽃 앨범
          </Text>

          <Ionicons
            name="images-outline"
            size={25}
            color={COLORS.text}
          />
        </View>

        {/* 앨범 제목 */}
        <Text style={styles.title}>
          My Flower Album
        </Text>

        <Text style={styles.subtitle}>
          내가 만난 꽃들의 순간을 모아보세요.
        </Text>

        {/* 사진 개수 */}
        <Text style={styles.count}>
          총 {photos.length}장의 사진
        </Text>

        {/* 사진 불러오는 중 */}
        {loading ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="images-outline"
              size={48}
              color={COLORS.muted}
            />

            <Text style={styles.emptyText}>
              사진을 불러오는 중...
            </Text>
          </View>
        ) : loadError ? (
          /* 데이터 조회 오류 */
          <View style={styles.emptyContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={48}
              color={COLORS.muted}
            />

            <Text style={styles.emptyText}>
              앨범 정보를 불러오지 못했어요.
            </Text>

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.replace('/album')}
              activeOpacity={0.8}
            >
              <Text style={styles.addButtonText}>
                다시 시도하기
              </Text>
            </TouchableOpacity>
          </View>
        ) : photos.length === 0 ? (
          /* 사진이 없는 경우 */
          <View style={styles.emptyContainer}>
            <Ionicons
              name="flower-outline"
              size={60}
              color={COLORS.muted}
            />

            <Text style={styles.emptyText}>
              아직 기록한 꽃 사진이 없어요.
            </Text>

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/camera')}
              activeOpacity={0.8}
            >
              <Text style={styles.addButtonText}>
                첫 꽃 기록하기
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* 저장된 사진 목록 */
          <View style={styles.grid}>
            {photos.map((photo) => (
              <TouchableOpacity
                key={photo.id}
                style={styles.photoCard}
                onPress={() =>
                  openFlowerDetail(photo.flowerId)
                }
                activeOpacity={0.8}
              >
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.photoImage}
                  resizeMode="cover"
                />

                <Text style={styles.flowerName}>
                  {getFlowerName(photo.flowerId)}
                </Text>

                {isCustomFlower(photo.flowerId) && (
                  <Text style={styles.customLabel}>
                    ✦ 직접 등록
                  </Text>
                )}

                <Text style={styles.dateText}>
                  {new Date(
                    photo.createdAt
                  ).toLocaleDateString('ko-KR')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  content: {
    padding: SPACING.lg,
    paddingBottom: 50,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },

  title: {
    fontSize: 27,
    fontWeight: '600',
    color: COLORS.text,
  },

  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.muted,
  },

  count: {
    marginTop: 32,
    marginBottom: 20,
    fontSize: 14,
    color: COLORS.text,
  },

  emptyContainer: {
    marginTop: 80,
    alignItems: 'center',
    gap: 20,
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
  },

  addButton: {
    backgroundColor: COLORS.text,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },

  addButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  photoCard: {
    width: '47%',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    paddingBottom: 12,
  },

  photoImage: {
    width: '100%',
    aspectRatio: 1,
  },

  flowerName: {
    marginTop: 10,
    marginHorizontal: 10,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },

  // 사용자 등록 꽃 표시
  customLabel: {
    marginTop: 5,
    marginHorizontal: 10,
    fontSize: 11,
    color: COLORS.success,
  },

  dateText: {
    marginTop: 4,
    marginHorizontal: 10,
    fontSize: 12,
    color: COLORS.muted,
  },
});
