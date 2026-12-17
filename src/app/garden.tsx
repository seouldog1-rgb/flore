
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  PanResponder,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useRouter } from 'expo-router';

import { getFlowerImage } from '../constants/flowerImages';
import { getAllFlowers } from '../services/customFlowerStorage';
import { getFlowerPhotos } from '../services/photoStorage';

import type { Flower } from '../data/flowers';
import type { FlowerPhoto } from '../types/photo';

const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#85837E';
const LINE = '#DAD8D0';
const SOIL = '#E5E0D4';

const STORAGE_KEY = 'flore_my_flower_garden_v1';

const MAX_FLOWERS = 50;
const MAX_DECORATIONS = 40;
const MIN_SIZE = 40;
const MAX_SIZE = 2000;

type GardenTheme = 'classic' | 'meadow' | 'minimal';

type DecorationType =
  | 'pot'
  | 'stone'
  | 'tree'
  | 'bench'
  | 'fence'
  | 'pond'
  | 'table';

type GardenFlower = {
  id: number;
  name: string;
  image: ReturnType<typeof getFlowerImage> | undefined;
};

type GardenItem = {
  instanceId: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  layer?: number;
};

type PlacedFlower = GardenItem & {
  flowerId: number;
};

type PlacedDecoration = GardenItem & {
  type: DecorationType;
};

type GardenData = {
  theme: GardenTheme;
  flowers: PlacedFlower[];
  decorations: PlacedDecoration[];
};

type SelectedItem =
  | { kind: 'flower'; instanceId: string }
  | { kind: 'decoration'; instanceId: string }
  | null;

type DecorationDefinition = {
  type: DecorationType;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
};

const THEMES: {
  id: GardenTheme;
  name: string;
  background: string;
  image: ReturnType<typeof require>;
}[] = [
  {
    id: 'classic',
    name: '빈티지 정원',
    background: '#F1EFE7',
    image: require('../../assets/images/garden/backgrounds/classic.png'),
  },
  {
    id: 'meadow',
    name: '초원 정원',
    background: '#E8EADF',
    image: require('../../assets/images/garden/backgrounds/meadow.png'),
  },
  {
    id: 'minimal',
    name: '아이보리 정원',
    background: '#FAF8F2',
    image: require('../../assets/images/garden/backgrounds/minimal.png'),
  },
];

const DECORATIONS: DecorationDefinition[] = [
  {
    type: 'pot',
    name: '화분',
    icon: 'flower-outline',
    color: '#A37B60',
  },
  {
    type: 'stone',
    name: '돌길',
    icon: 'ellipse-outline',
    color: '#92908A',
  },
  {
    type: 'tree',
    name: '나무',
    icon: 'leaf-outline',
    color: '#73866D',
  },
  {
    type: 'bench',
    name: '벤치',
    icon: 'bed-outline',
    color: '#97795F',
  },
  {
    type: 'fence',
    name: '울타리',
    icon: 'grid-outline',
    color: '#9D8A70',
  },
  {
    type: 'pond',
    name: '연못',
    icon: 'water-outline',
    color: '#7B9CA3',
  },
  {
    type: 'table',
    name: '식탁',
    icon: 'restaurant-outline',
    color: '#A38C76',
  },
];

const INITIAL_POSITIONS = [
  { x: 0.20, y: 0.22 },
  { x: 0.50, y: 0.22 },
  { x: 0.80, y: 0.22 },
  { x: 0.20, y: 0.50 },
  { x: 0.50, y: 0.50 },
  { x: 0.80, y: 0.50 },
  { x: 0.20, y: 0.78 },
  { x: 0.50, y: 0.78 },
  { x: 0.80, y: 0.78 },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function makeId() {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function isTheme(value: unknown): value is GardenTheme {
  return THEMES.some((item) => item.id === value);
}

function isDecorationType(
  value: unknown
): value is DecorationType {
  return DECORATIONS.some((item) => item.type === value);
}

function validItem(value: unknown): value is GardenItem {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Partial<GardenItem>;

  return (
    typeof item.instanceId === 'string' &&
    typeof item.x === 'number' &&
    Number.isFinite(item.x) &&
    typeof item.y === 'number' &&
    Number.isFinite(item.y) &&
    typeof item.size === 'number' &&
    Number.isFinite(item.size) &&
    typeof item.rotation === 'number' &&
    Number.isFinite(item.rotation)
  );
}

function normalizeItem<T extends GardenItem>(item: T): T {
  return {
    ...item,
    x: clamp(item.x, 0, 1),
    y: clamp(item.y, 0, 1),
    size: clamp(item.size, MIN_SIZE, MAX_SIZE),
    rotation: ((item.rotation % 360) + 360) % 360,
    layer: typeof item.layer === 'number' && Number.isFinite(item.layer)
      ? item.layer
      : undefined,
  };
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('.');
}

function confirmClear(onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm('정원의 모든 꽃과 장식을 제거할까요?')) {
      onConfirm();
    }
    return;
  }

  Alert.alert(
    '정원 비우기',
    '정원의 모든 꽃과 장식을 제거할까요?',
    [
      { text: '취소', style: 'cancel' },
      {
        text: '모두 제거',
        style: 'destructive',
        onPress: onConfirm,
      },
    ]
  );
}

