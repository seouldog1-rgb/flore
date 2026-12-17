# 🌷 FLORÉ (플로레)

> 일상에서 발견한 꽃을 기록하고, 나만의 정원을 만들어가는 공간.

## 📖 프로젝트 소개

**FLORÉ**는 AI 기반 꽃 인식 기술을 활용하여 일상에서 발견한 꽃을 수집하고 기록하는 꽃 도감 애플리케이션입니다.

사용자는 직접 촬영한 꽃 사진을 통해 꽃의 종류와 정보를 확인하고, 자신만의 꽃 도감을 완성할 수 있습니다. 발견한 꽃을 가상의 정원에 배치하고 다양한 장식품을 활용하여 개성 있는 정원을 꾸밀 수 있습니다.

## ✨ 주요 기능

### 1. AI 꽃 인식

- 카메라 촬영 및 갤러리 이미지 선택
- Gemini AI 기반 꽃 종류 분석
- 꽃 인식 결과 및 신뢰도 표시
- 인식 결과와 꽃 도감 데이터 자동 매칭

### 2. 나만의 꽃 도감

- 30종의 꽃 도감
- 발견 및 미발견 꽃 분류
- 미발견 꽃 실루엣 표시
- 꽃 이름, 특징, 꽃말 등 상세 정보 제공
- 새로운 꽃 발견 시 자동 해금
- 전체 도감 수집 진행률 표시

### 3. 꽃 사진 앨범

- 직접 촬영한 꽃 사진 저장
- 꽃 종류별 사진 관리
- 꽃 상세 페이지와 사진 연동
- 앱 재실행 및 웹 새로고침 이후 데이터 유지

### 4. 나만의 정원

- 발견한 꽃을 정원에 자유롭게 배치
- 다양한 정원 배경 선택
- 화분, 돌, 나무, 벤치, 울타리, 연못, 식탁 등 장식품 제공
- 드래그를 통한 위치 조절
- 꽃 및 장식품 크기 조절
- 이미지 회전
- 앞으로 가져오기 및 뒤로 보내기
- 배치된 꽃과 장식품 목록 가로 스크롤
- 정원 배치 상태 자동 저장

### 5. 크로스 플랫폼 지원

- Android
- iOS
- Web

## 🛠️ 기술 스택

| 구분 | 사용 기술 |
|---|---|
| Frontend | React Native, Expo |
| Language | TypeScript |
| Navigation | Expo Router |
| Backend | Supabase |
| Serverless | Supabase Edge Functions |
| AI | Google Gemini API |
| Authentication | Supabase Anonymous Auth |
| Mobile Storage | AsyncStorage, Expo FileSystem |
| Web Storage | IndexedDB |
| IDE | Visual Studio Code |
| Version Control | Git, GitHub |
| Build & Deployment | Expo EAS Build |

## 🏗️ 시스템 아키텍처

```mermaid
flowchart TD
    A[User] --> B[FLORÉ Application]
    B --> C[Camera / Gallery]
    B --> D[Flower Collection]
    B --> E[Photo Album]
    B --> F[My Garden]

    C --> G[Supabase Edge Functions]
    G --> H[Gemini AI]
    H --> G
    G --> B

    D --> I[Local Storage]
    E --> I
    F --> I

    I --> J[AsyncStorage]
    I --> K[Expo FileSystem]
    I --> L[IndexedDB]
```

## 📱 주요 화면

| 화면 | 설명 |
|---|---|
| Home | 꽃 수집 현황 및 최근 발견한 꽃 |
| Collection | 발견 및 미발견 꽃 도감 |
| Flower Detail | 꽃의 특징, 꽃말 및 저장된 사진 |
| Camera | 사진 촬영 및 AI 꽃 인식 |
| Album | 수집한 꽃 사진 관리 |
| My Garden | 꽃과 장식품을 활용한 정원 꾸미기 |

## 🚀 시작하기

### 필수 설치 환경

- Node.js
- npm
- Git
- Expo Go (모바일 테스트 시)

### 패키지 설치

프로젝트를 다운로드한 후 프로젝트 루트에서 실행합니다.

```bash
npm install
```

### 환경 변수 설정

프로젝트 루트에 `.env` 파일을 생성합니다.

```env
EXPO_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Gemini API 키는 클라이언트 코드에 직접 저장하지 않고 Supabase Edge Functions의 Secret으로 관리합니다.

### 프로젝트 실행

```bash
npx expo start
```

### 웹 환경 실행

```bash
npx expo start --web
```

### Android 실행

```bash
npx expo start --android
```

### iOS 실행

```bash
npx expo start --ios
```

iOS 시뮬레이터 실행에는 macOS와 Xcode가 필요합니다. 실제 iPhone에서는 Expo Go를 이용하여 테스트할 수 있습니다.

## 🎨 디자인 콘셉트

FLORÉ는 자연의 아름다움과 아날로그 감성을 결합한 디자인을 지향합니다.

- Botanical Illustration
- Watercolor Style
- Vintage Garden
- Minimal UI
- Natural Color Palette

단순한 꽃 검색 애플리케이션이 아닌, 꽃을 수집하고 기록하며 자신만의 공간을 만들어가는 경험을 제공합니다.

## 📋 개발 현황

- [x] 프로젝트 초기 환경 구성
- [x] 홈 화면 구현
- [x] 꽃 도감 구현
- [x] 꽃 상세 정보 구현
- [x] 사진 촬영 및 저장
- [x] 꽃 도감 자동 해금
- [x] Supabase 연동
- [x] Gemini AI 꽃 인식
- [x] IndexedDB 웹 저장 시스템
- [x] 나만의 정원 구현
- [x] 정원 장식품 배치
- [x] 정원 크기 및 회전 조절
- [x] 이미지 겹침 순서 조절
- [x] 꽃 및 장식품 목록 가로 스크롤
- [ ] 정원 프리셋 저장
- [ ] 계절별 정원 테마
- [ ] 꽃 수집 업적 시스템
- [ ] 꽃 관찰 일기
- [ ] 사용자 계정 및 클라우드 동기화
- [ ] Android 정식 배포
- [ ] iOS 정식 배포

## 🌱 향후 개발 방향

- 꽃 종류 및 도감 데이터 확장
- 정원 장식품 및 배경 테마 추가
- 꽃 수집에 따른 보상 시스템
- 여러 정원 디자인 저장 및 불러오기
- 사용자 계정 기반 데이터 동기화
- 정원 공유 기능
- 모바일 애플리케이션 정식 출시

## 🔒 Security

- API 비밀 키는 GitHub 저장소에 업로드하지 않습니다.
- 환경 변수는 `.env` 파일을 통해 관리합니다.
- AI API 호출은 Supabase Edge Functions를 통해 처리합니다.

## 👨‍💻 Developer

**이승근**

- Personal Application Project
- Planning · UI/UX Design · Frontend · Backend · AI Integration

---

**FLORÉ — Collect Flowers, Grow Your Garden.**
