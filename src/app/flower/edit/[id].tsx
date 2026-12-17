
import React, { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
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
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  getFlowerByIdWithCustom,
  updateCustomFlower,
} from '../../../services/customFlowerStorage';

const PAPER = '#F8F7F2';
const INK = '#272725';
const MUTED = '#777570';
const LINE = 'rgba(39,39,37,0.28)';

type FlowerForm = {
  name: string;
  scientificName: string;
  meaning: string;
  bloomingSeason: string;
  description: string;
};

const EMPTY_FORM: FlowerForm = {
  name: '',
  scientificName: '',
  meaning: '',
  bloomingSeason: '',
  description: '',
};

export default function EditFlowerScreen() {
  const router = useRouter();

  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const flowerId = Number(id);

  const [form, setForm] =
    useState<FlowerForm>(EMPTY_FORM);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const updateField = (
    key: keyof FlowerForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/collection');
    }
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadFlower = async () => {
        try {
          setLoading(true);
          setLoadError('');

          if (
            !Number.isInteger(flowerId) ||
            flowerId < 1000
          ) {
            throw new Error(
              '직접 등록한 꽃만 수정할 수 있어요.'
            );
          }

          const flower =
            await getFlowerByIdWithCustom(flowerId);

          if (!flower) {
            throw new Error(
              '수정할 꽃 정보를 찾을 수 없어요.'
            );
          }

          if (active) {
            setForm({
              name: flower.name,
              scientificName: flower.scientificName,
              meaning: flower.meaning,
              bloomingSeason: flower.bloomingSeason,
              description: flower.description,
            });
          }
        } catch (error) {
          if (active) {
            setLoadError(
              error instanceof Error
                ? error.message
                : '꽃 정보를 불러오지 못했어요.'
            );
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadFlower();

      return () => {
        active = false;
      };
    }, [flowerId])
  );

  const showMessage = (
    title: string,
    message: string
  ) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.alert(`${title}\n${message}`);
      }
    } else {
      Alert.alert(title, message);
    }
  };

  const handleSave = async () => {
    if (saving) return;

    if (!form.name.trim()) {
      showMessage(
        '입력 확인',
        '꽃 이름을 입력해 주세요.'
      );
      return;
    }

    try {
      setSaving(true);

      await updateCustomFlower(flowerId, {
        name: form.name,
        scientificName: form.scientificName,
        meaning: form.meaning,
        bloomingSeason: form.bloomingSeason,
        description: form.description,
      });

      showMessage(
        '저장 완료',
        '꽃 정보가 수정되었어요.'
      );

      goBack();
    } catch (error) {
      showMessage(
        '저장 실패',
        error instanceof Error
          ? error.message
          : '꽃 정보를 수정하지 못했어요.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator color={INK} />
          <Text style={styles.statusText}>
            꽃 정보를 불러오는 중...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loadError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Ionicons
            name="alert-circle-outline"
            size={36}
            color={INK}
          />

          <Text style={styles.statusText}>
            {loadError}
          </Text>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={goBack}
          >
            <Text style={styles.saveButtonText}>
              돌아가기
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={goBack}>
            <Ionicons
              name="arrow-back"
              size={23}
              color={INK}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            FLORÉ · EDIT SPECIMEN
          </Text>

          <Ionicons
            name="create-outline"
            size={21}
            color={INK}
          />
        </View>

        <Text style={styles.specimenNumber}>
          NO. {String(flowerId).padStart(3, '0')}
        </Text>

        <Text style={styles.title}>
          꽃 정보 수정
        </Text>

        <Text style={styles.subtitle}>
          직접 등록한 꽃의 정보를 수정할 수 있어요.
        </Text>

        <View style={styles.divider} />

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>
              꽃 이름 *
            </Text>

            <TextInput
              value={form.name}
              onChangeText={(value) =>
                updateField('name', value)
              }
              style={styles.input}
              placeholder="꽃 이름"
              placeholderTextColor={MUTED}
              maxLength={60}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              학명
            </Text>

            <TextInput
              value={form.scientificName}
              onChangeText={(value) =>
                updateField('scientificName', value)
              }
              style={styles.input}
              placeholder="예: Rosa"
              placeholderTextColor={MUTED}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              꽃말
            </Text>

            <TextInput
              value={form.meaning}
              onChangeText={(value) =>
                updateField('meaning', value)
              }
              style={styles.input}
              placeholder="꽃말 입력"
              placeholderTextColor={MUTED}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              개화 시기
            </Text>

            <TextInput
              value={form.bloomingSeason}
              onChangeText={(value) =>
                updateField('bloomingSeason', value)
              }
              style={styles.input}
              placeholder="예: 5월 ~ 7월"
              placeholderTextColor={MUTED}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              꽃 설명
            </Text>

            <TextInput
              value={form.description}
              onChangeText={(value) =>
                updateField('description', value)
              }
              style={[
                styles.input,
                styles.descriptionInput,
              ]}
              placeholder="꽃에 대한 설명을 입력해 주세요."
              placeholderTextColor={MUTED}
              multiline
              textAlignVertical="top"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color={PAPER} />
          ) : (
            <>
              <Ionicons
                name="checkmark-outline"
                size={20}
                color={PAPER}
              />

              <Text style={styles.saveButtonText}>
                변경 사항 저장
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          BOTANICAL MEMORIES · FLORÉ
        </Text>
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
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 55,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 65,
  },

  headerTitle: {
    color: INK,
    fontSize: 10,
    letterSpacing: 1.2,
  },

  specimenNumber: {
    color: MUTED,
    fontSize: 11,
    letterSpacing: 1.5,
    marginBottom: 18,
  },

  title: {
    color: INK,
    fontSize: 35,
    fontWeight: '700',
  },

  subtitle: {
    color: MUTED,
    fontSize: 13,
    marginTop: 12,
    lineHeight: 21,
  },

  divider: {
    height: 1,
    backgroundColor: LINE,
    marginTop: 30,
    marginBottom: 32,
  },

  form: {
    gap: 24,
  },

  field: {
    gap: 10,
  },

  label: {
    color: INK,
    fontSize: 13,
    fontWeight: '600',
  },

  input: {
    borderWidth: 1,
    borderColor: LINE,
    backgroundColor: 'rgba(255,255,255,0.55)',
    color: INK,
    fontSize: 14,
    paddingHorizontal: 15,
    paddingVertical: 14,
    minHeight: 50,
  },

  descriptionInput: {
    minHeight: 145,
    paddingTop: 15,
  },

  saveButton: {
    backgroundColor: INK,
    paddingVertical: 17,
    paddingHorizontal: 22,
    marginTop: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  saveButtonText: {
    color: PAPER,
    fontSize: 14,
    fontWeight: '600',
  },

  disabledButton: {
    opacity: 0.55,
  },

  footer: {
    color: MUTED,
    fontSize: 10,
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 55,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  statusText: {
    color: INK,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 18,
    lineHeight: 23,
  },
});
