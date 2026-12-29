declare module 'react-native-body-highlighter/dist/assets/bodyFront' {
  import type { BodyPart } from 'react-native-body-highlighter';
  export const bodyFront: BodyPart[];
}

declare module 'react-native-body-highlighter/dist/assets/bodyBack' {
  import type { BodyPart } from 'react-native-body-highlighter';
  export const bodyBack: BodyPart[];
}

declare module 'react-native-body-highlighter/dist/components/SvgMaleWrapper' {
  import type React from 'react';
  export interface SvgMaleWrapperProps {
    children?: React.ReactNode;
    scale: number;
    side: 'front' | 'back';
    border: string;
  }
  export const SvgMaleWrapper: React.FC<SvgMaleWrapperProps>;
}
