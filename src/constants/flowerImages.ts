
import type { ImageSourcePropType } from 'react-native';

// FLORÉ 꽃 도감 이미지 매핑
// 기본 꽃 이름을 기준으로 이미지를 연결합니다.

export const flowerImages: Record<
  string,
  ImageSourcePropType
> = {
  // 기존 이미지
  장미: require('../../assets/images/flowers/01_rose.png'),
  튤립: require('../../assets/images/flowers/02_tulip.png'),
  코스모스: require('../../assets/images/flowers/03_cosmos.png'),
  해바라기: require('../../assets/images/flowers/04_sunflower.png'),
  백합: require('../../assets/images/flowers/05_lily.png'),
  수국: require('../../assets/images/flowers/06_hydrangea.png'),
  데이지: require('../../assets/images/flowers/07_daisy.png'),
  민들레: require('../../assets/images/flowers/08_dandelion.png'),
  벚꽃: require('../../assets/images/flowers/09_cherry_blossom.png'),
  매화: require('../../assets/images/flowers/10_plum_blossom.png'),
  개나리: require('../../assets/images/flowers/11_forsythia.png'),
  철쭉: require('../../assets/images/flowers/12_azalea.png'),
  동백꽃: require('../../assets/images/flowers/13_camellia.png'),
  목련: require('../../assets/images/flowers/14_magnolia.png'),
  작약: require('../../assets/images/flowers/15_peony.png'),
  국화: require('../../assets/images/flowers/16_chrysanthemum.png'),
  금잔화: require('../../assets/images/flowers/17_marigold.png'),
  은방울꽃: require('../../assets/images/flowers/18_lily_of_the_valley.png'),
  라일락: require('../../assets/images/flowers/19_lilac.png'),
  라벤더: require('../../assets/images/flowers/20_lavender.png'),
  박하꽃: require('../../assets/images/flowers/21_mint_flower.png'),
  나팔꽃: require('../../assets/images/flowers/22_morning_glory.png'),
  무궁화: require('../../assets/images/flowers/23_hibiscus.png'),
  수선화: require('../../assets/images/flowers/24_daffodil.png'),
  아이리스: require('../../assets/images/flowers/25_iris.png'),
  카네이션: require('../../assets/images/flowers/26_carnation.png'),
  미나리아재비: require('../../assets/images/flowers/27_buttercup.png'),
  클로버: require('../../assets/images/flowers/28_clover.png'),
  물망초: require('../../assets/images/flowers/29_forget_me_not.png'),
  안개꽃: require('../../assets/images/flowers/30_babys_breath.png'),

  // 새로 추가한 꽃 삽화 9종
  팬지: require('../../assets/images/flowers/pansy.png'),
  제비꽃: require('../../assets/images/flowers/violet.png'),
  아네모네: require('../../assets/images/flowers/anemone.png'),
  프리지아: require('../../assets/images/flowers/freesia.png'),
  히아신스: require('../../assets/images/flowers/hyacinth.png'),
  복수초: require('../../assets/images/flowers/adonis.png'),
  접시꽃: require('../../assets/images/flowers/hollyhock.png'),
  양귀비: require('../../assets/images/flowers/poppy.png'),
  초롱꽃: require('../../assets/images/flowers/bellflower.png'),
};

// 꽃 이름으로 이미지 조회
export function getFlowerImage(
  flowerName: string
): ImageSourcePropType | undefined {
  return flowerImages[flowerName.trim()];
}
