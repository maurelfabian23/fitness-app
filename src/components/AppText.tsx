import React from 'react';
import {
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';

export type FontWeightName = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';

const FONT_FAMILY_MAP: Record<FontWeightName, string> = {
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semibold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
  extrabold: 'PlusJakartaSans-ExtraBold',
};

export interface AppTextProps extends TextProps {
  weight?: FontWeightName;
  tabular?: boolean;
}

/**
 * Text wrapper locked to static Plus Jakarta Sans fonts.
 * Never sets `fontWeight` so Android does not fall back to the device font.
 */
export function AppText({
  weight = 'regular',
  tabular = false,
  style,
  ...props
}: AppTextProps) {
  const fontStyle: TextStyle = {
    fontFamily: FONT_FAMILY_MAP[weight],
    ...(tabular ? { fontVariant: ['tabular-nums'] } : {}),
  };

  return <Text {...props} style={[fontStyle, style]} />;
}

export interface AppTextInputProps extends TextInputProps {
  weight?: FontWeightName;
  tabular?: boolean;
}

/**
 * TextInput wrapper locked to static Plus Jakarta Sans fonts.
 */
export const AppTextInput = React.forwardRef<
  React.ComponentRef<typeof TextInput>,
  AppTextInputProps
>(({ weight = 'regular', tabular = false, style, ...props }, ref) => {
    const fontStyle: TextStyle = {
      fontFamily: FONT_FAMILY_MAP[weight],
      ...(tabular ? { fontVariant: ['tabular-nums'] } : {}),
    };

    return <TextInput ref={ref} {...props} style={[fontStyle, style]} />;
  }
);

AppTextInput.displayName = 'AppTextInput';
