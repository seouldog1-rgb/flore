
import React from 'react';
import {
  Image,
  type ImageProps,
  type ImageStyle,
  type StyleProp,
} from 'react-native';

type Props = ImageProps & {
  style?: StyleProp<ImageStyle>;
};

export default function GrayscaleImage({
  style,
  ...props
}: Props) {
  return (
    <Image
      {...props}
      style={[
        style,
        {
          filter: 'grayscale(100%)',
        } as ImageStyle,
      ]}
    />
  );
}
