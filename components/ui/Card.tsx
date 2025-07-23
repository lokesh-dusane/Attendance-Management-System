import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from 'react-native';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevation?: number;
}

export default function Card({ children, style, elevation = 1 }: CardProps) {
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];

  const getShadow = (): ViewStyle => {
    if (colorScheme === 'dark') {
      // Simplified shadow for dark mode
      return {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 * elevation },
        shadowOpacity: 0.3,
        shadowRadius: 3 * elevation,
        elevation: elevation,
      };
    }

    return {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 * elevation },
      shadowOpacity: 0.1 + 0.05 * elevation,
      shadowRadius: 2 * elevation,
      elevation: elevation,
    };
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
        getShadow(),
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    marginVertical: 8,
  },
});