
import React, { useCallback, useState } from 'react';

import {
  ActivityIndicator,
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

import {
  getAllFlowers,
} from '../services/customFlowerStorage';

import {
  getFlowerPhotos,
} from '../services/photoStorage';

const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#85827C';
const LINE = '#DDDAD3';

type Statistics = {
  discovered: number;
  total: number;
  percentage: number;
  photos: number;
  custom: number;
};

const EMPTY_STATS: Statistics = {
  discovered: 0,
  total: 0,
  percentage: 0,
  photos: 0,
  custom: 0,
};

type MenuItemProps = {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  onPress: () => void;
};

function MenuItem({
  icon,
  title,
  description,
  onPress,
}: MenuItemProps) {
  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.menuIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={INK}
        />
      </View>

      <View style={styles.menuTextArea}>
        <Text style={styles.menuTitle}>
          {title}
        </Text>

        <Text style={styles.menuDescription}>
          {description}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={17}
        color={MUTED}
      />
    </TouchableOpacity>
  );
}

export default function MyPageScreen() {
  const router = useRouter();

  const [stats, setStats] =
    useState<Statistics>(EMPTY_STATS);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // =====================================
  // 실제 꽃 도감 / 사진 데이터 불러오기
  // =====================================

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadMyPageData = async () => {
        try {
          setLoading(true);
          setError('');

          const [allFlowers, allPhotos] =
            await Promise.all([
              getAllFlowers(),
              getFlowerPhotos(),
            ]);

          const validFlowerIds = new Set(
            allFlowers.map((flower) => flower.id)
          );

          const photoFlowerIds = new Set(
            allPhotos
              .filter((photo) =>
                validFlowerIds.has(photo.flowerId)
              )
              .map((photo) => photo.flowerId)
          );

          const discoveredCount =
            allFlowers.filter(
              (flower) =>
                flower.discovered ||
                photoFlowerIds.has(flower.id)
            ).length;

          const totalCount = allFlowers.length;

          const percentage =
            totalCount > 0
              ? Math.round(
                  (discoveredCount / totalCount) * 100
                )
              : 0;

          const customCount =
            allFlowers.filter(
              (flower) => flower.id >= 1000
            ).length;

          if (active) {
            setStats({
              discovered: discoveredCount,
              total: totalCount,
              percentage,
              photos: allPhotos.length,
              custom: customCount,
            });
          }
        } catch (err) {
          console.error(
            '마이페이지 데이터 조회 실패:',
            err
          );

          if (active) {
            setError(
              '수집 정보를 불러오지 못했어요.'
            );
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadMyPageData();

      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* =====================================
            상단 FLORÉ 로고
        ===================================== */}

        <View style={styles.header}>
          <Text style={styles.logo}>
            FLORÉ
          </Text>

          <Text style={styles.logoSubtitle}>
            MY BOTANICAL ARCHIVE
          </Text>
        </View>

        {/* =====================================
            프로필
        ===================================== */}

        <View style={styles.profileSection}>
          <View style={styles.profileIcon}>
            <Ionicons
              name="flower-outline"
              size={34}
              color={INK}
            />
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileTitle}>
              나의 작은 정원
            </Text>

            <Text style={styles.profileSubtitle}>
              꽃을 발견하고 기록하는 공간
            </Text>
          </View>
        </View>

        {/* =====================================
            도감 수집 통계
        ===================================== */}

        <View style={styles.statisticsSection}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionLabel}>
              MY COLLECTION
            </Text>

            <Text style={styles.sectionCaption}>
              나의 수집 현황
            </Text>
          </View>

          {loading ? (
            <View style={styles.loadingArea}>
              <ActivityIndicator color={INK} />

              <Text style={styles.loadingText}>
                수집 정보를 불러오는 중...
              </Text>
            </View>
          ) : error ? (
            <Text style={styles.errorText}>
              {error}
            </Text>
          ) : (
            <>
              <View style={styles.statRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {stats.discovered}
                  </Text>

                  <Text style={styles.statLabel}>
                    발견한 꽃
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {stats.total}
                  </Text>

                  <Text style={styles.statLabel}>
                    전체 꽃
                  </Text>
                </View>

                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>
                    {stats.percentage}%
                  </Text>

                  <Text style={styles.statLabel}>
                    도감 완성률
                  </Text>
                </View>
              </View>

              <View style={styles.progressSection}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressTitle}>
                    COLLECTION PROGRESS
                  </Text>

                  <Text style={styles.progressValue}>
                    {stats.percentage}%
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${stats.percentage}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.additionalStats}>
                <View style={styles.additionalStatItem}>
                  <Ionicons
                    name="images-outline"
                    size={19}
                    color={INK}
                  />

                  <Text style={styles.additionalStatText}>
                    저장한 사진
                  </Text>

                  <Text style={styles.additionalStatNumber}>
                    {stats.photos}장
                  </Text>
                </View>

                <View style={styles.additionalDivider} />

                <View style={styles.additionalStatItem}>
                  <Ionicons
                    name="leaf-outline"
                    size={19}
                    color={INK}
                  />

                  <Text style={styles.additionalStatText}>
                    직접 등록한 꽃
                  </Text>

                  <Text style={styles.additionalStatNumber}>
                    {stats.custom}종
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* =====================================
            나의 기록 메뉴
        ===================================== */}

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>
            MY FLOWER RECORDS
          </Text>

          <View style={styles.menuContainer}>
            {/* 꽃 도감 */}
            <MenuItem
              icon="book-outline"
              title="나의 꽃 도감"
              description="발견한 꽃과 미발견 꽃 확인"
              onPress={() =>
                router.push('/collection')
              }
            />

            <View style={styles.menuDivider} />

            {/* 꽃 앨범 */}
            <MenuItem
              icon="images-outline"
              title="나의 꽃 앨범"
              description="촬영하고 저장한 꽃 사진 모아보기"
              onPress={() =>
                router.push('/album')
              }
            />

            <View style={styles.menuDivider} />

            {/* 새로 추가한 꽃 기록 일지 */}
            <MenuItem
              icon="journal-outline"
              title="나의 꽃 기록 일지"
              description="꽃을 발견한 날짜와 장소, 추억 기록하기"
              onPress={() =>
                router.push('/journal')
              }
            />

            <View style={styles.menuDivider} />

            {/* 새로운 꽃 발견 */}
            <MenuItem
              icon="camera-outline"
              title="새로운 꽃 발견하기"
              description="사진을 촬영하고 꽃을 기록하기"
              onPress={() =>
                router.push('/camera')
              }
            />
          </View>
        </View>

        {/* =====================================
            앱 정보
        ===================================== */}

        <View style={styles.appInfoSection}>
          <Text style={styles.menuSectionTitle}>
            ABOUT FLORÉ
          </Text>

          <View style={styles.appInfoCard}>
            <View style={styles.appInfoRow}>
              <Text style={styles.appInfoLabel}>
                애플리케이션
              </Text>

              <Text style={styles.appInfoValue}>
                FLORÉ
              </Text>
            </View>

            <View style={styles.menuDivider} />

            <View style={styles.appInfoRow}>
              <Text style={styles.appInfoLabel}>
                서비스
              </Text>

              <Text style={styles.appInfoValue}>
                개인 꽃 도감
              </Text>
            </View>
          </View>
        </View>

        {/* =====================================
            하단 문구
        ===================================== */}

        <View style={styles.footer}>
          <Ionicons
            name="flower-outline"
            size={20}
            color={MUTED}
          />

          <Text style={styles.footerMessage}>
            작은 발견이 모여 나만의 정원이 됩니다.
          </Text>

          <Text style={styles.footerBrand}>
            FLORÉ · BOTANICAL COLLECTION
          </Text>
        </View>
      </ScrollView>

      {/* =====================================
          하단 내비게이션
      ===================================== */}

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/')}
          accessibilityLabel="홈"
        >
          <Ionicons
            name="home-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() =>
            router.push('/collection')
          }
          accessibilityLabel="꽃 도감"
        >
          <Ionicons
            name="book-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/camera')}
          accessibilityLabel="카메라"
        >
          <Ionicons
            name="camera-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/garden')}
          accessibilityLabel="나의 정원"
        >
          <Ionicons
            name="flower-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => {}}
          accessibilityLabel="현재 마이페이지"
          accessibilityState={{ selected: true }}
        >
          <Ionicons
            name="person"
            size={24}
            color={INK}
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// =====================================
// 스타일
// =====================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PAPER,
  },

  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 50,
  },

  // 상단 로고
  header: {
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 48,
  },

  logo: {
    color: INK,
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: 7,
  },

  logoSubtitle: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 3,
    marginTop: 8,
  },

  // 프로필
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 35,
    gap: 17,
  },

  profileIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E9E7E0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileInfo: {
    flex: 1,
  },

  profileTitle: {
    color: INK,
    fontSize: 20,
    fontWeight: '700',
  },

  profileSubtitle: {
    color: MUTED,
    fontSize: 12,
    marginTop: 9,
  },

  // 통계
  statisticsSection: {
    marginBottom: 38,
  },

  sectionHeading: {
    marginBottom: 17,
  },

  sectionLabel: {
    color: INK,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },

  sectionCaption: {
    color: MUTED,
    fontSize: 12,
    marginTop: 7,
  },

  statRow: {
    flexDirection: 'row',
    gap: 9,
  },

  statCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 100,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },

  statNumber: {
    color: INK,
    fontSize: 24,
    fontWeight: '700',
  },

  statLabel: {
    color: MUTED,
    fontSize: 11,
    marginTop: 11,
    textAlign: 'center',
  },

  progressSection: {
    marginTop: 24,
    marginBottom: 25,
  },

  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },

  progressTitle: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 1.1,
  },

  progressValue: {
    color: INK,
    fontSize: 12,
    fontWeight: '600',
  },

  progressTrack: {
    height: 6,
    backgroundColor: '#E4E1DA',
    borderRadius: 3,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: INK,
    borderRadius: 3,
  },

  additionalStats: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 13,
    paddingHorizontal: 17,
    paddingVertical: 5,
  },

  additionalStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },

  additionalStatText: {
    flex: 1,
    color: INK,
    fontSize: 13,
  },

  additionalStatNumber: {
    color: INK,
    fontSize: 14,
    fontWeight: '700',
  },

  additionalDivider: {
    height: 1,
    backgroundColor: LINE,
  },

  // 메뉴
  menuSection: {
    marginBottom: 38,
  },

  menuSectionTitle: {
    color: INK,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 17,
  },

  menuContainer: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 13,
    paddingHorizontal: 17,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    gap: 13,
  },

  menuIcon: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },

  menuTextArea: {
    flex: 1,
  },

  menuTitle: {
    color: INK,
    fontSize: 14,
    fontWeight: '600',
  },

  menuDescription: {
    color: MUTED,
    fontSize: 11,
    marginTop: 7,
  },

  menuDivider: {
    height: 1,
    backgroundColor: LINE,
  },

  // 앱 정보
  appInfoSection: {
    marginBottom: 35,
  },

  appInfoCard: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 13,
    paddingHorizontal: 17,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },

  appInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 17,
  },

  appInfoLabel: {
    color: MUTED,
    fontSize: 12,
  },

  appInfoValue: {
    color: INK,
    fontSize: 12,
    fontWeight: '600',
  },

  // 하단 문구
  footer: {
    alignItems: 'center',
    marginTop: 12,
    gap: 12,
  },

  footerMessage: {
    color: MUTED,
    fontSize: 11,
    textAlign: 'center',
  },

  footerBrand: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 1.5,
    marginTop: 12,
  },

  // 로딩
  loadingArea: {
    paddingVertical: 45,
    alignItems: 'center',
    gap: 14,
  },

  loadingText: {
    color: MUTED,
    fontSize: 12,
  },

  errorText: {
    color: MUTED,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 30,
  },

  // 하단 내비게이션
  bottomNav: {
    height: 66,
    borderTopWidth: 1,
    borderTopColor: LINE,
    backgroundColor: PAPER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
});
