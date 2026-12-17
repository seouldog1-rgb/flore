
import {
    useCallback,
    useMemo,
    useState,
} from 'react';

import {
    ActivityIndicator,
    Alert,
    Image,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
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
    addFlowerJournal,
    deleteFlowerJournal,
    getFlowerJournals,
    updateFlowerJournal,
    type FlowerJournal,
} from '../services/flowerJournalStorage';

import {
    getFlowerImage,
} from '../constants/flowerImages';

import type { Flower } from '../data/flowers';

const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#85837E';
const LINE = '#DAD8D0';

type JournalForm = {
  flowerId: number | null;
  discoveredDate: string;
  location: string;
  memo: string;
};

function getToday(): string {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function createEmptyForm(): JournalForm {
  return {
    flowerId: null,
    discoveredDate: getToday(),
    location: '',
    memo: '',
  };
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value
    .split('-')
    .map(Number);

  const date = new Date(
    year,
    month - 1,
    day
  );

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function showMessage(
  title: string,
  message: string
) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function FlowerJournalScreen() {
  const router = useRouter();

  const [flowers, setFlowers] =
    useState<Flower[]>([]);

  const [journals, setJournals] =
    useState<FlowerJournal[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [formVisible, setFormVisible] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [form, setForm] =
    useState<JournalForm>(createEmptyForm());

  const [flowerSearch, setFlowerSearch] =
    useState('');

  // 데이터 불러오기
  const loadData = useCallback(async () => {
    const [flowerList, journalList] =
      await Promise.all([
        getAllFlowers(),
        getFlowerJournals(),
      ]);

    setFlowers(flowerList);
    setJournals(journalList);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        try {
          setLoading(true);

          const [flowerList, journalList] =
            await Promise.all([
              getAllFlowers(),
              getFlowerJournals(),
            ]);

          if (active) {
            setFlowers(flowerList);
            setJournals(journalList);
          }
        } catch (error) {
          console.error(
            '꽃 일지 데이터 로드 실패:',
            error
          );

          if (active) {
            showMessage(
              '오류',
              '꽃 일지를 불러오지 못했습니다.'
            );
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      load();

      return () => {
        active = false;
      };
    }, [])
  );

  // 꽃 검색
  const filteredFlowers = useMemo(() => {
    const keyword = flowerSearch.trim().toLowerCase();

    if (!keyword) {
      return flowers;
    }

    return flowers.filter((flower) =>
      flower.name.toLowerCase().includes(keyword)
    );
  }, [flowers, flowerSearch]);

  const selectedFlower = flowers.find(
    (flower) => flower.id === form.flowerId
  );

  // 작성 시작
  const startCreate = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setFlowerSearch('');
    setFormVisible(true);
  };

  // 수정 시작
  const startEdit = (journal: FlowerJournal) => {
    setEditingId(journal.id);

    setForm({
      flowerId: journal.flowerId,
      discoveredDate: journal.discoveredDate,
      location: journal.location,
      memo: journal.memo,
    });

    setFlowerSearch('');
    setFormVisible(true);
  };

  // 작성 취소
  const cancelForm = () => {
    setFormVisible(false);
    setEditingId(null);
    setForm(createEmptyForm());
    setFlowerSearch('');
  };

  // 저장
  const saveJournal = async () => {
    if (saving) {
      return;
    }

    if (form.flowerId === null || !selectedFlower) {
      showMessage(
        '꽃 선택',
        '기록할 꽃을 선택해 주세요.'
      );
      return;
    }

    if (!isValidDate(form.discoveredDate)) {
      showMessage(
        '날짜 확인',
        '날짜를 YYYY-MM-DD 형식으로 입력해 주세요.'
      );
      return;
    }

    if (!form.memo.trim()) {
      showMessage(
        '기록 확인',
        '꽃에 대한 메모를 입력해 주세요.'
      );
      return;
    }

    try {
      setSaving(true);

      const input = {
        flowerId: selectedFlower.id,
        flowerName: selectedFlower.name,
        discoveredDate: form.discoveredDate,
        location: form.location,
        memo: form.memo,
      };

      if (editingId) {
        await updateFlowerJournal(
          editingId,
          input
        );
      } else {
        await addFlowerJournal(input);
      }

      await loadData();

      cancelForm();

      showMessage(
        '저장 완료',
        '꽃 기록이 저장되었습니다.'
      );
    } catch (error) {
      console.error(
        '꽃 기록 저장 실패:',
        error
      );

      showMessage(
        '저장 실패',
        '꽃 기록을 저장하지 못했습니다.'
      );
    } finally {
      setSaving(false);
    }
  };

  // 삭제 실행
  const removeJournal = async (id: string) => {
    try {
      await deleteFlowerJournal(id);
      await loadData();

      showMessage(
        '삭제 완료',
        '꽃 기록이 삭제되었습니다.'
      );
    } catch (error) {
      console.error(
        '꽃 기록 삭제 실패:',
        error
      );

      showMessage(
        '삭제 실패',
        '꽃 기록을 삭제하지 못했습니다.'
      );
    }
  };

  // 삭제 확인
  const confirmDelete = (id: string) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        '이 꽃 기록을 삭제할까요?'
      );

      if (confirmed) {
        void removeJournal(id);
      }

      return;
    }

    Alert.alert(
      '꽃 기록 삭제',
      '이 꽃 기록을 삭제할까요?',
      [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            void removeJournal(id);
          },
        },
      ]
    );
  };

  const goBack = () => {
    if (formVisible) {
      cancelForm();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.page}>
          {/* 상단 헤더 */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={goBack}
              style={styles.headerButton}
            >
              <Ionicons
                name="arrow-back"
                size={22}
                color={INK}
              />
            </TouchableOpacity>

            <Text style={styles.archiveText}>
              FLORÉ · BOTANICAL ARCHIVE
            </Text>

            <Ionicons
              name="book-outline"
              size={22}
              color={INK}
            />
          </View>

          {/* 제목 */}
          <View style={styles.titleSection}>
            <Text style={styles.chapterText}>
              VOL. 02 — BOTANICAL JOURNAL
            </Text>

            <Text style={styles.title}>
              My Flower Journal
            </Text>

            <Text style={styles.subtitle}>
              나의 꽃 기록 일지
            </Text>

            <Text style={styles.description}>
              꽃과 함께한 순간을 기록하고
              나만의 식물 이야기를 남겨보세요.
            </Text>
          </View>

          <View style={styles.divider} />

          {/* 기록 현황 */}
          <View style={styles.recordHeader}>
            <View>
              <Text style={styles.recordLabel}>
                JOURNAL RECORDS
              </Text>

              <Text style={styles.recordCount}>
                {journals.length}개의 꽃 기록
              </Text>
            </View>

            {!formVisible && (
              <TouchableOpacity
                style={styles.newButton}
                onPress={startCreate}
              >
                <Ionicons
                  name="add"
                  size={18}
                  color={PAPER}
                />

                <Text style={styles.newButtonText}>
                  기록 작성
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 기록 작성 / 수정 */}
          {formVisible && (
            <View style={styles.formCard}>
              <View style={styles.formHeader}>
                <View>
                  <Text style={styles.formOverline}>
                    BOTANICAL MEMORY
                  </Text>

                  <Text style={styles.formTitle}>
                    {editingId
                      ? '꽃 기록 수정'
                      : '새로운 꽃 기록'}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={cancelForm}
                  style={styles.closeButton}
                >
                  <Ionicons
                    name="close"
                    size={22}
                    color={INK}
                  />
                </TouchableOpacity>
              </View>

              {/* 꽃 선택 */}
              <Text style={styles.fieldLabel}>
                꽃 선택 *
              </Text>

              {selectedFlower && (
                <View style={styles.selectedFlower}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color={INK}
                  />

                  <Text style={styles.selectedFlowerText}>
                    {selectedFlower.name}
                  </Text>
                </View>
              )}

              <TextInput
                style={styles.input}
                placeholder="꽃 이름 검색"
                placeholderTextColor={MUTED}
                value={flowerSearch}
                onChangeText={setFlowerSearch}
              />

              <ScrollView
                style={styles.flowerPicker}
                nestedScrollEnabled
                keyboardShouldPersistTaps="always"
              >
                {filteredFlowers.length === 0 ? (
                  <Text style={styles.noFlowerText}>
                    검색 결과가 없습니다.
                  </Text>
                ) : (
                  filteredFlowers.map((flower) => {
                    const selected =
                      form.flowerId === flower.id;

                    return (
                      <TouchableOpacity
                        key={flower.id}
                        style={[
                          styles.flowerOption,
                          selected &&
                            styles.flowerOptionSelected,
                        ]}
                        onPress={() => {
                          setForm((previous) => ({
                            ...previous,
                            flowerId: flower.id,
                          }));
                        }}
                      >
                        <Ionicons
                          name={
                            selected
                              ? 'radio-button-on'
                              : 'radio-button-off'
                          }
                          size={17}
                          color={INK}
                        />

                        <Text
                          style={styles.flowerOptionText}
                        >
                          {flower.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>

              {/* 발견 날짜 */}
              <Text style={styles.fieldLabel}>
                발견 날짜 *
              </Text>

              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={MUTED}
                value={form.discoveredDate}
                onChangeText={(value) =>
                  setForm((previous) => ({
                    ...previous,
                    discoveredDate: value,
                  }))
                }
              />

              {/* 장소 */}
              <Text style={styles.fieldLabel}>
                발견 장소
              </Text>

              <TextInput
                style={styles.input}
                placeholder="예: 학교 정원, 동네 공원"
                placeholderTextColor={MUTED}
                value={form.location}
                onChangeText={(value) =>
                  setForm((previous) => ({
                    ...previous,
                    location: value,
                  }))
                }
              />

              {/* 메모 */}
              <Text style={styles.fieldLabel}>
                꽃에 대한 기록 *
              </Text>

              <TextInput
                style={[
                  styles.input,
                  styles.memoInput,
                ]}
                placeholder={
                  '꽃을 발견했을 때의 모습이나\n기억하고 싶은 순간을 적어보세요.'
                }
                placeholderTextColor={MUTED}
                value={form.memo}
                onChangeText={(value) =>
                  setForm((previous) => ({
                    ...previous,
                    memo: value,
                  }))
                }
                multiline
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  saving && styles.disabledButton,
                ]}
                disabled={saving}
                onPress={saveJournal}
              >
                {saving ? (
                  <ActivityIndicator color={PAPER} />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-outline"
                      size={19}
                      color={PAPER}
                    />

                    <Text style={styles.saveButtonText}>
                      {editingId
                        ? '수정 내용 저장'
                        : '꽃 기록 저장하기'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* 기록 목록 */}
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>
              MY BOTANICAL MEMORIES
            </Text>

            <Text style={styles.listCount}>
              {String(journals.length).padStart(
                2,
                '0'
              )}{' '}
              RECORDS
            </Text>
          </View>

          {loading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator color={INK} />

              <Text style={styles.emptyDescription}>
                꽃 기록을 불러오는 중...
              </Text>
            </View>
          ) : journals.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="flower-outline"
                size={44}
                color={MUTED}
              />

              <Text style={styles.emptyTitle}>
                아직 작성한 꽃 기록이 없어요.
              </Text>

              <Text style={styles.emptyDescription}>
                첫 번째 꽃의 이야기를 기록해 보세요.
              </Text>
            </View>
          ) : (
            <View style={styles.journalList}>
              {journals.map((journal, index) => {
                const flowerImage = getFlowerImage(
                  journal.flowerName
                );

                return (
                  <View
                    key={journal.id}
                    style={styles.journalCard}
                  >
                    <View style={styles.journalTop}>
                      <Text style={styles.journalNumber}>
                        RECORD NO.{' '}
                        {String(index + 1).padStart(
                          3,
                          '0'
                        )}
                      </Text>

                      <Text style={styles.journalDate}>
                        {journal.discoveredDate}
                      </Text>
                    </View>

                    <View style={styles.journalBody}>
                      <View style={styles.journalImageBox}>
                        {flowerImage ? (
                          <Image
                            source={flowerImage}
                            style={styles.journalImage}
                            resizeMode="contain"
                          />
                        ) : (
                          <Ionicons
                            name="flower-outline"
                            size={36}
                            color={MUTED}
                          />
                        )}
                      </View>

                      <View style={styles.journalDetails}>
                        <Text style={styles.journalFlowerName}>
                          {journal.flowerName}
                        </Text>

                        <View style={styles.locationRow}>
                          <Ionicons
                            name="location-outline"
                            size={13}
                            color={MUTED}
                          />

                          <Text style={styles.locationText}>
                            {journal.location ||
                              '장소 미기록'}
                          </Text>
                        </View>

                        <Text style={styles.journalMemo}>
                          {journal.memo}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.journalActions}>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() =>
                          startEdit(journal)
                        }
                      >
                        <Ionicons
                          name="create-outline"
                          size={16}
                          color={INK}
                        />

                        <Text style={styles.actionText}>
                          수정
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() =>
                          confirmDelete(journal.id)
                        }
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color={INK}
                        />

                        <Text style={styles.actionText}>
                          삭제
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.bottomDivider} />

          <Text style={styles.footer}>
            A COLLECTION OF MEMORIES
          </Text>

          <Text style={styles.footerDescription}>
            꽃과 함께한 하루를 오래도록 기억하세요.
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

  headerButton: {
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

  description: {
    marginTop: 17,
    fontSize: 12,
    lineHeight: 21,
    color: MUTED,
  },

  divider: {
    height: 1,
    backgroundColor: LINE,
  },

  recordHeader: {
    marginTop: 25,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  recordLabel: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 1.3,
  },

  recordCount: {
    color: INK,
    fontSize: 17,
    fontWeight: '600',
    marginTop: 8,
  },

  newButton: {
    backgroundColor: INK,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },

  newButtonText: {
    color: PAPER,
    fontSize: 12,
    fontWeight: '600',
  },

  formCard: {
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: '#FBFAF6',
    padding: 20,
    marginBottom: 35,
  },

  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },

  formOverline: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 1.5,
    marginBottom: 8,
  },

  formTitle: {
    color: INK,
    fontSize: 20,
    fontWeight: '600',
  },

  closeButton: {
    padding: 5,
  },

  fieldLabel: {
    color: INK,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 9,
    marginTop: 18,
  },

  input: {
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: PAPER,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 13,
    color: INK,
    minHeight: 46,
  },

  memoInput: {
    minHeight: 130,
    lineHeight: 22,
  },

  selectedFlower: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
  },

  selectedFlowerText: {
    color: INK,
    fontSize: 13,
    fontWeight: '600',
  },

  flowerPicker: {
    maxHeight: 160,
    borderWidth: 1,
    borderColor: LINE,
    marginTop: 10,
  },

  flowerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: LINE,
  },

  flowerOptionSelected: {
    backgroundColor: '#ECEAE3',
  },

  flowerOptionText: {
    color: INK,
    fontSize: 12,
  },

  noFlowerText: {
    color: MUTED,
    fontSize: 12,
    padding: 18,
    textAlign: 'center',
  },

  saveButton: {
    backgroundColor: INK,
    marginTop: 25,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  disabledButton: {
    opacity: 0.5,
  },

  saveButtonText: {
    color: PAPER,
    fontSize: 13,
    fontWeight: '600',
  },

  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  listTitle: {
    color: INK,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.3,
  },

  listCount: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 1,
  },

  journalList: {
    gap: 15,
  },

  journalCard: {
    borderWidth: 1,
    borderColor: LINE,
    padding: 17,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },

  journalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 13,
    borderBottomWidth: 1,
    borderBottomColor: LINE,
  },

  journalNumber: {
    color: MUTED,
    fontSize: 9,
    letterSpacing: 1.3,
  },

  journalDate: {
    color: MUTED,
    fontSize: 11,
  },

  journalBody: {
    flexDirection: 'row',
    gap: 15,
    paddingTop: 18,
    paddingBottom: 18,
  },

  journalImageBox: {
    width: 100,
    height: 115,
    alignItems: 'center',
    justifyContent: 'center',
  },

  journalImage: {
    width: '100%',
    height: '100%',
  },

  journalDetails: {
    flex: 1,
  },

  journalFlowerName: {
    color: INK,
    fontSize: 19,
    fontWeight: '600',
    marginBottom: 12,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 13,
  },

  locationText: {
    color: MUTED,
    fontSize: 11,
    flexShrink: 1,
  },

  journalMemo: {
    color: INK,
    fontSize: 12,
    lineHeight: 21,
  },

  journalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 20,
    borderTopWidth: 1,
    borderTopColor: LINE,
    paddingTop: 13,
  },

  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    padding: 4,
  },

  actionText: {
    color: INK,
    fontSize: 12,
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 75,
    gap: 12,
  },

  emptyTitle: {
    color: INK,
    fontSize: 14,
    marginTop: 8,
  },

  emptyDescription: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
  },

  bottomDivider: {
    height: 1,
    backgroundColor: LINE,
    marginTop: 45,
  },

  footer: {
    marginTop: 22,
    color: INK,
    fontSize: 10,
    letterSpacing: 2,
    textAlign: 'center',
  },

  footerDescription: {
    marginTop: 12,
    color: MUTED,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 19,
  },
});
