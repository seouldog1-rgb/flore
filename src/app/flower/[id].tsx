
import React, { useCallback, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import { type Flower } from '../../data/flowers';

import {
  getFlowerByIdWithCustom,
} from '../../services/customFlowerStorage';

import {
  getFlowerPhotos,
  getPhotosByFlowerId,
} from '../../services/photoStorage';

import type { FlowerPhoto } from '../../types/photo';

import {
  getFlowerImage,
} from '../../constants/flowerImages';

// ========================================
// FLORÉ 색상
// ========================================

const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#777570';
const LINE = 'rgba(39,39,37,0.28)';

// ========================================
// 배경 효과 설정
// ========================================

const BACKGROUND_BLUR = 14;
const BACKGROUND_OVERLAY_OPACITY = 0.48;
const GRAIN_COUNT = 1100;
const GRAIN_OPACITY = 0.19;

const grayscaleStyle: ImageStyle =
  Platform.OS === 'web'
    ? ({
        filter: 'grayscale(100%)',
      } as ImageStyle)
    : {};

// ========================================
// 배경 이미지
// ========================================

function BotanicalBackgroundImage({
  source,
  style,
}: {
  source: ImageSourcePropType;
  style: StyleProp<ImageStyle>;
}) {
  return (
    <Image
      source={source}
      style={[style, grayscaleStyle]}
      resizeMode="cover"
      blurRadius={BACKGROUND_BLUR}
    />
  );
}

// ========================================
// 노이즈 텍스처
// ========================================

type GrainDot = {
  x: number;
  y: number;
  size: number;
  opacity: number;
};

function createGrainDots(count: number): GrainDot[] {
  const dots: GrainDot[] = [];
  let seed = 13579;

  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    dots.push({
      x: random(),
      y: random(),
      size: 0.4 + random() * 1.2,
      opacity: 0.15 + random() * 0.6,
    });
  }

  return dots;
}

function GrainOverlay({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  const dots = useMemo(
    () => createGrainDots(GRAIN_COUNT),
    []
  );

  if (width <= 0 || height <= 0) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFillObject,
        {
          overflow: 'hidden',
          opacity: GRAIN_OPACITY,
        },
      ]}
    >
      {dots.map((dot, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            left: dot.x * width,
            top: dot.y * height,
            width: dot.size,
            height: dot.size,
            borderRadius: dot.size / 2,
            backgroundColor: INK,
            opacity: dot.opacity,
          }}
        />
      ))}
    </View>
  );
}

// ========================================
// 꽃 상세 화면
// ========================================