function FlowerIllustration({
  flower,
  size,
}: {
  flower: GardenFlower;
  size: number;
}) {
  if (flower.image) {
    return (
      <Image
        source={flower.image}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }

  return (
    <Ionicons
      name="flower-outline"
      size={size * 0.68}
      color={INK}
    />
  );
}

const GARDEN_DECORATION_IMAGES: Record<DecorationType, number> = {
  pot: require('../../assets/images/garden/pot.png'),
  stone: require('../../assets/images/garden/stone.png'),
  tree: require('../../assets/images/garden/tree.png'),
  bench: require('../../assets/images/garden/bench.png'),
  fence: require('../../assets/images/garden/fence.png'),
  pond: require('../../assets/images/garden/pond.png'),
  table: require('../../assets/images/garden/table.png'),
};

function DecorationIllustration({
  type,
  size,
}: {
  type: DecorationType;
  size: number;
}) {
  return (
    <Image
      source={GARDEN_DECORATION_IMAGES[type]}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}

type MovableProps = {
  item: GardenItem;
  canvasWidth: number;
  canvasHeight: number;
  selected: boolean;
  editable: boolean;
  onMove: (id: string, x: number, y: number) => void;
  onTap: () => void;
  children: React.ReactNode;
};

function MovableItem({
  item,
  canvasWidth,
  canvasHeight,
  selected,
  editable,
  onMove,
  onTap,
  children,
}: MovableProps) {
  const [position, setPosition] = useState({
    x: item.x,
    y: item.y,
  });

  const [dragging, setDragging] = useState(false);

  const draggingRef = useRef(false);
  const startRef = useRef({ x: item.x, y: item.y });
  const positionRef = useRef({ x: item.x, y: item.y });

  const moveRef = useRef(onMove);
  const tapRef = useRef(onTap);

  moveRef.current = onMove;
  tapRef.current = onTap;

  useEffect(() => {
    if (!draggingRef.current) {
      const next = { x: item.x, y: item.y };
      positionRef.current = next;
      setPosition(next);
    }
  }, [item.x, item.y]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => editable,

        onPanResponderGrant: () => {
          draggingRef.current = true;
          startRef.current = {
            x: positionRef.current.x,
            y: positionRef.current.y,
          };
        },

        onPanResponderMove: (_, gesture) => {
          if (!editable) return;
          if (
            Math.abs(gesture.dx) > 5 ||
            Math.abs(gesture.dy) > 5
          ) {
            setDragging(true);
          }

          const marginX = Math.min(
            0.5,
            item.size / (2 * canvasWidth)
          );

          const marginY = Math.min(
            0.5,
            item.size / (2 * canvasHeight)
          );

          const next = {
            x: clamp(
              startRef.current.x + gesture.dx / canvasWidth,
              marginX,
              1 - marginX
            ),
            y: clamp(
              startRef.current.y + gesture.dy / canvasHeight,
              marginY,
              1 - marginY
            ),
          };

          positionRef.current = next;
          setPosition(next);
        },

        onPanResponderRelease: (_, gesture) => {
          draggingRef.current = false;
          setDragging(false);

          const moved =
            Math.abs(gesture.dx) > 5 ||
            Math.abs(gesture.dy) > 5;

          if (moved && editable) {
            moveRef.current(
              item.instanceId,
              positionRef.current.x,
              positionRef.current.y
            );
          } else {
            tapRef.current();
          }
        },

        onPanResponderTerminate: () => {
          draggingRef.current = false;
          setDragging(false);

          const original = {
            x: item.x,
            y: item.y,
          };

          positionRef.current = original;
          setPosition(original);
        },
      }),
    [
      item.instanceId,
      item.x,
      item.y,
      item.size,
      canvasWidth,
      canvasHeight,
      editable,
    ]
  );

  return (
    <View
      {...responder.panHandlers}
      style={[
        styles.movable,
        {
          width: item.size,
          height: item.size,
          left: position.x * canvasWidth - item.size / 2,
          top: position.y * canvasHeight - item.size / 2,
          zIndex: dragging ? 1000000 : (item.layer ?? 0),
          borderColor: selected && editable
            ? 'rgba(39,39,37,0.35)'
            : 'transparent',
          transform: [
            { rotate: `${item.rotation}deg` },
            { scale: dragging ? 1.07 : 1 },
          ],
        },
      ]}
    >
      {children}
    </View>
  );
}

