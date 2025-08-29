import React from 'react';
import {View, TextInput, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {sellerTheme} from '../../styles/theme';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: any;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search...',
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <Icon name="search" size={20} color={sellerTheme.colors.onSurfaceVariant} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
  },
  input: {
    flex: 1,
    marginLeft: sellerTheme.spacing.sm,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
  },
});