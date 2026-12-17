
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { getFlowerImage } from '../constants/flowerImages';
import type { Flower } from '../data/flowers';
import { getAllFlowers } from '../services/customFlowerStorage';
import { getFlowerPhotos } from '../services/photoStorage';

const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#85827C';
const LINE = '#DDDAD3';

type RecentFlower = Flower & {
  latestPhotoDate?: string;
};

export default function HomeScreen() {
  const router = useRouter();

  const [flowers, setFlowers] = useState<Flower[]>([]);
  const [recentFlowers, setRecentFlowers] = useState<RecentFlower[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadHomeData = async () => {
        try {
          setLoading(true);

          const [allFlowers, allPhotos] = await Promise.all([
            getAllFlowers(),
            getFlowerPhotos(),
          ]);

          const discoveredFlowers = allFlowers.filter(
            (flower) =>
              flower.discovered ||
              allPhotos.some(
                (photo) => photo.flowerId === flower.id
              )
          );

          const recent = discoveredFlowers
            .map((flower) => {
              const flowerPhotos = allPhotos.filter(
                (photo) => photo.flowerId === flower.id
              );

              const latestPhoto = [...flowerPhotos].sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime()
              )[0];

              return {
                ...flower,
                latestPhotoDate: latestPhoto?.createdAt,
              };
            })
            .sort((a, b) => {
              const aTime = a.latestPhotoDate
                ? new Date(a.latestPhotoDate).getTime()
                : 0;

              const bTime = b.latestPhotoDate
                ? new Date(b.latestPhotoDate).getTime()
                : 0;

              return bTime - aTime;
            })
            .slice(0, 3);

          if (active) {
            setFlowers(allFlowers);
            setRecentFlowers(recent);
          }
        } catch (error) {
          console.error('홈 화면 데이터 조회 실패:', error);
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadHomeData();

      return () => {
        active = false;
      };
    }, [])
  );

  const discoveredCount = flowers.filter(
    (flower) => flower.discovered
  ).length;

  const totalCount = flowers.length;

  const percentage =
    totalCount > 0
      ? Math.round((discoveredCount / totalCount) * 100)
      : 0;

  const goToFlower = (id: number) => {
    router.push({
      pathname: '/flower/[id]',
      params: { id: String(id) },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 앱 이름 */}
        <View style={styles.header}>
          <Text style={styles.logo}>FLORÉ</Text>
          <Text style={styles.logoSubtitle}>
            BOTANICAL COLLECTION
          </Text>
        </View>

        {/* 인사말 */}
        <View style={styles.introSection}>
          <Text style={styles.introTitle}>
            오늘은 어떤 꽃을 만날까요?
          </Text>
          <Text style={styles.introDescription}>
            일상의 아름다움을 하나씩 모아보세요.
          </Text>
        </View>

        {/* 도감 현황 */}
        <View style={styles.progressCard}>
          <Text style={styles.progressLabel}>
            나의 도감 현황
          </Text>

          <View style={styles.progressNumbers}>
            <Text style={styles.progressCount}>
              {discoveredCount} / {totalCount}종
            </Text>
            <Text style={styles.progressPercent}>
              {percentage}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${percentage}%` },
              ]}
            />
          </View>
        </View>

        {/* 새로운 꽃 발견 */}
        <TouchableOpacity
          style={styles.discoverButton}
          onPress={() => router.push('/camera')}
          activeOpacity={0.85}
        >
          <Ionicons
            name="camera-outline"
            size={20}
            color="#FFFFFF"
          />
          <Text style={styles.discoverButtonText}>
            새로운 꽃 발견하기
          </Text>
        </TouchableOpacity>

        {/* 최근 발견한 꽃 */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              최근 발견한 꽃
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/collection')}
            >
              <Text style={styles.moreText}>
                더보기 ›
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.flowerRow}>
            {recentFlowers.length > 0 ? (
              recentFlowers.map((flower) => {
                const flowerImage = getFlowerImage(
                  flower.name
                );

                return (
                  <TouchableOpacity
                    key={flower.id}
                    style={styles.flowerCard}
                    activeOpacity={0.8}
                    onPress={() => goToFlower(flower.id)}
                  >
                    {flowerImage ? (
                      <Image
                        source={flowerImage}
                        style={styles.flowerImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Ionicons
                        name="flower-outline"
                        size={42}
                        color={INK}
                      />
                    )}

                    <Text
                      style={styles.flowerName}
                      numberOfLines={1}
                    >
                      {flower.name}
                    </Text>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyRecent}>
                <Text style={styles.emptyText}>
                  {loading
                    ? '꽃을 불러오는 중...'
                    : '아직 발견한 꽃이 없어요.'}
                </Text>
              </View>
            )}
          </View>
        </View>

        <Text style={styles.footerMessage}>
          작은 발견이 모여 나만의 정원이 됩니다.
        </Text>
      </ScrollView>

      {/* 하단 내비게이션 */}
      <View style={styles.bottomNav}>

        {/* 홈 */}
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/')}
        >
          <Ionicons
            name="home-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        {/* 도감 */}
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/collection')}
        >
          <Ionicons
            name="book-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        {/* 카메라 */}
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/camera')}
        >
          <Ionicons
            name="camera-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        {/* 나의 정원 */}
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/garden')}
        >
          <Ionicons
            name="flower-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

        {/* 마이페이지 */}
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push('/mypage')}
        >
          <Ionicons
            name="person-outline"
            size={24}
            color={INK}
          />
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PAPER,
  },

  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 50,
  },

  header: {
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 54,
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

  introSection: {
    marginBottom: 28,
  },

  introTitle: {
    color: INK,
    fontSize: 21,
    fontWeight: '700',
  },

  introDescription: {
    color: MUTED,
    fontSize: 12,
    marginTop: 12,
  },

  progressCard: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 16,
    padding: 22,
    marginBottom: 22,
  },

  progressLabel: {
    color: MUTED,
    fontSize: 12,
  },

  progressNumbers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 20,
  },

  progressCount: {
    color: INK,
    fontSize: 23,
    fontWeight: '700',
  },

  progressPercent: {
    color: INK,
    fontSize: 15,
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

  discoverButton: {
    backgroundColor: INK,
    height: 54,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  discoverButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  recentSection: {
    marginTop: 40,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  sectionTitle: {
    color: INK,
    fontSize: 17,
    fontWeight: '700',
  },

  moreText: {
    color: MUTED,
    fontSize: 12,
  },

  flowerRow: {
    flexDirection: 'row',
    gap: 9,
  },

  flowerCard: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 13,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },

  flowerImage: {
    width: '100%',
    height: 95,
    marginBottom: 8,
  },

  flowerName: {
    color: INK,
    fontSize: 12,
    textAlign: 'center',
  },

  emptyRecent: {
    flex: 1,
    paddingVertical: 45,
    alignItems: 'center',
  },

  emptyText: {
    color: MUTED,
    fontSize: 13,
  },

  footerMessage: {
    color: MUTED,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 48,
  },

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
