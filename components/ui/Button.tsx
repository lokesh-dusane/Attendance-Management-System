import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
}: ButtonProps) {
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];

  const getButtonStyle = () => {
    let buttonStyle: ViewStyle = {};

    // Size styles
    switch (size) {
      case 'small':
        buttonStyle = { ...buttonStyle, paddingVertical: 8, paddingHorizontal: 12 };
        break;
      case 'large':
        buttonStyle = { ...buttonStyle, paddingVertical: 16, paddingHorizontal: 24 };
        break;
      default:
        buttonStyle = { ...buttonStyle, paddingVertical: 12, paddingHorizontal: 16 };
    }

    // Variant styles
    switch (variant) {
      case 'primary':
        buttonStyle = {
          ...buttonStyle,
          backgroundColor: colors.primary,
          borderWidth: 0,
        };
        break;
      case 'secondary':
        buttonStyle = {
          ...buttonStyle,
          backgroundColor: colors.secondary,
          borderWidth: 0,
        };
        break;
      case 'outline':
        buttonStyle = {
          ...buttonStyle,
          backgroundColor: 'transparent',
          borderWidth: 1,
          borderColor: colors.primary,
        };
        break;
      case 'danger':
        buttonStyle = {
          ...buttonStyle,
          backgroundColor: colors.error,
          borderWidth: 0,
        };
        break;
    }

    // Disabled state
    if (disabled || loading) {
      buttonStyle = {
        ...buttonStyle,
        opacity: 0.6,
      };
    }

    return buttonStyle;
  };

  const getTextStyle = () => {
    let textStyle: TextStyle = {};

    // Size styles
    switch (size) {
      case 'small':
        textStyle = { ...textStyle, fontSize: 14 };
        break;
      case 'large':
        textStyle = { ...textStyle, fontSize: 18 };
        break;
      default:
        textStyle = { ...textStyle, fontSize: 16 };
    }

    // Variant styles
    switch (variant) {
      case 'primary':
      case 'secondary':
      case 'danger':
        textStyle = {
          ...textStyle,
          color: '#FFFFFF',
        };
        break;
      case 'outline':
        textStyle = {
          ...textStyle,
          color: colors.primary,
        };
        break;
    }

    return textStyle;
  };

  return (
    <TouchableOpacity
      style={[styles.button, getButtonStyle(), style]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator 
          color={variant === 'outline' ? colors.primary : '#FFFFFF'} 
          size="small" 
        />
      ) : (
        <Text style={[styles.text, getTextStyle(), textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
});