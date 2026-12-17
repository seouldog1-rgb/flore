
import React from 'react';

import {
  Image,
  type ImageProps,
} from 'react-native';

import {
  Grayscale,
} from 'react-native-color-matrix-image-filters';

export default function GrayscaleImage(
  props: ImageProps
) {
  return (
    <Grayscale>
      <Image {...props} />
    </Grayscale>
  );
}
