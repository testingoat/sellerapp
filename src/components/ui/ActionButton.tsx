import React from 'react';
import {TouchableOpacity, Text, StyleSheet, ActivityIndicator} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {sellerTheme} from '../../styles/theme';

interface ActionButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'outline';
  size?: 'small' | 'medium' | 'large';
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: any;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon,
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
}) => {
  const getBackgroundColor = () => {
    if (disabled) return sellerTheme.colors.neutral;
    if (variant === 'outline') return 'transparent';
    
    switch (variant) {
      case 'primary':
        return sellerTheme.colors.primary;
      case 'secondary':
        return sellerTheme.colors.secondary;
      case 'success':
        return sellerTheme.colors.success;
      case 'warning':
        return sellerTheme.colors.warning;
      case 'error':
        return sellerTheme.colors.error;
      default:
        return sellerTheme.colors.primary;
    }
  };

  const getTextColor = () => {
    if (disabled) return sellerTheme.colors.onSurfaceVariant;
    if (variant === 'outline') return sellerTheme.colors.primary;
    return variant === 'secondary' ? sellerTheme.colors.onSecondary : sellerTheme.colors.onPrimary;
  };

  const getPadding = () => {
    switch (size) {
      case 'small':
        return {paddingVertical: 8, paddingHorizontal: 16};
      case 'large':
        return {paddingVertical: 16, paddingHorizontal: 24};
      default:
        return {paddingVertical: 12, paddingHorizontal: 20};
    }
  };

  const getFontSize = () => {
    switch (size) {
      case 'small':
        return 14;
      case 'large':
        return 18;
      default:
        return 16;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          ...getPadding(),
        },
        variant === 'outline' && styles.outlineButton,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator size="small" color={getTextColor()} />
      ) : (
        <>
          {icon && (
            <Icon
              name={icon}
              size={getFontSize()}
              color={getTextColor()}
              style={styles.icon}
            />
          )}
          <Text
            style={[
              styles.text,
              {
                color: getTextColor(),
                fontSize: getFontSize(),
              },
            ]}>
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: sellerTheme.borderRadius.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  fullWidth: {
    width: '100%',
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: sellerTheme.colors.primary,
    backgroundColor: 'transparent',
  },
  disabled: {
    elevation: 0,
    shadowOpacity: 0,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    fontWeight: sellerTheme.typography.button.fontWeight,
    textAlign: 'center',
  },
});