function FlowerPhotoPopup({
  flower,
  photos,
  onClose,
}: {
  flower: GardenFlower | null;
  photos: FlowerPhoto[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [flower?.id]);

  const current = photos[index];

  return (
    <Modal
      visible={flower !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          activeOpacity={1}
        />

        <View style={styles.modalCard}>
          <View style={styles.between}>
            <View>
              <Text style={styles.overline}>
                MY FLOWER MEMORY
              </Text>
              <Text style={styles.modalTitle}>
                {flower?.name ?? '꽃 사진'}
              </Text>
            </View>

            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={23} color={INK} />
            </TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {current ? (
            <>
              <View style={styles.photoFrame}>
                <Image
                  source={{ uri: current.uri }}
                  style={styles.photo}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.between}>
                <Text style={styles.mutedText}>
                  {formatDate(current.createdAt)}
                </Text>
                <Text style={styles.mutedText}>
                  {index + 1} / {photos.length}
                </Text>
              </View>

              {photos.length > 1 && (
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.outlineButton}
                    onPress={() =>
                      setIndex(
                        (previous) =>
                          (previous - 1 + photos.length) %
                          photos.length
                      )
                    }
                  >
                    <Ionicons
                      name="chevron-back"
                      size={17}
                      color={INK}
                    />
                    <Text style={styles.buttonText}>
                      이전 사진
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.outlineButton}
                    onPress={() =>
                      setIndex(
                        (previous) =>
                          (previous + 1) % photos.length
                      )
                    }
                  >
                    <Text style={styles.buttonText}>
                      다음 사진
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={17}
                      color={INK}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            <View style={styles.emptyPhoto}>
              <Ionicons
                name="images-outline"
                size={34}
                color={MUTED}
              />
              <Text style={styles.bodyText}>
                아직 촬영한 사진이 없어요.
              </Text>
            </View>
          )}

          <Text style={styles.modalFooter}>
            FLORÉ · FLOWER MEMORIES
          </Text>
        </View>
      </View>
    </Modal>
  );
}

export default function GardenScreen() {
  const router = useRouter();

  const [flowers, setFlowers] = useState<Flower[]>([]);
  const [photos, setPhotos] = useState<FlowerPhoto[]>([]);
  const [discoveredIds, setDiscoveredIds] = useState<number[]>([]);

  const [placedFlowers, setPlacedFlowers] =
    useState<PlacedFlower[]>([]);

  const [decorations, setDecorations] =
    useState<PlacedDecoration[]>([]);

  const [theme, setTheme] =
    useState<GardenTheme>('classic');

  const [selected, setSelected] =
    useState<SelectedItem>(null);

  const [popupFlowerId, setPopupFlowerId] =
    useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  const [canvasWidth, setCanvasWidth] = useState(0);
  const [editMode, setEditMode] = useState(false);

  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const flowerListRef = useRef<ScrollView>(null);
  const flowerScrollX = useRef(0);
  const [flowerViewportWidth, setFlowerViewportWidth] = useState(0);
  const [flowerContentWidth, setFlowerContentWidth] = useState(0);

  const scrollFlowers = (direction: -1 | 1) => {
    const step = Math.max(115, flowerViewportWidth * 0.75);
    const maxX = Math.max(0, flowerContentWidth - flowerViewportWidth);
    const nextX = clamp(flowerScrollX.current + direction * step, 0, maxX);
    flowerScrollX.current = nextX;
    flowerListRef.current?.scrollTo({ x: nextX, animated: true });
  };

  const decorationListRef = useRef<ScrollView>(null);
  const decorationScrollX = useRef(0);
  const [decorationViewportWidth, setDecorationViewportWidth] = useState(0);
  const [decorationContentWidth, setDecorationContentWidth] = useState(0);

  const scrollDecorations = (direction: -1 | 1) => {
    const step = Math.max(115, decorationViewportWidth * 0.75);
    const maxX = Math.max(0, decorationContentWidth - decorationViewportWidth);
    const nextX = clamp(decorationScrollX.current + direction * step, 0, maxX);
    decorationScrollX.current = nextX;
    decorationListRef.current?.scrollTo({ x: nextX, animated: true });
  };


  // Expo Web에서도 동작하도록 PNG의 실제 픽셀 크기로 비율 계산
  // classic/minimal: 490×868, meadow: 491×868
  const backgroundRatio = theme === 'meadow' ? 868 / 491 : 868 / 490;
  const canvasHeight = canvasWidth > 0 ? canvasWidth * backgroundRatio : 300;

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        setLoading(true);
        setReady(false);

        try {
          await saveQueue.current.catch(() => undefined);

          const [allFlowers, allPhotos, stored] =
            await Promise.all([
              getAllFlowers(),
              getFlowerPhotos(),
              AsyncStorage.getItem(STORAGE_KEY),
            ]);

          const ids = new Set(
            allFlowers.map((flower) => flower.id)
          );

          const discovered = new Set(
            allFlowers
              .filter((flower) => flower.discovered)
              .map((flower) => flower.id)
          );

          allPhotos.forEach((photo) => {
            if (ids.has(photo.flowerId)) {
              discovered.add(photo.flowerId);
            }
          });

          let nextTheme: GardenTheme = 'classic';
          let nextFlowers: PlacedFlower[] = [];
          let nextDecorations: PlacedDecoration[] = [];

          if (stored) {
            const parsed: unknown = JSON.parse(stored);

            if (parsed && typeof parsed === 'object') {
              const data = parsed as Partial<GardenData>;

              if (isTheme(data.theme)) {
                nextTheme = data.theme;
              }

              if (Array.isArray(data.flowers)) {
                nextFlowers = data.flowers
                  .filter(
                    (item): item is PlacedFlower =>
                      validItem(item) &&
                      typeof item.flowerId === 'number' &&
                      Number.isFinite(item.flowerId) &&
                      discovered.has(item.flowerId)
                  )
                  .slice(0, MAX_FLOWERS)
                  .map(normalizeItem);
              }

              if (Array.isArray(data.decorations)) {
                nextDecorations = data.decorations
                  .filter(
                    (item): item is PlacedDecoration =>
                      validItem(item) &&
                      isDecorationType(item.type)
                  )
                  .slice(0, MAX_DECORATIONS)
                  .map(normalizeItem);
              }
            }
          }

          if (active) {
            setFlowers(allFlowers);
            setPhotos(allPhotos);
            setDiscoveredIds([...discovered]);
            setPlacedFlowers(nextFlowers);
            setDecorations(nextDecorations);
            setTheme(nextTheme);
            setSelected(null);
            setEditMode(false);
            setPopupFlowerId(null);
            setReady(true);
          }
        } catch (error) {
          console.error('정원 불러오기 실패:', error);

          if (active) {
            if (Platform.OS === 'web') {
              window.alert('정원을 불러오지 못했습니다.');
            } else {
              Alert.alert(
                '불러오기 실패',
                '정원을 불러오지 못했습니다.'
              );
            }
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      void load();

      return () => {
        active = false;
      };
    }, [])
  );

  useEffect(() => {
    if (!ready) return;

    let active = true;

    const data: GardenData = {
      theme,
      flowers: placedFlowers,
      decorations,
    };

    const serialized = JSON.stringify(data);

    const operation = saveQueue.current
      .catch(() => undefined)
      .then(() =>
        AsyncStorage.setItem(STORAGE_KEY, serialized)
      );

    saveQueue.current = operation;

    setSaving(true);

    void operation
      .catch((error) => {
        console.error('정원 저장 실패:', error);
      })
      .finally(() => {
        if (active) setSaving(false);
      });

    return () => {
      active = false;
    };
  }, [ready, theme, placedFlowers, decorations]);

  const availableFlowers: GardenFlower[] = useMemo(() => {
    const discovered = new Set(discoveredIds);

    return flowers
      .filter((flower) => discovered.has(flower.id))
      .map((flower) => ({
        id: flower.id,
        name: flower.name,
        image:
          flower.id >= 1000
            ? undefined
            : getFlowerImage(flower.name),
      }));
  }, [flowers, discoveredIds]);

  const flowerMap = useMemo(
    () =>
      new Map(
        availableFlowers.map((flower) => [
          flower.id,
          flower,
        ])
      ),
    [availableFlowers]
  );

  const popupFlower =
    popupFlowerId === null
      ? null
      : flowerMap.get(popupFlowerId) ?? null;

  const popupPhotos = useMemo(
    () =>
      popupFlowerId === null
        ? []
        : photos
            .filter(
              (photo) => photo.flowerId === popupFlowerId
            )
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            ),
    [photos, popupFlowerId]
  );

  const selectedFlower =
    selected?.kind === 'flower'
      ? placedFlowers.find(
          (item) => item.instanceId === selected.instanceId
        )
      : undefined;

  const selectedDecoration =
    selected?.kind === 'decoration'
      ? decorations.find(
          (item) => item.instanceId === selected.instanceId
        )
      : undefined;

  const selectedItem = selectedFlower ?? selectedDecoration;

  const selectedName = selectedFlower
    ? flowerMap.get(selectedFlower.flowerId)?.name ?? '꽃'
    : selectedDecoration
    ? DECORATIONS.find(
        (item) => item.type === selectedDecoration.type
      )?.name ?? '장식'
    : '';

  const activeTheme =
    THEMES.find((item) => item.id === theme) ?? THEMES[0];

  // 기존 배치와 충분히 떨어진 빈 공간을 우선 선택
  const findFreePosition = (
    size: number
  ): { x: number; y: number } => {
    const allItems = [...placedFlowers, ...decorations];

    const candidates = [
      ...INITIAL_POSITIONS,
      ...Array.from({ length: 30 }, (_, index) => ({
        x: 0.12 + (index % 6) * 0.15,
        y: 0.12 + (Math.floor(index / 6) % 5) * 0.18,
      })),
    ];

    let best = candidates[0];
    let bestDistance = -1;

    for (const candidate of candidates) {
      let nearestDistance = Infinity;

      for (const item of allItems) {
        const dx = candidate.x - item.x;
        const dy = candidate.y - item.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        nearestDistance = Math.min(
          nearestDistance,
          distance
        );
      }

      if (allItems.length === 0) {
        return candidate;
      }

      if (nearestDistance > bestDistance) {
        bestDistance = nearestDistance;
        best = candidate;
      }
    }

    const marginX =
      canvasWidth > 0
        ? Math.min(0.45, size / (2 * canvasWidth))
        : 0.1;

    const marginY =
      canvasHeight > 0
        ? Math.min(0.45, size / (2 * canvasHeight))
        : 0.1;

    return {
      x: clamp(best.x, marginX, 1 - marginX),
      y: clamp(best.y, marginY, 1 - marginY),
    };
  };

  const nextLayer = () => {
    const existingLayers = [
      ...decorations.map((item, index) => item.layer ?? index),
      ...placedFlowers.map(
        (item, index) => item.layer ?? decorations.length + index
      ),
    ];
    return existingLayers.length ? Math.max(...existingLayers) + 1 : 0;
  };

  const addFlower = (flowerId: number) => {
    setEditMode(true);
    if (!ready || !flowerMap.has(flowerId)) return;
    if (placedFlowers.length >= MAX_FLOWERS) return;

    const size = 78;

    const item: PlacedFlower = {
      instanceId: makeId(),
      flowerId,
      ...findFreePosition(size),
      size,
      rotation: 0,
      layer: nextLayer(),
    };

    setPlacedFlowers((previous) => [...previous, item]);

    setSelected({
      kind: 'flower',
      instanceId: item.instanceId,
    });
  };

  const addDecoration = (type: DecorationType) => {
    setEditMode(true);
    if (!ready || decorations.length >= MAX_DECORATIONS) {
      return;
    }

    const size = type === 'tree' ? 95 : 70;

    const item: PlacedDecoration = {
      instanceId: makeId(),
      type,
      ...findFreePosition(size),
      size,
      rotation: 0,
      layer: nextLayer(),
    };

    setDecorations((previous) => [...previous, item]);

    setSelected({
      kind: 'decoration',
      instanceId: item.instanceId,
    });
  };

  const moveFlower = useCallback(
    (id: string, x: number, y: number) => {
      setPlacedFlowers((previous) =>
        previous.map((item) =>
          item.instanceId === id
            ? { ...item, x, y }
            : item
        )
      );
    },
    []
  );

  const moveDecoration = useCallback(
    (id: string, x: number, y: number) => {
      setDecorations((previous) =>
        previous.map((item) =>
          item.instanceId === id
            ? { ...item, x, y }
            : item
        )
      );
    },
    []
  );

  const updateSelected = (
    update: (item: GardenItem) => GardenItem
  ) => {
    if (!selected) return;

    if (selected.kind === 'flower') {
      setPlacedFlowers((previous) =>
        previous.map((item) =>
          item.instanceId === selected.instanceId
            ? { ...item, ...update(item) }
            : item
        )
      );
    } else {
      setDecorations((previous) =>
        previous.map((item) =>
          item.instanceId === selected.instanceId
            ? { ...item, ...update(item) }
            : item
        )
      );
    }
  };

  const nudgeSelected = (dx: number, dy: number) => {
    if (!editMode || canvasWidth <= 0) return;
    updateSelected((item) => {
      const marginX = Math.min(0.5, item.size / (2 * canvasWidth));
      const marginY = Math.min(0.5, item.size / (2 * canvasHeight));
      return {
        ...item,
        x: clamp(item.x + dx / canvasWidth, marginX, 1 - marginX),
        y: clamp(item.y + dy / canvasHeight, marginY, 1 - marginY),
      };
    });
  };

  const changeSize = (delta: number) => {
    updateSelected((item) => ({
      ...item,
      size: clamp(item.size + delta, MIN_SIZE, MAX_SIZE),
    }));
  };

  const rotate = (delta: number) => {
    updateSelected((item) => ({
      ...item,
      rotation:
        (item.rotation + delta + 360) % 360,
    }));
  };

  const resetSelected = () => {
    updateSelected((item) => ({
      ...item,
      size: 78,
      rotation: 0,
    }));
  };

  // 선택한 항목을 전체 꽃·장식의 가장 앞 또는 가장 뒤로 보낸다.
  // zIndex뿐 아니라 실제 렌더링 순서도 함께 변경해 웹에서도 확실히 반영한다.
  const changeLayer = (direction: 'front' | 'back') => {
    if (!selected || !editMode) return;

    const ordered = [
      ...decorations.map((item, index) => ({
        kind: 'decoration' as const,
        instanceId: item.instanceId,
        layer: item.layer ?? index,
        order: index,
      })),
      ...placedFlowers.map((item, index) => ({
        kind: 'flower' as const,
        instanceId: item.instanceId,
        layer: item.layer ?? decorations.length + index,
        order: decorations.length + index,
      })),
    ].sort((a, b) => a.layer - b.layer || a.order - b.order);

    const selectedIndex = ordered.findIndex(
      (item) =>
        item.kind === selected.kind &&
        item.instanceId === selected.instanceId
    );
    if (selectedIndex === -1) return;

    const [moving] = ordered.splice(selectedIndex, 1);
    if (direction === 'front') {
      ordered.push(moving);
    } else {
      ordered.unshift(moving);
    }

    const layers = new Map(
      ordered.map((item, index) => [item.instanceId, index])
    );

    setDecorations((previous) =>
      previous.map((item) => ({
        ...item,
        layer: layers.get(item.instanceId) ?? item.layer,
      }))
    );
    setPlacedFlowers((previous) =>
      previous.map((item) => ({
        ...item,
        layer: layers.get(item.instanceId) ?? item.layer,
      }))
    );
  };

  const removeSelected = () => {
    if (!selected) return;

    if (selected.kind === 'flower') {
      setPlacedFlowers((previous) =>
        previous.filter(
          (item) => item.instanceId !== selected.instanceId
        )
      );
    } else {
      setDecorations((previous) =>
        previous.filter(
          (item) => item.instanceId !== selected.instanceId
        )
      );
    }

    setSelected(null);
  };

  const clearGarden = () => {
    if (!placedFlowers.length && !decorations.length) {
      return;
    }

    confirmClear(() => {
      setPlacedFlowers([]);
      setDecorations([]);
      setSelected(null);
    });
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/mypage');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.page}>
          <View style={styles.header}>
            <TouchableOpacity onPress={goBack}>
              <Ionicons
                name="arrow-back"
                size={22}
                color={INK}
              />
            </TouchableOpacity>

            <Text style={styles.archive}>
              FLORÉ · BOTANICAL ARCHIVE
            </Text>

            <Ionicons
              name="flower-outline"
              size={22}
              color={INK}
            />
          </View>

          <Text style={styles.overline}>
            VOL. 03 — MY FLOWER GARDEN
          </Text>

          <Text style={styles.title}>
            My Flower Garden
          </Text>

          <Text style={styles.subtitle}>
            나만의 꽃 정원
          </Text>

          <Text style={styles.description}>
            발견한 꽃과 작은 장식으로 나만의 정원을 꾸며보세요.
          </Text>

          <View style={styles.divider} />

          <View style={styles.gardenInfo}>
            <View>
              <Text style={styles.overline}>
                MY LITTLE GARDEN
              </Text>

              <Text style={styles.infoTitle}>
                꽃이 피어나는 공간
              </Text>
            </View>

            <View style={styles.infoRight}>
              <Text style={styles.infoCount}>
                꽃 {placedFlowers.length} · 장식{' '}
                {decorations.length}
              </Text>

              <Text style={styles.mutedText}>
                {saving
                  ? '저장 중...'
                  : ready
                  ? '자동 저장'
                  : '불러오는 중'}
              </Text>
            </View>
          </View>

          <View style={styles.modeBar}>
            <View style={styles.modeInfo}>
              <Ionicons name={editMode ? 'create-outline' : 'eye-outline'} size={18} color={INK} />
              <View style={{ flex: 1 }}>
                <Text style={styles.modeTitle}>{editMode ? '정원 편집 모드' : '정원 감상 모드'}</Text>
                <Text style={styles.mutedText}>{editMode ? '꽃과 장식을 움직이거나 선택해 조절하세요.' : '꽃을 누르면 촬영한 사진을 볼 수 있어요.'}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.modeButton, editMode && styles.modeButtonActive]}
              onPress={() => { setEditMode((previous) => !previous); setSelected(null); }}
              accessibilityRole="button"
              accessibilityLabel={editMode ? '감상 모드로 전환' : '편집 모드로 전환'}
            >
              <Text style={[styles.modeButtonText, editMode && styles.modeButtonTextActive]}>
                {editMode ? '편집 완료' : '꾸미기'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 실제 화면 너비를 측정하는 정원 */}
          <View
            style={[
              styles.canvasOuter,
              {
                backgroundColor: activeTheme.background,
              },
            ]}
          >
            <View
              style={styles.canvasMeasure}
              onLayout={(event) => {
                const measured =
                  event.nativeEvent.layout.width;

                if (
                  measured > 0 &&
                  Math.abs(measured - canvasWidth) > 1
                ) {
                  setCanvasWidth(measured);
                }
              }}
            >
              <View
                style={[
                  styles.canvas,
                  {
                    height: canvasHeight,
                  },
                ]}
              >
                <Image
                  pointerEvents="none"
                  source={activeTheme.image}
                  resizeMode="stretch"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: '100%',
                    height: '100%',
                  }}
                />
                <View pointerEvents="none" style={styles.canvasInner} />

                {canvasWidth > 0 &&
                  [
                    ...decorations.map((item, index) => ({
                      kind: 'decoration' as const,
                      item,
                      layer: item.layer ?? index,
                      order: index,
                    })),
                    ...placedFlowers.map((item, index) => ({
                      kind: 'flower' as const,
                      item,
                      layer: item.layer ?? decorations.length + index,
                      order: decorations.length + index,
                    })),
                  ]
                    .sort((a, b) => a.layer - b.layer || a.order - b.order)
                    .map((entry, index) => {
                      if (entry.kind === 'decoration') {
                        const item = entry.item;
                        return (
                          <MovableItem
                            key={item.instanceId}
                            item={{ ...item, layer: index + 10 }}
                            canvasWidth={canvasWidth}
                            canvasHeight={canvasHeight}
                            editable={editMode}
                            selected={
                              selected?.kind === 'decoration' &&
                              selected.instanceId === item.instanceId
                            }
                            onMove={moveDecoration}
                            onTap={() => {
                              if (editMode) {
                                setSelected({
                                  kind: 'decoration',
                                  instanceId: item.instanceId,
                                });
                              }
                            }}
                          >
                            <DecorationIllustration
                              type={item.type}
                              size={item.size}
                            />
                          </MovableItem>
                        );
                      }

                      const item = entry.item;
                      const flower = flowerMap.get(item.flowerId);
                      if (!flower) return null;

                      return (
                        <MovableItem
                          key={item.instanceId}
                          item={{ ...item, layer: index + 10 }}
                          canvasWidth={canvasWidth}
                          canvasHeight={canvasHeight}
                          editable={editMode}
                          selected={
                            selected?.kind === 'flower' &&
                            selected.instanceId === item.instanceId
                          }
                          onMove={moveFlower}
                          onTap={() => {
                            if (editMode) {
                              setSelected({
                                kind: 'flower',
                                instanceId: item.instanceId,
                              });
                            } else {
                              setPopupFlowerId(item.flowerId);
                            }
                          }}
                        >
                          <FlowerIllustration
                            flower={flower}
                            size={item.size}
                          />
                        </MovableItem>
                      );
                    })}

                {placedFlowers.length === 0 &&
                  decorations.length === 0 && (
                    <View
                      pointerEvents="none"
                      style={styles.emptyGarden}
                    >
                      <Ionicons
                        name="leaf-outline"
                        size={36}
                        color={MUTED}
                      />

                      <Text style={styles.bodyText}>
                        아직 비어 있는 정원
                      </Text>

                      <Text style={styles.mutedText}>
                        아래에서 꽃과 장식을 추가해보세요.
                      </Text>
                    </View>
                  )}

                <View
                  pointerEvents="none"
                  style={styles.stamp}
                >
                  <Text style={styles.stampText}>
                    FLORÉ · PRIVATE GARDEN
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.guide}>
            <Ionicons
              name="information-circle-outline"
              size={17}
              color={MUTED}
            />

            <Text style={styles.guideText}>
              감상 모드에서는 꽃을 눌러 촬영 사진을 확인하세요.
              꾸미기 모드에서는 꽃과 장식을 선택하거나 드래그하여 편집할 수 있어요.
            </Text>
          </View>

          {/* 심은 꽃 */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              PLANTED FLOWERS
            </Text>

            <Text style={styles.sectionCount}>
              {placedFlowers.length} PLANTED
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            목록에서 꽃을 선택하면 크기와 방향을 조절할 수 있어요.
          </Text>

          {placedFlowers.length === 0 ? (
            <View style={styles.emptyList}>
              <Text style={styles.mutedText}>
                아직 심은 꽃이 없습니다.
              </Text>
            </View>
          ) : (
            <View style={styles.decorationListContainer}>
              <View style={styles.decorationScrollHeader}>
                <Text style={styles.mutedText}>
                  좌우로 스크롤해 모든 꽃을 확인하세요.
                </Text>
                <View style={styles.decorationScrollControls}>
                  <TouchableOpacity
                    style={styles.decorationScrollButton}
                    onPress={() => scrollFlowers(-1)}
                    accessibilityLabel="심은 꽃 목록 왼쪽으로 스크롤"
                  >
                    <Ionicons name="chevron-back" size={18} color={INK} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.decorationScrollButton}
                    onPress={() => scrollFlowers(1)}
                    accessibilityLabel="심은 꽃 목록 오른쪽으로 스크롤"
                  >
                    <Ionicons name="chevron-forward" size={18} color={INK} />
                  </TouchableOpacity>
                </View>
              </View>
              <ScrollView
                ref={flowerListRef}
                horizontal
                nestedScrollEnabled
                scrollEnabled
                showsHorizontalScrollIndicator
                persistentScrollbar
                style={styles.decorationScrollView}
                contentContainerStyle={styles.decorationHorizontalList}
                onLayout={(event) =>
                  setFlowerViewportWidth(event.nativeEvent.layout.width)
                }
                onContentSizeChange={(width) =>
                  setFlowerContentWidth(width)
                }
                onScroll={(event) => {
                  flowerScrollX.current = event.nativeEvent.contentOffset.x;
                }}
                scrollEventThrottle={16}
              >
              {placedFlowers.map((item, index) => {
                const flower = flowerMap.get(item.flowerId);

                if (!flower) return null;

                const active =
                  selected?.kind === 'flower' &&
                  selected.instanceId === item.instanceId;

                return (
                  <TouchableOpacity
                    key={item.instanceId}
                    style={[
                      styles.smallCard,
                      active && styles.activeCard,
                    ]}
                    onPress={() => {
                      setEditMode(true);
                      setSelected({
                        kind: 'flower',
                        instanceId: item.instanceId,
                      });
                    }}
                  >
                    <FlowerIllustration
                      flower={flower}
                      size={48}
                    />

                    <Text
                      style={styles.smallCardName}
                      numberOfLines={1}
                    >
                      {flower.name}
                    </Text>

                    <Text style={styles.smallCardCaption}>
                      NO. {String(index + 1).padStart(2, '0')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              </ScrollView>
            </View>
          )}

          {/* 장식 관리 */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              PLACED DECORATIONS
            </Text>

            <Text style={styles.sectionCount}>
              {decorations.length} ITEMS
            </Text>
          </View>

          {decorations.length === 0 ? (
            <View style={styles.emptyList}>
              <Text style={styles.mutedText}>
                아직 배치한 장식이 없습니다.
              </Text>
            </View>
          ) : (
            <View style={styles.decorationListContainer}>
              <View style={styles.decorationScrollHeader}>
                <Text style={styles.mutedText}>
                  좌우로 스크롤해 모든 장식을 확인하세요.
                </Text>
                <View style={styles.decorationScrollControls}>
                  <TouchableOpacity
                    style={styles.decorationScrollButton}
                    onPress={() => scrollDecorations(-1)}
                    accessibilityLabel="장식 목록 왼쪽으로 스크롤"
                  >
                    <Ionicons name="chevron-back" size={18} color={INK} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.decorationScrollButton}
                    onPress={() => scrollDecorations(1)}
                    accessibilityLabel="장식 목록 오른쪽으로 스크롤"
                  >
                    <Ionicons name="chevron-forward" size={18} color={INK} />
                  </TouchableOpacity>
                </View>
              </View>
              <ScrollView
                ref={decorationListRef}
                horizontal
                nestedScrollEnabled
                scrollEnabled
                showsHorizontalScrollIndicator
                persistentScrollbar
                style={styles.decorationScrollView}
                contentContainerStyle={styles.decorationHorizontalList}
                onLayout={(event) =>
                  setDecorationViewportWidth(event.nativeEvent.layout.width)
                }
                onContentSizeChange={(width) =>
                  setDecorationContentWidth(width)
                }
                onScroll={(event) => {
                  decorationScrollX.current = event.nativeEvent.contentOffset.x;
                }}
                scrollEventThrottle={16}
              >
              {decorations.map((item, index) => {
                const definition = DECORATIONS.find(
                  (entry) => entry.type === item.type
                )!;

                const active =
                  selected?.kind === 'decoration' &&
                  selected.instanceId === item.instanceId;

                return (
                  <TouchableOpacity
                    key={item.instanceId}
                    style={[
                      styles.smallCard,
                      active && styles.activeCard,
                    ]}
                    onPress={() => {
                      setEditMode(true);
                      setSelected({
                        kind: 'decoration',
                        instanceId: item.instanceId,
                      });
                    }}
                  >
                    <DecorationIllustration
                      type={item.type}
                      size={48}
                    />

                    <Text style={styles.smallCardName}>
                      {definition.name}
                    </Text>

                    <Text style={styles.smallCardCaption}>
                      NO. {String(index + 1).padStart(2, '0')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              </ScrollView>
            </View>
          )}

          {/* 선택 항목 편집 */}
          {editMode && selectedItem && (
            <View style={styles.editor}>
              <View style={styles.between}>
                <View>
                  <Text style={styles.overline}>
                    {selected?.kind === 'flower'
                      ? 'FLOWER EDITOR'
                      : 'DECORATION EDITOR'}
                  </Text>

                  <Text style={styles.editorTitle}>
                    {selectedName}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setSelected(null)}
                >
                  <Ionicons
                    name="close"
                    size={21}
                    color={INK}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.positionEditor}>
                <Text style={styles.bodyText}>위치 미세 조절 · 5px 단위</Text>
                <View style={styles.directionPad}>
                  <TouchableOpacity style={styles.directionButton} onPress={() => nudgeSelected(0, -5)} accessibilityLabel="위로 이동"><Ionicons name="chevron-up" size={20} color={INK} /></TouchableOpacity>
                  <View style={styles.directionMiddle}>
                    <TouchableOpacity style={styles.directionButton} onPress={() => nudgeSelected(-5, 0)} accessibilityLabel="왼쪽으로 이동"><Ionicons name="chevron-back" size={20} color={INK} /></TouchableOpacity>
                    <Ionicons name="move-outline" size={18} color={MUTED} />
                    <TouchableOpacity style={styles.directionButton} onPress={() => nudgeSelected(5, 0)} accessibilityLabel="오른쪽으로 이동"><Ionicons name="chevron-forward" size={20} color={INK} /></TouchableOpacity>
                  </View>
                  <TouchableOpacity style={styles.directionButton} onPress={() => nudgeSelected(0, 5)} accessibilityLabel="아래로 이동"><Ionicons name="chevron-down" size={20} color={INK} /></TouchableOpacity>
                </View>
              </View>

              <View style={styles.editorRow}>
                <Text style={styles.bodyText}>겹침 순서</Text>
                <View style={styles.controls}>
                  <TouchableOpacity
                    style={styles.outlineButton}
                    onPress={() => changeLayer('back')}
                    accessibilityLabel="선택 항목 한 단계 뒤로 보내기"
                  >
                    <Ionicons name="arrow-down-outline" size={16} color={INK} />
                    <Text style={styles.buttonText}>뒤로가기</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.outlineButton}
                    onPress={() => changeLayer('front')}
                    accessibilityLabel="선택 항목 한 단계 앞으로 가져오기"
                  >
                    <Ionicons name="arrow-up-outline" size={16} color={INK} />
                    <Text style={styles.buttonText}>앞으로 가기</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.editorRow}>
                <Text style={styles.bodyText}>
                  꽃·장식 크기
                </Text>

                <View style={styles.controls}>
                  <TouchableOpacity
                    style={styles.squareButton}
                    onPress={() => changeSize(-10)}
                    disabled={selectedItem.size <= MIN_SIZE}
                  >
                    <Ionicons
                      name="remove"
                      size={19}
                      color={INK}
                    />
                  </TouchableOpacity>

                  <Text style={styles.controlValue}>
                    {selectedItem.size}
                  </Text>

                  <TouchableOpacity
                    style={styles.squareButton}
                    onPress={() => changeSize(10)}
                    disabled={selectedItem.size >= MAX_SIZE}
                  >
                    <Ionicons
                      name="add"
                      size={19}
                      color={INK}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.editorRow}>
                <Text style={styles.bodyText}>
                  회전
                </Text>

                <View style={styles.controls}>
                  <TouchableOpacity
                    style={styles.squareButton}
                    onPress={() => rotate(-15)}
                  >
                    <Ionicons
                      name="arrow-undo-outline"
                      size={18}
                      color={INK}
                    />
                  </TouchableOpacity>

                  <Text style={styles.controlValue}>
                    {selectedItem.rotation}°
                  </Text>

                  <TouchableOpacity
                    style={styles.squareButton}
                    onPress={() => rotate(15)}
                  >
                    <Ionicons
                      name="arrow-redo-outline"
                      size={18}
                      color={INK}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.outlineButton}
                  onPress={resetSelected}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={16}
                    color={INK}
                  />

                  <Text style={styles.buttonText}>
                    크기·회전 초기화
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.darkButton}
                  onPress={removeSelected}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={PAPER}
                  />

                  <Text style={styles.darkButtonText}>
                    {selected?.kind === 'flower'
                      ? '꽃 제거'
                      : '장식 제거'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 정원 배경 */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              GARDEN STYLE
            </Text>

            <Text style={styles.sectionCount}>
              03 STYLES
            </Text>
          </View>

          <View style={styles.themeRow}>
            {THEMES.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.themeCard,
                  theme === item.id && styles.activeCard,
                ]}
                onPress={() => setTheme(item.id)}
                disabled={!ready}
              >
                <View
                  style={[
                    styles.themePreview,
                    { backgroundColor: item.background },
                  ]}
                >
                  <Image
                    source={item.image}
                    resizeMode="cover"
                    style={{ width: '100%', height: '100%' }}
                  />
                </View>

                <Text style={styles.themeName}>
                  {item.name}
                </Text>

                {theme === item.id && (
                  <Ionicons
                    name="checkmark-circle"
                    size={15}
                    color={INK}
                    style={styles.themeCheck}
                  />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* 장식 추가 */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              GARDEN DECORATIONS
            </Text>

            <Text style={styles.sectionCount}>
              {decorations.length} / {MAX_DECORATIONS}
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            장식을 선택해 정원에 배치해보세요.
          </Text>

          <View style={styles.itemGrid}>
            {DECORATIONS.map((item) => (
              <TouchableOpacity
                key={item.type}
                style={styles.gridCard}
                onPress={() => addDecoration(item.type)}
                disabled={
                  !ready ||
                  decorations.length >= MAX_DECORATIONS
                }
              >
                <View style={styles.gridImage}>
                  <DecorationIllustration
                    type={item.type}
                    size={65}
                  />
                </View>

                <Text style={styles.gridName}>
                  {item.name}
                </Text>

                <View style={styles.addRow}>
                  <Ionicons
                    name="add-circle-outline"
                    size={14}
                    color={MUTED}
                  />

                  <Text style={styles.mutedText}>
                    배치하기
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* 도감 꽃 */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              MY FLOWER COLLECTION
            </Text>

            <Text style={styles.sectionCount}>
              {availableFlowers.length} FLOWERS
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            도감에서 발견한 꽃만 정원에 심을 수 있어요.
          </Text>

          {loading ? (
            <View style={styles.emptyList}>
              <ActivityIndicator color={INK} />

              <Text style={styles.mutedText}>
                꽃을 불러오는 중...
              </Text>
            </View>
          ) : availableFlowers.length === 0 ? (
            <View style={styles.emptyList}>
              <Text style={styles.mutedText}>
                아직 발견한 꽃이 없어요.
              </Text>

              <TouchableOpacity
                onPress={() => router.push('/collection')}
              >
                <Text style={styles.bodyText}>
                  꽃 도감으로 이동
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.itemGrid}>
              {availableFlowers.map((flower) => (
                <TouchableOpacity
                  key={flower.id}
                  style={styles.gridCard}
                  onPress={() => addFlower(flower.id)}
                  disabled={
                    !ready ||
                    placedFlowers.length >= MAX_FLOWERS
                  }
                >
                  <View style={styles.gridImage}>
                    <FlowerIllustration
                      flower={flower}
                      size={65}
                    />
                  </View>

                  <Text
                    style={styles.gridName}
                    numberOfLines={1}
                  >
                    {flower.name}
                  </Text>

                  <View style={styles.addRow}>
                    <Ionicons
                      name="add-circle-outline"
                      size={14}
                      color={MUTED}
                    />

                    <Text style={styles.mutedText}>
                      심기
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* 정원 관리 */}
          <TouchableOpacity
            style={styles.clearButton}
            onPress={clearGarden}
            disabled={
              !ready ||
              (!placedFlowers.length && !decorations.length)
            }
          >
            <Ionicons
              name="refresh-outline"
              size={18}
              color={INK}
            />

            <Text style={styles.buttonText}>
              정원 비우기
            </Text>
          </TouchableOpacity>

          <View style={styles.guide}>
            <Ionicons
              name="save-outline"
              size={17}
              color={MUTED}
            />

            <Text style={styles.guideText}>
              꽃과 장식의 위치, 크기, 회전 및 정원 배경은
              자동으로 저장됩니다.
            </Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.footer}>
            GROW YOUR OWN LITTLE GARDEN
          </Text>

          <Text style={styles.footerDescription}>
            발견한 꽃들이 모여 하나의 정원이 됩니다.
          </Text>
        </View>
      </ScrollView>

      <FlowerPhotoPopup
        flower={popupFlower}
        photos={popupPhotos}
        onClose={() => setPopupFlowerId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PAPER,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingBottom: 45,
  },
  page: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 34,
  },
  archive: {
    fontSize: 9,
    letterSpacing: 1.5,
    color: MUTED,
  },
  overline: {
    fontSize: 9,
    letterSpacing: 1.5,
    color: MUTED,
    marginBottom: 8,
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
  description: {
    marginTop: 17,
    marginBottom: 25,
    fontSize: 12,
    lineHeight: 21,
    color: MUTED,
  },
  divider: {
    height: 1,
    backgroundColor: LINE,
    marginVertical: 18,
  },
  gardenInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: INK,
  },
  infoRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  infoCount: {
    fontSize: 13,
    fontWeight: '600',
    color: INK,
  },
  mutedText: {
    color: MUTED,
    fontSize: 10,
  },
  bodyText: {
    color: INK,
    fontSize: 12,
    fontWeight: '500',
  },

  modeBar: {
    borderWidth: 1,
    borderColor: LINE,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modeInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modeTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: INK,
    marginBottom: 5,
  },
  modeButton: {
    borderWidth: 1,
    borderColor: INK,
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  modeButtonActive: {
    backgroundColor: INK,
  },
  modeButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: INK,
  },
  modeButtonTextActive: {
    color: PAPER,
  },
  positionEditor: {
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 12,
  },
  directionPad: {
    alignItems: 'center',
    gap: 4,
  },
  directionMiddle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  directionButton: {
    width: 38,
    height: 34,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 정원 너비 문제 수정
  canvasOuter: {
    width: '100%',
    borderWidth: 1,
    borderColor: LINE,
    padding: 12,
    overflow: 'hidden',
  },
  canvasMeasure: {
    width: '100%',
    alignSelf: 'stretch',
  },
  canvas: {
    width: '100%',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(39,39,37,0.18)',
    overflow: 'hidden',
  },
  canvasInner: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 7,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  gardenBed: {
    position: 'absolute',
    alignSelf: 'center',
    top: '13%',
    borderRadius: 999,
    backgroundColor: SOIL,
    opacity: 0.4,
  },
  verticalLine: {
    position: 'absolute',
    height: '100%',
    width: 1,
    backgroundColor: 'rgba(39,39,37,0.06)',
  },
  horizontalLine: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(39,39,37,0.06)',
  },
  movable: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 8,
  },

  // 장식 스타일
  decorationIllustration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  potDecoration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  potBase: {
    backgroundColor: '#B68B70',
    borderWidth: 1,
    borderColor: '#98715B',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    marginTop: -3,
  },
  stoneDecoration: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  stoneShape: {
    backgroundColor: '#C3C0B8',
    borderWidth: 1,
    borderColor: '#99968F',
    borderRadius: 999,
  },
  treeDecoration: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  treeLeaves: {
    backgroundColor: '#8FA287',
    borderWidth: 2,
    borderColor: '#73866D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  treeTrunk: {
    backgroundColor: '#9D8065',
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    marginTop: -3,
  },
  benchDecoration: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  benchSlat: {
    width: '85%',
    borderWidth: 1,
    borderColor: '#896B51',
    backgroundColor: '#B99A7B',
    borderRadius: 3,
  },
  benchSeat: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#896B51',
    backgroundColor: '#A98464',
    borderRadius: 3,
  },
  benchLegRow: {
    width: '82%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  benchLeg: {
    width: '10%',
    backgroundColor: '#896B51',
    borderRadius: 2,
  },
  fenceDecoration: {
    width: '80%',
    height: '65%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
  },
  fencePost: {
    backgroundColor: '#C4AE90',
    borderWidth: 1,
    borderColor: '#9D8A70',
    borderRadius: 3,
  },
  fenceRailTop: {
    position: 'absolute',
    top: '28%',
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: '#B39C7E',
  },
  fenceRailBottom: {
    position: 'absolute',
    bottom: '28%',
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: '#B39C7E',
  },
  pondDecoration: {
    backgroundColor: '#BDD4D6',
    borderWidth: 3,
    borderColor: '#86A9AF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyGarden: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stamp: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
  },
  stampText: {
    color: MUTED,
    fontSize: 8,
    letterSpacing: 1.5,
  },
  guide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 14,
    marginBottom: 32,
  },
  guideText: {
    flex: 1,
    color: MUTED,
    fontSize: 11,
    lineHeight: 19,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: INK,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  sectionCount: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 1,
  },
  sectionDescription: {
    color: MUTED,
    fontSize: 11,
    lineHeight: 18,
    marginBottom: 18,
  },
  emptyList: {
    borderWidth: 1,
    borderColor: LINE,
    minHeight: 85,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 28,
    padding: 15,
  },
  decorationListContainer: {
    width: '100%',
    minWidth: 0,
    marginBottom: 25,
  },
  decorationScrollHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  decorationScrollControls: {
    flexDirection: 'row',
    gap: 6,
  },
  decorationScrollButton: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorationScrollView: {
    width: '100%',
    maxWidth: '100%',
    flexGrow: 0,
  },
  horizontalList: {
    gap: 10,
    paddingBottom: 5,
    marginBottom: 30,
  },
  decorationHorizontalList: {
    gap: 10,
    paddingBottom: 14,
    paddingRight: 12,
  },
  smallCard: {
    width: 105,
    minHeight: 115,
    padding: 10,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  activeCard: {
    borderColor: INK,
    backgroundColor: '#EEECE5',
  },
  smallCardName: {
    color: INK,
    fontSize: 11,
    marginTop: 8,
  },
  smallCardCaption: {
    color: MUTED,
    fontSize: 9,
    marginTop: 6,
  },
  editor: {
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: '#FBFAF6',
    padding: 18,
    marginBottom: 38,
  },
  editorTitle: {
    color: INK,
    fontSize: 19,
    fontWeight: '600',
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  editorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingVertical: 15,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  squareButton: {
    width: 33,
    height: 33,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlValue: {
    width: 43,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: INK,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },
  outlineButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: INK,
    minHeight: 42,
    paddingHorizontal: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  darkButton: {
    flex: 1,
    backgroundColor: INK,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  buttonText: {
    color: INK,
    fontSize: 11,
    fontWeight: '600',
  },
  darkButtonText: {
    color: PAPER,
    fontSize: 11,
    fontWeight: '600',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 38,
  },
  themeCard: {
    flex: 1,
    minWidth: 0,
    padding: 9,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    position: 'relative',
  },
  themePreview: {
    width: '100%',
    height: 66,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeName: {
    fontSize: 11,
    color: INK,
    marginTop: 10,
    textAlign: 'center',
  },
  themeCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
  },
  itemGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 38,
  },
  gridCard: {
    width: '30%',
    minHeight: 125,
    padding: 8,
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
  },
  gridImage: {
    width: '100%',
    height: 75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridName: {
    color: INK,
    fontSize: 11,
    marginTop: 7,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 7,
  },
  clearButton: {
    borderWidth: 1,
    borderColor: INK,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footer: {
    marginTop: 22,
    color: INK,
    fontSize: 10,
    letterSpacing: 1.7,
    textAlign: 'center',
  },
  footerDescription: {
    marginTop: 12,
    color: MUTED,
    fontSize: 11,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(25,25,23,0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: PAPER,
    borderWidth: 1,
    borderColor: LINE,
    padding: 20,
  },
  modalTitle: {
    color: INK,
    fontSize: 20,
    fontWeight: '600',
  },
  photoFrame: {
    width: '100%',
    height: 230,
    backgroundColor: '#EDEAE2',
    borderWidth: 1,
    borderColor: LINE,
    padding: 8,
    marginBottom: 15,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  emptyPhoto: {
    minHeight: 210,
    backgroundColor: '#F1EFE8',
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  modalFooter: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: 24,
  },
});
