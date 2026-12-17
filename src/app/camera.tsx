
import React, { useCallback, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';

import { COLORS, SPACING, RADIUS } from '../constants/theme';
import { flowers, type Flower } from '../data/flowers';
import { saveFlowerPhoto } from '../services/photoStorage';

import {
  recognizeFlower,
  type FlowerRecognitionResult,
} from '../services/flowerRecognition';

import { matchFlowerName } from '../services/flowerMatcher';

import {
  addCustomFlower,
  getAllFlowers,
  getFlowerByNameWithCustom,
} from '../services/customFlowerStorage';

type SelectedImage = {
  uri: string;
  base64: string | null;
  mimeType: string;
};

export default function CameraScreen() {
  const router = useRouter();

  const [selectedImage, setSelectedImage] =
    useState<SelectedImage | null>(null);

  const [allFlowers, setAllFlowers] =
    useState<Flower[]>(flowers);

  const [selectedFlowerId, setSelectedFlowerId] =
    useState<number | null>(null);

  const [showFlowerList, setShowFlowerList] =
    useState(false);

  const [searchText, setSearchText] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [aiResult, setAiResult] =
    useState<FlowerRecognitionResult | null>(null);

  const [aiError, setAiError] =
    useState<string | null>(null);

  const [matchMessage, setMatchMessage] = useState('');

  // 새로운 꽃 등록 상태
  const [showCustomForm, setShowCustomForm] =
    useState(false);

  const [customName, setCustomName] = useState('');
  const [customScientificName, setCustomScientificName] =
    useState('');
  const [customMeaning, setCustomMeaning] = useState('');
  const [customBloomingSeason, setCustomBloomingSeason] =
    useState('');
  const [customDescription, setCustomDescription] =
    useState('');

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  // 기본 도감 + 직접 등록한 꽃 불러오기
  const refreshFlowers = useCallback(async () => {
    try {
      const list = await getAllFlowers();
      setAllFlowers(list);
      return list;
    } catch (error) {
      console.error('꽃 목록 불러오기 실패:', error);
      throw error;
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshFlowers().catch((error) => {
        console.error('꽃 목록 갱신 실패:', error);
      });
    }, [refreshFlowers])
  );

  // 새로운 꽃 입력란 초기화
  const resetCustomForm = () => {
    setShowCustomForm(false);
    setCustomName('');
    setCustomScientificName('');
    setCustomMeaning('');
    setCustomBloomingSeason('');
    setCustomDescription('');
  };

  // 사진 변경 시 이전 결과 초기화
  const applySelectedImage = (
    asset: ImagePicker.ImagePickerAsset
  ) => {
    setSelectedImage({
      uri: asset.uri,
      base64: asset.base64 ?? null,
      mimeType: asset.mimeType ?? 'image/jpeg',
    });

    setSelectedFlowerId(null);
    setAiResult(null);
    setAiError(null);
    setMatchMessage('');
    setShowFlowerList(false);
    setSearchText('');

    resetCustomForm();
  };

  // 사진 촬영
  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        notify(
          '권한 필요',
          '카메라 접근 권한을 허용해 주세요.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: true,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets.length > 0) {
        applySelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error('사진 촬영 오류:', error);
      notify(
        '촬영 실패',
        '사진 촬영 중 오류가 발생했어요.'
      );
    }
  };

  // 갤러리 선택
  const selectFromGallery = async () => {
    try {
      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          base64: true,
          allowsEditing: false,
        });

      if (!result.canceled && result.assets.length > 0) {
        applySelectedImage(result.assets[0]);
      }
    } catch (error) {
      console.error('갤러리 선택 오류:', error);
      notify(
        '선택 실패',
        '사진을 선택하지 못했어요.'
      );
    }
  };

  // 웹 이미지 Base64 변환
  const readWebImageBase64 = async (
    uri: string
  ): Promise<string> => {
    const response = await fetch(uri);

    if (!response.ok) {
      throw new Error('사진 파일을 읽지 못했어요.');
    }

    const blob = await response.blob();

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => {
        const result = reader.result;

        if (typeof result !== 'string') {
          reject(
            new Error('사진 변환에 실패했어요.')
          );
          return;
        }

        const commaIndex = result.indexOf(',');

        if (commaIndex < 0) {
          reject(
            new Error('사진 인코딩이 올바르지 않아요.')
          );
          return;
        }

        resolve(result.slice(commaIndex + 1));
      };

      reader.onerror = () => {
        reject(
          new Error('사진 파일을 읽지 못했어요.')
        );
      };

      reader.readAsDataURL(blob);
    });
  };

  // AI 분석
  const analyzeFlower = async () => {
    if (!selectedImage) {
      notify(
        '사진 필요',
        '먼저 꽃 사진을 추가해 주세요.'
      );
      return;
    }

    try {
      setAnalyzing(true);
      setAiError(null);
      setAiResult(null);
      setMatchMessage('');
      setSelectedFlowerId(null);
      resetCustomForm();

      let imageBase64 = selectedImage.base64;

      if (!imageBase64 && Platform.OS === 'web') {
        imageBase64 = await readWebImageBase64(
          selectedImage.uri
        );
      }

      if (!imageBase64) {
        throw new Error(
          '사진 데이터를 변환하지 못했어요. 다른 사진으로 다시 시도해 주세요.'
        );
      }

      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
      ];

      if (!allowedTypes.includes(selectedImage.mimeType)) {
        throw new Error(
          'AI 분석은 JPG, PNG, WebP 사진을 지원해요.'
        );
      }

      // 사용자 등록 꽃도 AI 매칭 후보에 포함
      const flowerList = await refreshFlowers();

      const flowerNames = flowerList.map(
        (flower) => flower.name
      );

      const result = await recognizeFlower(
        imageBase64,
        selectedImage.mimeType,
        flowerNames
      );

      setAiResult(result);

      if (!result.isFlower) {
        setAiError(
          '사진에서 꽃을 확인하지 못했어요. 직접 꽃 종류를 선택할 수 있어요.'
        );
        return;
      }

      // 기존 30종 이름 및 별칭 매칭
      let matched = matchFlowerName(result.name);

      if (!matched.flower && result.matchedFlowerName) {
        matched = matchFlowerName(
          result.matchedFlowerName
        );
      }

      if (matched.flower) {
        setSelectedFlowerId(matched.flower.id);

        setMatchMessage(
          matched.matchType === 'alias'
            ? `AI가 "${result.name}"(으)로 인식했어요. 도감의 "${matched.flower.name}"(으)로 연결했어요.`
            : `도감의 "${matched.flower.name}"(을)를 찾았어요. 저장 전에 확인해 주세요.`
        );

        return;
      }

      // 사용자 등록 꽃에서 같은 이름 검색
      const customMatched =
        await getFlowerByNameWithCustom(result.name);

      let existingFlower = customMatched;

      if (
        !existingFlower &&
        result.matchedFlowerName
      ) {
        existingFlower =
          await getFlowerByNameWithCustom(
            result.matchedFlowerName
          );
      }

      if (existingFlower) {
        setSelectedFlowerId(existingFlower.id);

        setMatchMessage(
          `이미 등록된 "${existingFlower.name}" 꽃을 찾았어요. 기존 꽃에 사진을 추가할 수 있어요.`
        );

        return;
      }

      // 도감에 없는 새로운 꽃
      setCustomName(result.name);
      setShowCustomForm(true);

      setMatchMessage(
        '기존 도감에 없는 꽃이에요. AI가 추천한 이름을 확인하고 새 꽃으로 등록할 수 있어요.'
      );
    } catch (error) {
      console.error('AI 꽃 인식 오류:', error);

      setAiError(
        error instanceof Error
          ? error.message
          : 'AI 분석 중 오류가 발생했어요.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  // 꽃 직접 선택
  const selectFlower = (flowerId: number) => {
    setSelectedFlowerId(flowerId);
    setShowFlowerList(false);
    setSearchText('');
    setShowCustomForm(false);

    const flower = allFlowers.find(
      (item) => item.id === flowerId
    );

    if (flower) {
      setMatchMessage(
        `선택한 꽃: ${flower.name} · 사용자가 직접 확인한 이름이에요.`
      );
    }
  };

  // 새 꽃 등록 입력란 열기
  const openCustomForm = () => {
    setSelectedFlowerId(null);
    setShowFlowerList(false);

    if (!customName && aiResult?.isFlower) {
      setCustomName(aiResult.name);
    }

    setShowCustomForm(true);
  };

  // 기존 꽃에 사진 저장
  const savePhoto = async () => {
    if (!selectedImage) {
      notify(
        '사진 필요',
        '먼저 꽃 사진을 추가해 주세요.'
      );
      return;
    }

    if (selectedFlowerId === null) {
      notify(
        '꽃 선택',
        '사진에 해당하는 꽃을 선택해 주세요.'
      );
      return;
    }

    try {
      setSaving(true);

      await saveFlowerPhoto(
        selectedImage.uri,
        selectedFlowerId
      );

      notify(
        '저장 완료',
        '꽃 사진이 앨범에 저장됐어요.'
      );

      router.replace('/album');
    } catch (error) {
      console.error('사진 저장 오류:', error);

      notify(
        '저장 실패',
        error instanceof Error
          ? error.message
          : '사진 저장 중 오류가 발생했어요.'
      );
    } finally {
      setSaving(false);
    }
  };

  // 새 꽃 등록 + 사진 저장
  const registerCustomFlower = async () => {
    if (!selectedImage) {
      notify(
        '사진 필요',
        '먼저 꽃 사진을 추가해 주세요.'
      );
      return;
    }

    const name = customName.trim();

    if (!name) {
      notify(
        '꽃 이름 필요',
        '새로 등록할 꽃 이름을 입력해 주세요.'
      );
      return;
    }

    try {
      setSaving(true);

      // 중복 등록 방지
      const existingFlower =
        await getFlowerByNameWithCustom(name);

      if (existingFlower) {
        notify(
          '이미 등록된 꽃',
          `"${existingFlower.name}"은(는) 이미 도감에 있어요. 기존 꽃을 선택해 주세요.`
        );

        setSelectedFlowerId(existingFlower.id);
        setShowCustomForm(false);
        await refreshFlowers();

        return;
      }

      // 사용자 꽃 데이터 저장
      const newFlower = await addCustomFlower({
        name,
        scientificName: customScientificName,
        meaning: customMeaning,
        bloomingSeason: customBloomingSeason,
        description: customDescription,
      });

      // 새 꽃을 선택 상태로 유지
      setSelectedFlowerId(newFlower.id);

      // 목록 즉시 갱신
      await refreshFlowers();

      // 사진 저장
      try {
        await saveFlowerPhoto(
          selectedImage.uri,
          newFlower.id
        );
      } catch (photoError) {
        console.error(
          '새 꽃 사진 저장 실패:',
          photoError
        );

        setShowCustomForm(false);

        notify(
          '꽃 등록 완료',
          `"${newFlower.name}"은(는) 도감에 등록됐지만 사진 저장에 실패했어요. 선택된 꽃에 사진을 다시 저장해 주세요.`
        );

        return;
      }

      setShowCustomForm(false);

      notify(
        '새 꽃 등록 완료',
        `"${newFlower.name}"이(가) 도감에 추가되고 사진도 저장됐어요!`
      );

      router.replace('/album');
    } catch (error) {
      console.error('새 꽃 등록 오류:', error);

      notify(
        '등록 실패',
        error instanceof Error
          ? error.message
          : '새 꽃 등록 중 오류가 발생했어요.'
      );
    } finally {
      setSaving(false);
    }
  };

  const selectedFlower = allFlowers.find(
    (flower) => flower.id === selectedFlowerId
  );

  const filteredFlowers = allFlowers.filter(
    (flower) => {
      const keyword = searchText
        .trim()
        .toLowerCase();

      return (
        flower.name.toLowerCase().includes(keyword) ||
        flower.scientificName
          .toLowerCase()
          .includes(keyword)
      );
    }
  );

  const confidenceText = (confidence: string) => {
    if (confidence === 'high') return '높음';
    if (confidence === 'medium') return '보통';
    return '낮음';
  };

  const goBack = () => {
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
        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={goBack}>
            <Ionicons
              name="arrow-back"
              size={24}
              color={COLORS.text}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            꽃 기록하기
          </Text>

          <Ionicons
            name="flower-outline"
            size={26}
            color={COLORS.text}
          />
        </View>

        <Text style={styles.title}>
          오늘 만난 꽃을 기록해요.
        </Text>

        <Text style={styles.subtitle}>
          사진 한 장이 나만의 도감을 채워줍니다.
        </Text>

        {/* 사진 미리보기 */}
        <View style={styles.preview}>
          {selectedImage ? (
            <Image
              source={{ uri: selectedImage.uri }}
              style={styles.previewImage}
              resizeMode="cover"
            />
          ) : (
            <>
              <Ionicons
                name="camera-outline"
                size={55}
                color={COLORS.muted}
              />

              <Text style={styles.previewText}>
                꽃 사진을 추가해 주세요
              </Text>
            </>
          )}
        </View>

        {/* 사진 촬영 / 갤러리 */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={takePhoto}
            disabled={analyzing || saving}
          >
            <Ionicons
              name="camera-outline"
              size={20}
              color={COLORS.white}
            />

            <Text style={styles.primaryButtonText}>
              사진 촬영
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={selectFromGallery}
            disabled={analyzing || saving}
          >
            <Ionicons
              name="images-outline"
              size={20}
              color={COLORS.text}
            />

            <Text style={styles.secondaryButtonText}>
              갤러리 선택
            </Text>
          </TouchableOpacity>
        </View>

        {/* AI 꽃 인식 */}
        <View style={styles.aiSection}>
          <View style={styles.aiHeading}>
            <Ionicons
              name="sparkles-outline"
              size={21}
              color={COLORS.text}
            />

            <Text style={styles.aiTitle}>
              AI 꽃 인식
            </Text>
          </View>

          <Text style={styles.aiDescription}>
            AI 분석을 누르면 선택한 사진이 외부 AI
            서비스로 전송되어 꽃 이름을 추천받아요.
          </Text>

          <TouchableOpacity
            style={[
              styles.aiButton,
              (!selectedImage || analyzing || saving) &&
                styles.disabledButton,
            ]}
            onPress={analyzeFlower}
            disabled={
              !selectedImage || analyzing || saving
            }
          >
            {analyzing ? (
              <ActivityIndicator
                color={COLORS.white}
              />
            ) : (
              <Ionicons
                name="sparkles"
                size={20}
                color={COLORS.white}
              />
            )}

            <Text style={styles.aiButtonText}>
              {analyzing
                ? '꽃을 분석하고 있어요...'
                : 'AI로 꽃 이름 찾기'}
            </Text>
          </TouchableOpacity>

          {/* AI 분석 결과 */}
          {aiResult && aiResult.isFlower && (
            <View style={styles.resultCard}>
              <Text style={styles.resultLabel}>
                AI RECOMMENDATION
              </Text>

              <Text style={styles.resultName}>
                {aiResult.name}
              </Text>

              <Text style={styles.confidence}>
                AI 자체 판단 신뢰도:{' '}
                {confidenceText(aiResult.confidence)}
              </Text>

              {aiResult.reason ? (
                <Text style={styles.resultReason}>
                  {aiResult.reason}
                </Text>
              ) : null}

              {matchMessage ? (
                <View style={styles.matchBox}>
                  <Ionicons
                    name={
                      selectedFlowerId !== null
                        ? 'checkmark-circle-outline'
                        : 'information-circle-outline'
                    }
                    size={19}
                    color={COLORS.success}
                  />

                  <Text style={styles.matchText}>
                    {matchMessage}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.resultGuide}>
                AI 결과는 틀릴 수 있어요.
                아래에서 꽃 종류를 확인하거나 변경해 주세요.
              </Text>
            </View>
          )}

          {aiError && (
            <View style={styles.errorCard}>
              <Ionicons
                name="information-circle-outline"
                size={19}
                color={COLORS.error}
              />

              <Text style={styles.errorText}>
                {aiError}
              </Text>
            </View>
          )}
        </View>

        {/* 꽃 종류 선택 */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            어떤 꽃인가요?
          </Text>

          <Text style={styles.flowerCount}>
            전체 {allFlowers.length}종
          </Text>
        </View>

        <TouchableOpacity
          style={styles.selector}
          onPress={() =>
            setShowFlowerList(!showFlowerList)
          }
          disabled={analyzing || saving}
        >
          <Text style={styles.selectorText}>
            {selectedFlower
              ? selectedFlower.name
              : '꽃 종류 선택'}
          </Text>

          <Ionicons
            name={
              showFlowerList
                ? 'chevron-up'
                : 'chevron-down'
            }
            size={20}
            color={COLORS.muted}
          />
        </TouchableOpacity>

        {selectedFlower && (
          <Text style={styles.selectedGuide}>
            선택된 꽃: {selectedFlower.name}
            {'\n'}
            사진을 저장하면 해당 꽃의 도감 기록에
            반영돼요.
          </Text>
        )}

        {showFlowerList && (
          <View style={styles.flowerList}>
            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={18}
                color={COLORS.muted}
              />

              <TextInput
                style={styles.searchInput}
                placeholder="꽃 이름 검색"
                placeholderTextColor={COLORS.muted}
                value={searchText}
                onChangeText={setSearchText}
              />
            </View>

            <ScrollView
              style={styles.flowerScroll}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {filteredFlowers.length > 0 ? (
                filteredFlowers.map((flower) => (
                  <TouchableOpacity
                    key={flower.id}
                    style={styles.flowerOption}
                    onPress={() =>
                      selectFlower(flower.id)
                    }
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionText}>
                        {flower.name}
                        {flower.id >= 1000
                          ? ' · 직접 등록'
                          : ''}
                      </Text>

                      {flower.scientificName ? (
                        <Text style={styles.scientificText}>
                          {flower.scientificName}
                        </Text>
                      ) : null}
                    </View>

                    {selectedFlowerId === flower.id && (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={COLORS.success}
                      />
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.noResults}>
                  검색 결과가 없어요.
                </Text>
              )}
            </ScrollView>
          </View>
        )}

        {/* 새 꽃 등록하기 버튼 */}
        {!showCustomForm && (
          <TouchableOpacity
            style={styles.newFlowerButton}
            onPress={openCustomForm}
            disabled={analyzing || saving}
          >
            <Ionicons
              name="add-circle-outline"
              size={21}
              color={COLORS.text}
            />

            <Text style={styles.newFlowerButtonText}>
              도감에 없는 새로운 꽃 등록하기
            </Text>
          </TouchableOpacity>
        )}

        {/* 새 꽃 등록 입력 폼 */}
        {showCustomForm && (
          <View style={styles.customCard}>
            <View style={styles.customHeader}>
              <Ionicons
                name="leaf-outline"
                size={23}
                color={COLORS.text}
              />

              <Text style={styles.customTitle}>
                새로운 꽃 등록
              </Text>
            </View>

            <Text style={styles.customDescription}>
              도감에 없는 꽃을 직접 추가할 수 있어요.
              AI가 추천한 이름도 수정할 수 있어요.
            </Text>

            <Text style={styles.inputLabel}>
              꽃 이름 *
            </Text>

            <TextInput
              style={styles.customInput}
              placeholder="예: 철쭉"
              placeholderTextColor={COLORS.muted}
              value={customName}
              onChangeText={setCustomName}
              maxLength={60}
              editable={!saving}
            />

            <Text style={styles.inputLabel}>
              학명 (선택)
            </Text>

            <TextInput
              style={styles.customInput}
              placeholder="예: Rhododendron schlippenbachii"
              placeholderTextColor={COLORS.muted}
              value={customScientificName}
              onChangeText={setCustomScientificName}
              editable={!saving}
            />

            <Text style={styles.inputLabel}>
              꽃말 (선택)
            </Text>

            <TextInput
              style={styles.customInput}
              placeholder="꽃말을 입력해 주세요"
              placeholderTextColor={COLORS.muted}
              value={customMeaning}
              onChangeText={setCustomMeaning}
              editable={!saving}
            />

            <Text style={styles.inputLabel}>
              개화 시기 (선택)
            </Text>

            <TextInput
              style={styles.customInput}
              placeholder="예: 4월~5월"
              placeholderTextColor={COLORS.muted}
              value={customBloomingSeason}
              onChangeText={setCustomBloomingSeason}
              editable={!saving}
            />

            <Text style={styles.inputLabel}>
              꽃 설명 (선택)
            </Text>

            <TextInput
              style={[
                styles.customInput,
                styles.descriptionInput,
              ]}
              placeholder="꽃의 특징을 입력해 주세요"
              placeholderTextColor={COLORS.muted}
              value={customDescription}
              onChangeText={setCustomDescription}
              multiline
              textAlignVertical="top"
              editable={!saving}
            />

            <TouchableOpacity
              style={[
                styles.registerButton,
                (saving || analyzing) &&
                  styles.disabledButton,
              ]}
              onPress={registerCustomFlower}
              disabled={saving || analyzing}
            >
              {saving ? (
                <ActivityIndicator
                  color={COLORS.white}
                />
              ) : (
                <Ionicons
                  name="checkmark-circle-outline"
                  size={21}
                  color={COLORS.white}
                />
              )}

              <Text style={styles.registerButtonText}>
                {saving
                  ? '등록 중...'
                  : '새 꽃 등록하고 사진 저장하기'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetCustomForm}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>
                취소하고 기존 꽃 선택하기
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 기존 꽃 사진 저장 */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            (saving || analyzing || showCustomForm) &&
              styles.disabledButton,
          ]}
          onPress={savePhoto}
          disabled={
            saving || analyzing || showCustomForm
          }
        >
          <Text style={styles.saveButtonText}>
            {saving
              ? '저장 중...'
              : '나의 앨범에 저장하기'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.footerText}>
          꽃 이름을 직접 선택하면 AI 분석 없이도
          저장할 수 있어요.
          {'\n'}
          도감에 없는 꽃은 새 꽃으로 등록할 수 있어요.
        </Text>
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
    paddingBottom: 60,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text,
  },

  title: {
    fontSize: 23,
    fontWeight: '600',
    color: COLORS.text,
  },

  subtitle: {
    marginTop: 10,
    fontSize: 14,
    color: COLORS.muted,
  },

  preview: {
    height: 280,
    marginTop: 30,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  previewImage: {
    width: '100%',
    height: '100%',
  },

  previewText: {
    marginTop: 15,
    color: COLORS.muted,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },

  primaryButton: {
    flex: 1,
    backgroundColor: COLORS.text,
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },

  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  secondaryButtonText: {
    color: COLORS.text,
    fontWeight: '600',
  },

  aiSection: {
    marginTop: 32,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },

  aiHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  aiTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },

  aiDescription: {
    marginTop: 12,
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.muted,
  },

  aiButton: {
    marginTop: 18,
    paddingVertical: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.text,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  aiButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  disabledButton: {
    opacity: 0.5,
  },

  resultCard: {
    marginTop: 18,
    padding: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
  },

  resultLabel: {
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.muted,
  },

  resultName: {
    marginTop: 12,
    fontSize: 25,
    fontWeight: '600',
    color: COLORS.text,
  },

  confidence: {
    marginTop: 8,
    fontSize: 12,
    color: COLORS.muted,
  },

  resultReason: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.text,
  },

  matchBox: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
  },

  matchText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.text,
  },

  resultGuide: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
  },

  errorCard: {
    marginTop: 15,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
  },

  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.error,
  },

  sectionHeader: {
    marginTop: 35,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
  },

  flowerCount: {
    fontSize: 12,
    color: COLORS.muted,
  },

  selector: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  selectorText: {
    color: COLORS.text,
  },

  selectedGuide: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 20,
    color: COLORS.success,
  },

  flowerList: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  searchInput: {
    flex: 1,
    height: 48,
    color: COLORS.text,
    fontSize: 14,
  },

  flowerScroll: {
    maxHeight: 250,
  },

  flowerOption: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  optionText: {
    fontSize: 14,
    color: COLORS.text,
  },

  scientificText: {
    fontSize: 11,
    fontStyle: 'italic',
    color: COLORS.muted,
    marginTop: 4,
  },

  noResults: {
    padding: 20,
    textAlign: 'center',
    color: COLORS.muted,
  },

  // 새 꽃 등록 버튼
  newFlowerButton: {
    marginTop: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
  },

  newFlowerButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },

  // 새 꽃 등록 카드
  customCard: {
    marginTop: 20,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
  },

  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  customTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: COLORS.text,
  },

  customDescription: {
    marginTop: 12,
    marginBottom: 12,
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.muted,
  },

  inputLabel: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },

  customInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    fontSize: 14,
  },

  descriptionInput: {
    minHeight: 100,
  },

  registerButton: {
    marginTop: 25,
    paddingVertical: 17,
    backgroundColor: COLORS.text,
    borderRadius: RADIUS.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  registerButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  cancelButton: {
    marginTop: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },

  cancelButtonText: {
    fontSize: 13,
    color: COLORS.muted,
  },

  saveButton: {
    marginTop: 36,
    backgroundColor: COLORS.text,
    paddingVertical: 18,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },

  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  footerText: {
    marginTop: 16,
    fontSize: 12,
    lineHeight: 20,
    color: COLORS.muted,
    textAlign: 'center',
  },
});
