
import React, { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useFocusEffect,
  useRouter,
} from 'expo-router';

import {
  flowers,
  type Flower,
} from '../data/flowers';

import { getFlowerPhotos } from '../services/photoStorage';

import { getAllFlowers } from '../services/customFlowerStorage';

// 10-2-3단계에서 만든 이미지 연결 파일
import { getFlowerImage } from '../constants/flowerImages';

type Filter = 'all' | 'discovered' | 'locked';

type FlowerIcon =
  React.ComponentProps<typeof Ionicons>['name'];

// 빈티지 식물 도감 색상
const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#85837E';
const LINE = '#DAD8D0';
const FADED = '#D3D1CB';

const filters: {
  key: Filter;
  label: string;
}[] = [
  { key: 'all', label: '전체' },
  { key: 'discovered', label: '발견' },
  { key: 'locked', label: '미발견' },
];

// 삽화가 없는 꽃에 사용할 기본 아이콘
const specimenIcons: FlowerIcon[] = [
  'flower',
  'flower-outline',
  'rose',
  'rose-outline',
  'leaf',
  'leaf-outline',
];

function getSpecimenIcon(index: number): FlowerIcon {
  return specimenIcons[
    index % specimenIcons.length
  ];
}

export default function CollectionScreen() {
  const router = useRouter();

  const { width } = useWindowDimensions();

  const [filter, setFilter] =
    useState<Filter>('all');

  // 기본 꽃 + 직접 등록한 꽃
  const [allFlowers, setAllFlowers] =
    useState<Flower[]>(flowers);

  const [discoveredIds, setDiscoveredIds] =
    useState<number[]>(
      flowers
        .filter((flower) => flower.discovered)
        .map((flower) => flower.id)
    );

  const [loading, setLoading] =
    useState(true);

  // 도감 화면 진입 시 데이터 갱신
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadCollection = async () => {
        try {
          setLoading(true);

          const [flowerList, photos] =
            await Promise.all([
              getAllFlowers(),
              getFlowerPhotos(),
            ]);

          // 현재 존재하는 꽃 ID
          const validFlowerIds = new Set(
            flowerList.map(
              (flower) => flower.id
            )
          );

          // 기본 발견 꽃 + 사용자 등록 꽃
          const discovered = new Set<number>(
            flowerList
              .filter(
                (flower) => flower.discovered
              )
              .map(
                (flower) => flower.id
              )
          );

          // 사진이 저장된 꽃도 발견 처리
          photos.forEach((photo) => {
            if (
              validFlowerIds.has(
                photo.flowerId
              )
            ) {
              discovered.add(
                photo.flowerId
              );
            }
          });

          if (active) {
            setAllFlowers(flowerList);
            setDiscoveredIds([
              ...discovered,
            ]);
          }
        } catch (error) {
          console.error(
            '도감 데이터 조회 실패:',
            error
          );
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadCollection();

      return () => {
        active = false;
      };
    }, [])
  );

  // 발견 여부
  const discoveredSet =
    new Set(discoveredIds);

  const discoveredCount =
    allFlowers.filter(
      (flower) =>
        discoveredSet.has(
          flower.id
        )
    ).length;

  // 수집률
  const progress =
    allFlowers.length > 0
      ? Math.round(
          (
            discoveredCount /
            allFlowers.length
          ) * 100
        )
      : 0;

  // 필터 적용
  const filteredFlowers =
    allFlowers.filter(
      (flower) => {
        const isDiscovered =
          discoveredSet.has(
            flower.id
          );

        if (
          filter === 'discovered'
        ) {
          return isDiscovered;
        }

        if (
          filter === 'locked'
        ) {
          return !isDiscovered;
        }

        return true;
      }
    );

  // 모바일 화면 크기에 따라 3~4열
  const columnCount =
    width < 390 ? 3 : 4;

  const horizontalPadding = 20;
  const gap = 12;

  const contentWidth =
    Math.max(
      0,
      Math.min(width, 800) -
        horizontalPadding * 2
    );

  const itemWidth =
    Math.max(
      0,
      (
        contentWidth -
        gap * (columnCount - 1)
      ) / columnCount
    );

  // 상세 화면 이동
  const openFlowerDetail = (
    flowerId: number
  ) => {
    router.push({
      pathname: '/flower/[id]',
      params: {
        id: String(flowerId),
      },
    });
  };

  // 뒤로가기
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={
          false
        }
      >
        <View style={styles.page}>

          {/* 상단 헤더 */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={goBack}
              style={
                styles.backButton
              }
            >
              <Ionicons
                name="arrow-back"
                size={22}
                color={INK}
              />
            </TouchableOpacity>

            <Text
              style={
                styles.archiveText
              }
            >
              FLORÉ · BOTANICAL ARCHIVE
            </Text>

            <Ionicons
              name="book-outline"
              size={22}
              color={INK}
            />
          </View>

          {/* 도감 제목 */}
          <View
            style={
              styles.titleSection
            }
          >
            <Text
              style={
                styles.chapterText
              }
            >
              VOL. 01 — FLOWER SPECIMENS
            </Text>

            <Text
              style={styles.title}
            >
              The Flower Encyclopedia
            </Text>

            <Text
              style={
                styles.subtitle
              }
            >
              나의 꽃 도감
            </Text>
          </View>

          <View
            style={
              styles.divider
            }
          />

          {/* 수집 현황 */}
          <View
            style={
              styles.progressSection
            }
          >
            <View
              style={
                styles.progressHeader
              }
            >
              <Text
                style={
                  styles.progressLabel
                }
              >
                COLLECTION RECORD
              </Text>

              <Text
                style={
                  styles.progressCount
                }
              >
                {discoveredCount} / {allFlowers.length}
              </Text>
            </View>

            <View
              style={
                styles.progressTrack
              }
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progress}%`,
                  },
                ]}
              />
            </View>

            <Text
              style={
                styles.progressDescription
              }
            >
              발견한 꽃 {discoveredCount}종 · 도감 완성률 {progress}%
            </Text>
          </View>

          {/* 필터 */}
          <View
            style={
              styles.filterRow
            }
          >
            {filters.map(
              (item) => (
                <TouchableOpacity
                  key={
                    item.key
                  }
                  style={[
                    styles.filterButton,
                    filter === item.key &&
                      styles.activeFilter,
                  ]}
                  onPress={() =>
                    setFilter(
                      item.key
                    )
                  }
                >
                  <Text
                    style={[
                      styles.filterText,
                      filter === item.key &&
                        styles.activeFilterText,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>

          {/* 표본 목록 헤더 */}
          <View
            style={
              styles.specimenHeader
            }
          >
            <Text
              style={
                styles.specimenTitle
              }
            >
              FLOWER SPECIMENS
            </Text>

            <Text
              style={
                styles.specimenCount
              }
            >
              {String(
                filteredFlowers.length
              ).padStart(2, '0')} SPECIMENS
            </Text>
          </View>

          {/* 표본 목록 */}
          {loading ? (
            <View
              style={
                styles.loadingBox
              }
            >
              <ActivityIndicator
                color={INK}
              />

              <Text
                style={
                  styles.loadingText
                }
              >
                도감 표본을 불러오는 중...
              </Text>
            </View>
          ) : filteredFlowers.length === 0 ? (
            <View
              style={
                styles.emptyBox
              }
            >
              <Ionicons
                name="flower-outline"
                size={36}
                color={MUTED}
              />

              <Text
                style={
                  styles.emptyText
                }
              >
                해당하는 꽃이 없어요.
              </Text>
            </View>
          ) : (
            <View
              style={
                styles.grid
              }
            >
              {filteredFlowers.map(
                (flower, index) => {
                  const isDiscovered =
                    discoveredSet.has(
                      flower.id
                    );

                  const isCustomFlower =
                    flower.id >= 1000;

                  // 실제 꽃 이름에 맞는 이미지 찾기
                  const flowerImage =
                    isCustomFlower
                      ? undefined
                      : getFlowerImage(
                          flower.name
                        );

                  const originalIndex =
                    allFlowers.findIndex(
                      (item) =>
                        item.id === flower.id
                    );

                  const iconName =
                    getSpecimenIcon(
                      originalIndex >= 0
                        ? originalIndex
                        : index
                    );

                  return (
                    <TouchableOpacity
                      key={
                        flower.id
                      }
                      style={[
                        styles.specimenItem,
                        {
                          width: itemWidth,
                        },
                      ]}
                      disabled={
                        !isDiscovered
                      }
                      activeOpacity={
                        0.7
                      }
                      onPress={() =>
                        openFlowerDetail(
                          flower.id
                        )
                      }
                    >
                      {/* 꽃 삽화 */}
                      <View
                        style={
                          styles.specimenImage
                        }
                      >
                        {flowerImage ? (
                         
<Image
  source={flowerImage}
  style={[
    styles.flowerImage,
    !isDiscovered && styles.lockedFlowerImage,
  ]}
  resizeMode="contain"
/>

                        ) : (
                          <Ionicons
                            name={
                              iconName
                            }
                            size={
                              Math.min(
                                itemWidth * 0.62,
                                55
                              )
                            }
                            color={
                              isDiscovered
                                ? INK
                                : FADED
                            }
                          />
                        )}
                      </View>

                      {/* 꽃 이름 */}
                      <Text
                        style={[
                          styles.specimenName,
                          !isDiscovered &&
                            styles.lockedName,
                        ]}
                        numberOfLines={
                          2
                        }
                      >
                        {isDiscovered
                          ? flower.name
                          : '???'}
                      </Text>

                      {/* 표본 번호 */}
                      {isCustomFlower &&
                      isDiscovered ? (
                        <Text
                          style={
                            styles.specimenDetail
                          }
                        >
                          직접 등록
                        </Text>
                      ) : (
                        <Text
                          style={
                            styles.specimenNumber
                          }
                        >
                          NO.{' '}
                          {String(
                            flower.id
                          ).padStart(
                            3,
                            '0'
                          )}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                }
              )}
            </View>
          )}

          <View
            style={
              styles.bottomDivider
            }
          />

          <Text
            style={
              styles.footer
            }
          >
            A COLLECTION OF BEAUTY
          </Text>

          <Text
            style={
              styles.footerDescription
            }
          >
            새로운 꽃을 발견할 때마다
            나만의 식물 도감이 채워집니다.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PAPER,
  },

  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingBottom: 40,
  },

  page: {
    width: '100%',
    maxWidth: 800,
    paddingHorizontal: 20,
    paddingTop: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 34,
  },

  backButton: {
    padding: 4,
  },

  archiveText: {
    fontSize: 9,
    letterSpacing: 1.5,
    color: MUTED,
  },

  titleSection: {
    marginBottom: 25,
  },

  chapterText: {
    fontSize: 9,
    letterSpacing: 2,
    color: MUTED,
    marginBottom: 12,
  },

  title: {
    fontSize: 29,
    fontWeight: '400',
    letterSpacing: -0.8,
    color: INK,
  },

  subtitle: {
    marginTop: 9,
    fontSize: 14,
    color: MUTED,
  },

  divider: {
    height: 1,
    backgroundColor: LINE,
  },

  progressSection: {
    marginTop: 24,
    marginBottom: 22,
  },

  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  progressLabel: {
    fontSize: 10,
    letterSpacing: 1.5,
    color: MUTED,
  },

  progressCount: {
    fontSize: 16,
    fontWeight: '600',
    color: INK,
  },

  progressTrack: {
    height: 3,
    backgroundColor: LINE,
    marginTop: 15,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: INK,
  },

  progressDescription: {
    marginTop: 10,
    fontSize: 11,
    color: MUTED,
  },

  filterRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
  },

  filterButton: {
    borderWidth: 1,
    borderColor: LINE,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 2,
  },

  activeFilter: {
    backgroundColor: INK,
    borderColor: INK,
  },

  filterText: {
    fontSize: 12,
    color: INK,
  },

  activeFilterText: {
    color: PAPER,
  },

  specimenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  specimenTitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.5,
    color: INK,
  },

  specimenCount: {
    fontSize: 9,
    letterSpacing: 1,
    color: MUTED,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'flex-start',
  },

  specimenItem: {
    alignItems: 'center',
    marginBottom: 18,
  },

  specimenImage: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  // 실제 꽃 PNG 이미지
  flowerImage: {
    width: '95%',
    height: '95%',
  },

  // 미발견 꽃 이미지
 
lockedFlowerImage: {
  opacity: 0.28,
  tintColor: '#B8B5AD',
},


  specimenName: {
    fontSize: 11,
    color: INK,
    textAlign: 'center',
    marginTop: 5,
    minHeight: 28,
  },

  lockedName: {
    color: FADED,
  },

  specimenNumber: {
    fontSize: 8,
    letterSpacing: 0.7,
    color: MUTED,
    marginTop: 2,
  },

  specimenDetail: {
    fontSize: 8,
    color: MUTED,
    marginTop: 2,
  },

  loadingBox: {
    paddingVertical: 70,
    alignItems: 'center',
    gap: 15,
  },

  loadingText: {
    fontSize: 12,
    color: MUTED,
  },

  emptyBox: {
    paddingVertical: 70,
    alignItems: 'center',
    gap: 15,
  },

  emptyText: {
    fontSize: 13,
    color: MUTED,
  },

  bottomDivider: {
    height: 1,
    backgroundColor: LINE,
    marginTop: 30,
  },

  footer: {
    marginTop: 22,
    fontSize: 10,
    letterSpacing: 2,
    color: INK,
    textAlign: 'center',
  },

  footerDescription: {
    marginTop: 12,
    fontSize: 11,
    lineHeight: 19,
    color: MUTED,
    textAlign: 'center',
  },
});
