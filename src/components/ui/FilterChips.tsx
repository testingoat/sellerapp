import React from 'react';
import {View, TouchableOpacity, Text, StyleSheet, ScrollView} from 'react-native';
import {sellerTheme} from '../../styles/theme';

interface FilterOption {
  id: string;
  label: string;
  count?: number;
}

interface FilterChipsProps {
  options: FilterOption[];
  activeFilter: string;
  onFilterChange: (filterId: string) => void;
  style?: any;
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  options,
  activeFilter,
  onFilterChange,
  style,
}) => {
  return (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={[styles.container, style]}
      contentContainerStyle={styles.content}
    >
      {options.map((option) => (
        <TouchableOpacity
          key={option.id}
          style={[
            styles.chip,
            activeFilter === option.id && styles.chipActive,
          ]}
          onPress={() => onFilterChange(option.id)}
        >
          <Text style={[
            styles.chipText,
            activeFilter === option.id && styles.chipTextActive,
          ]}>
            {option.label}
            {option.count !== undefined && ` (${option.count})`}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    maxHeight: 50,
  },
  content: {
    paddingVertical: sellerTheme.spacing.xs,
  },
  chip: {
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    marginRight: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.lg,
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderWidth: 1,
    borderColor: sellerTheme.colors.outline,
  },
  chipActive: {
    backgroundColor: sellerTheme.colors.primary,
    borderColor: sellerTheme.colors.primary,
  },
  chipText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    fontWeight: '500',
  },
  chipTextActive: {
    color: sellerTheme.colors.onPrimary,
    fontWeight: '600',
  },
});