export default function FlowerDetailScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const { width } = useWindowDimensions();
  const flowerId = Number(id);

  const [flower, setFlower] =
    useState<Flower | null>(null);

  const [photos, setPhotos] =
    useState<FlowerPhoto[]>([]);

  const [isDiscovered, setIsDiscovered] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState(false);

  const [backgroundSize, setBackgroundSize] =
    useState({
      width: 0,
      height: 0,
    });

  // ========================================
  // 꽃 정보 및 사진 불러오기
  // ========================================

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadFlowerData = async () => {
        try {
          setLoading(true);
          setLoadError(false);

          const [
            foundFlower,
            allPhotos,
            flowerPhotos,
          ] = await Promise.all([
            getFlowerByIdWithCustom(flowerId),
            getFlowerPhotos(),
            getPhotosByFlowerId(flowerId),
          ]);

          const discovered =
            (foundFlower?.discovered ?? false) ||
            allPhotos.some(
              (photo) =>
                photo.flowerId === flowerId
            );

          if (active) {
            setFlower(foundFlower ?? null);
            setPhotos(flowerPhotos);
            setIsDiscovered(discovered);
          }
        } catch (error) {
          console.error(
            '꽃 상세 정보 조회 실패:',
            error
          );

          if (active) {
            setFlower(null);
            setPhotos([]);
            setIsDiscovered(false);
            setLoadError(true);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadFlowerData();

      return () => {
        active = false;
      };
    }, [flowerId])
  );

  // ========================================
  // 뒤로가기
  // ========================================

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/collection');
    }
  };

  // ========================================
  // 로딩 화면
  // ========================================

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <ActivityIndicator color={INK} />

          <Text style={styles.emptyTitle}>
            꽃 정보를 불러오는 중...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ========================================
  // 오류 또는 미발견 꽃
  // ========================================

  if (loadError || !flower || !isDiscovered) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons
            name={
              loadError
                ? 'alert-circle-outline'
                : 'lock-closed-outline'
            }
            size={40}
            color={INK}
          />

          <Text style={styles.emptyTitle}>
            {loadError
              ? '꽃 정보를 불러오지 못했어요.'
              : '아직 발견하지 않은 꽃이에요.'}
          </Text>

          <TouchableOpacity
            style={styles.backButtonFilled}
            onPress={goBack}
          >
            <Text style={styles.backButtonText}>
              도감으로 돌아가기
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ========================================
  // 꽃 이미지 선택
  // ========================================

  const isCustomFlower = flower.id >= 1000;

  const latestPhoto =
    photos.length > 0
      ? [...photos].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        )[0]
      : null;

  const photoSource = latestPhoto
    ? { uri: latestPhoto.uri }
    : undefined;

  const illustrationSource = isCustomFlower
    ? undefined
    : getFlowerImage(flower.name);

  const mainImage =
    photoSource ?? illustrationSource;

  const isCompact = width < 390;

  // ========================================
  // 정보 수정 화면 이동
  // ========================================

  const goToEdit = () => {
    router.push({
      pathname: '/flower/edit/[id]',
      params: {
        id: String(flower.id),
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 배경 이미지 + 블러 + 노이즈 */}
        <View
          style={styles.backgroundLayer}
          pointerEvents="none"
          onLayout={(event) => {
            const { width, height } =
              event.nativeEvent.layout;

            if (
              width !== backgroundSize.width ||
              height !== backgroundSize.height
            ) {
              setBackgroundSize({
                width,
                height,
              });
            }
          }}
        >
          {mainImage ? (
            <>
              <BotanicalBackgroundImage
                source={mainImage}
                style={styles.backgroundImage}
              />

              <View
                style={[
                  styles.backgroundOverlay,
                  {
                    backgroundColor:
                      `rgba(248,247,242,${BACKGROUND_OVERLAY_OPACITY})`,
                  },
                ]}
              />

              <GrainOverlay
                width={backgroundSize.width}
                height={backgroundSize.height}
              />
            </>
          ) : (
            <View style={styles.backgroundFallback}>
              <Ionicons
                name="flower-outline"
                size={260}
                color="#D8D6CF"
              />

              <GrainOverlay
                width={backgroundSize.width}
                height={backgroundSize.height}
              />
            </View>
          )}
        </View>

        {/* 상세 화면 콘텐츠 */}
        <View style={styles.content}>

          {/* 헤더 */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={goBack}
              style={styles.headerButton}
            >
              <Ionicons
                name="arrow-back"
                size={23}
                color={INK}
              />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>
              FLORÉ · BOTANICAL ARCHIVE
            </Text>

            <Ionicons
              name="book-outline"
              size={22}
              color={INK}
            />
          </View>

          {/* 표본 번호 */}
          <Text style={styles.specimenNumber}>
            NO. {String(flower.id).padStart(3, '0')}
          </Text>

          {/* 꽃 이름 */}
          <View style={styles.titleSection}>
            <Text
              style={[
                styles.flowerName,
                isCompact && styles.compactFlowerName,
              ]}
            >
              {flower.name}
            </Text>

            <Text style={styles.scientificName}>
              {flower.scientificName ||
                'Botanical Specimen'}
            </Text>

            <Text style={styles.subtitle}>
              {flower.meaning || '나의 꽃 기록'}
            </Text>

            {/* 사용자 등록 꽃 표시만 유지 */}
            {isCustomFlower && (
              <Text style={styles.customLabel}>
                PERSONAL COLLECTION
              </Text>
            )}
          </View>

          {/* 꽃 정보 + 사진 */}
          <View style={styles.heroSection}>
            <View style={styles.informationColumn}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  꽃말
                </Text>

                <Text style={styles.infoValue}>
                  {flower.meaning ||
                    '정보 준비 중'}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  개화 시기
                </Text>

                <Text style={styles.infoValue}>
                  {flower.bloomingSeason ||
                    '정보 준비 중'}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>
                  학명
                </Text>

                <Text
                  style={[
                    styles.infoValue,
                    styles.italic,
                  ]}
                >
                  {flower.scientificName ||
                    '정보 준비 중'}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.photoFrame,
                isCompact && styles.compactPhotoFrame,
              ]}
            >
              {mainImage ? (
                <Image
                  source={mainImage}
                  style={styles.heroPhoto}
                  resizeMode={
                    photoSource ? 'cover' : 'contain'
                  }
                />
              ) : (
                <View style={styles.noPhoto}>
                  <Ionicons
                    name="flower-outline"
                    size={48}
                    color={MUTED}
                  />
                </View>
              )}
            </View>
          </View>

          {/* 꽃 설명 */}
          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionTitle}>
              설명
            </Text>

            <Text style={styles.descriptionText}>
              {flower.description ||
                '꽃 설명을 준비하고 있어요.'}
            </Text>
          </View>

          {/* 나의 꽃 사진 앨범 */}
          <View style={styles.albumSection}>
            <View style={styles.albumHeader}>
              <Text style={styles.albumTitle}>
                MY FLOWER MEMORIES
              </Text>

              <Text style={styles.photoCount}>
                {photos.length} PHOTOS
              </Text>
            </View>

            <View style={styles.albumDivider} />

            {photos.length === 0 ? (
              <View style={styles.emptyAlbum}>
                <Ionicons
                  name="images-outline"
                  size={30}
                  color={MUTED}
                />

                <Text style={styles.albumEmpty}>
                  아직 등록한 사진이 없어요.
                </Text>

                <Text style={styles.albumGuide}>
                  꽃 사진을 촬영하면 이곳에 표시됩니다.
                </Text>
              </View>
            ) : (
              <View style={styles.photoGrid}>
                {photos.map((photo) => (
                  <View
                    key={photo.id}
                    style={styles.photoItem}
                  >
                    <Image
                      source={{ uri: photo.uri }}
                      style={styles.photoImage}
                      resizeMode="cover"
                    />

                    <Text style={styles.photoDate}>
                      {new Date(
                        photo.createdAt
                      ).toLocaleDateString('ko-KR')}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* 하단 버튼 2개 가로 배치 */}
            <View style={styles.bottomActionRow}>

              {/* 꽃 사진 추가 */}
              <TouchableOpacity
                style={styles.addPhotoButton}
                onPress={() => router.push('/camera')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="camera-outline"
                  size={18}
                  color={PAPER}
                />

                <Text style={styles.addPhotoText}>
                  꽃 사진 추가하기
                </Text>
              </TouchableOpacity>

              {/* 사용자 등록 꽃만 정보 수정 표시 */}
              {isCustomFlower && (
                <TouchableOpacity
                  style={styles.bottomEditButton}
                  onPress={goToEdit}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="create-outline"
                    size={17}
                    color={INK}
                  />

                  <Text style={styles.bottomEditText}>
                    정보 수정
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <Text style={styles.footer}>
            BOTANICAL MEMORIES · FLORÉ
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ========================================
// 스타일
// ========================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PAPER,
  },

  scrollContent: {
    flexGrow: 1,
    position: 'relative',
  },

  backgroundLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },

  backgroundImage: {
    width: '100%',
    height: '100%',
  },

  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248,247,242,0.48)',
  },

  backgroundFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 40,
    minHeight: 780,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 76,
  },

  headerButton: {
    padding: 4,
  },

  headerTitle: {
    color: INK,
    fontSize: 9,
    letterSpacing: 1.2,
  },

  specimenNumber: {
    color: INK,
    fontSize: 11,
    letterSpacing: 1.5,
    marginBottom: 20,
  },

  titleSection: {
    marginBottom: 54,
  },

  flowerName: {
    color: INK,
    fontSize: 49,
    fontWeight: '700',
    letterSpacing: -1,
  },

  compactFlowerName: {
    fontSize: 42,
  },

  scientificName: {
    color: INK,
    fontSize: 17,
    fontStyle: 'italic',
    marginTop: 8,
  },

  subtitle: {
    color: INK,
    fontSize: 14,
    marginTop: 20,
    lineHeight: 23,
  },

  customLabel: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 12,
  },

  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 260,
    marginBottom: 50,
  },

  informationColumn: {
    flex: 1,
    paddingRight: 12,
  },

  infoRow: {
    borderBottomWidth: 1,
    borderBottomColor: LINE,
    paddingVertical: 14,
  },

  infoLabel: {
    color: INK,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },

  infoValue: {
    color: INK,
    fontSize: 12,
    lineHeight: 19,
  },

  italic: {
    fontStyle: 'italic',
  },

  photoFrame: {
    width: '43%',
    height: 245,
    borderWidth: 0,
    padding: 0,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },

  compactPhotoFrame: {
    height: 210,
  },

  heroPhoto: {
    width: '100%',
    height: '100%',
  },

  noPhoto: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  descriptionSection: {
    marginBottom: 65,
  },

  descriptionTitle: {
    color: INK,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 17,
  },

  descriptionText: {
    color: INK,
    fontSize: 14,
    lineHeight: 25,
    maxWidth: '88%',
  },

  albumSection: {
    marginTop: 10,
    marginBottom: 45,
  },

  albumHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  albumTitle: {
    color: INK,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },

  photoCount: {
    color: MUTED,
    fontSize: 10,
  },

  albumDivider: {
    height: 1,
    backgroundColor: LINE,
    marginTop: 13,
    marginBottom: 20,
  },

  emptyAlbum: {
    alignItems: 'center',
    paddingVertical: 25,
  },

  albumEmpty: {
    color: INK,
    fontSize: 13,
    marginTop: 12,
  },

  albumGuide: {
    color: MUTED,
    fontSize: 11,
    marginTop: 7,
  },

  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  photoItem: {
    width: '30%',
    marginBottom: 12,
  },

  photoImage: {
    width: '100%',
    aspectRatio: 1,
  },

  photoDate: {
    color: MUTED,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
  },

  // 하단 버튼 가로 배치
  bottomActionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginTop: 22,
  },

  // 사진 추가 버튼
  addPhotoButton: {
    flex: 2,
    minWidth: 0,
    backgroundColor: INK,
    paddingVertical: 15,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  addPhotoText: {
    color: PAPER,
    fontSize: 12,
    fontWeight: '600',
  },

  // 정보 수정 버튼
  bottomEditButton: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: INK,
    backgroundColor: 'rgba(248,247,242,0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 15,
    paddingHorizontal: 6,
  },

  bottomEditText: {
    color: INK,
    fontSize: 12,
    fontWeight: '600',
  },

  footer: {
    color: INK,
    fontSize: 10,
    letterSpacing: 2,
    textAlign: 'center',
  },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  emptyTitle: {
    color: INK,
    fontSize: 16,
    marginTop: 20,
    textAlign: 'center',
  },

  backButtonFilled: {
    backgroundColor: INK,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 25,
  },

  backButtonText: {
    color: PAPER,
    fontSize: 14,
  },
});
