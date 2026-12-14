import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  className?: string;
  contentClassName?: string;
}

export function Screen({
  children,
  scrollable = true,
  keyboardAvoiding = false,
  className = '',
  contentClassName = '',
}: ScreenProps) {
  const content = scrollable ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName={`px-5 pb-28 pt-3 ${className} ${contentClassName}`}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View className={`flex-1 px-5 pb-6 pt-3 ${className} ${contentClassName}`}>
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-obsidian">
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
