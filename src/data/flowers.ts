
export type Flower = {
  id: number;
  name: string;
  scientificName: string;
  meaning: string;
  bloomingSeason: string;
  description: string;
  discovered: boolean;
};

export const flowers: Flower[] = [
  {
    id: 1,
    name: '장미',
    scientificName: 'Rosa',
    meaning: '사랑, 아름다움',
    bloomingSeason: '봄 ~ 가을 (품종에 따라 다름)',
    description:
      '장미는 다양한 색과 향기를 가진 꽃으로, 정원과 꽃다발에서 널리 사랑받는 식물입니다.',
    discovered: true,
  },
  {
    id: 2,
    name: '튤립',
    scientificName: 'Tulipa',
    meaning: '사랑의 고백',
    bloomingSeason: '3월 ~ 5월',
    description:
      '튤립은 봄에 피는 대표적인 구근식물로, 다양한 색상의 꽃을 감상할 수 있습니다.',
    discovered: true,
  },
  {
    id: 3,
    name: '코스모스',
    scientificName: 'Cosmos bipinnatus',
    meaning: '순정, 조화',
    bloomingSeason: '6월 ~ 10월',
    description:
      '코스모스는 가늘고 긴 줄기와 섬세한 꽃잎이 특징이며, 가을 풍경을 대표하는 꽃입니다.',
    discovered: true,
  },
  {
    id: 4,
    name: '해바라기',
    scientificName: 'Helianthus annuus',
    meaning: '동경, 숭배',
    bloomingSeason: '7월 ~ 9월',
    description:
      '해바라기는 커다란 노란 꽃이 특징인 한해살이식물로, 햇빛이 잘 드는 곳에서 자랍니다.',
    discovered: true,
  },
  {
    id: 5,
    name: '민들레',
    scientificName: 'Taraxacum',
    meaning: '감사, 행복',
    bloomingSeason: '봄 ~ 가을',
    description:
      '민들레는 노란 꽃과 솜털 모양의 씨앗이 특징이며, 길가와 들판에서 쉽게 볼 수 있습니다.',
    discovered: true,
  },
  {
    id: 6,
    name: '데이지',
    scientificName: 'Bellis perennis',
    meaning: '순수, 희망',
    bloomingSeason: '봄 ~ 초여름',
    description:
      '데이지는 작은 꽃잎이 둥글게 펼쳐진 모습이 특징인 꽃입니다.',
    discovered: true,
  },
  ...[
    '벚꽃', '수국', '라벤더', '동백꽃', '백합',
    '안개꽃', '무궁화', '작약', '금잔화',
    '팬지', '제비꽃', '아네모네', '아이리스',
    '프리지아', '히아신스', '수선화',
    '카네이션', '매화', '복수초', '접시꽃',
    '클로버', '양귀비', '초롱꽃', '물망초',
  ].map((name, index) => ({
    id: index + 7,
    name,
    scientificName: '',
    meaning: '',
    bloomingSeason: '',
    description: '',
    discovered: false,
  })),
];

export function getFlowerById(id: number) {
  return flowers.find((flower) => flower.id === id);
}
