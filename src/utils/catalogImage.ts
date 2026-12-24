import type { ImageSourcePropType } from 'react-native';

export function getCatalogImageSource(
  image: string | undefined,
): ImageSourcePropType | undefined {
  if (!image) return undefined;
  return { uri: image };
}
