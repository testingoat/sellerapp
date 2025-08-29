import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, Switch} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useAuthStore} from '../../state/authStore';
import {useNotificationStore} from '../../state/notificationStore';
import {sellerTheme, globalStyles} from '../../styles/theme';
import {ActionButton} from '../../components/ui/ActionButton';
import {StatusBadge} from '../../components/ui/StatusBadge';
import {BusinessMetricCard} from '../../components/ui/BusinessMetricCard';

export const ProfileScreen: React.FC = () => {
  const {seller, logout} = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Logout',
          style: 'destructive',
          onPress: logout,
        },
      ]
    );
  };

  const profileOptions = [
    {
      icon: 'store',
      title: 'Business Information',
      subtitle: 'Update business details',
      onPress: () => {},
    },
    {
      icon: 'account-balance',
      title: 'Banking Details',
      subtitle: 'Manage payment information',
      onPress: () => {},
    },
    {
      icon: 'schedule',
      title: 'Operating Hours',
      subtitle: 'Set your business hours',
      onPress: () => {},
    },
    {
      icon: 'notifications',
      title: 'Notifications',
      subtitle: 'Manage notification preferences',
      onPress: () => {},
    },
    {
      icon: 'help',
      title: 'Help & Support',
      subtitle: 'Get help and contact support',
      onPress: () => {},
    },
    {
      icon: 'info',
      title: 'About',
      subtitle: 'App version and information',
      onPress: () => {},
    },
  ];

  return (
    <SafeAreaView style={globalStyles.container}>
      <View style={styles.container}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <Icon
              name="storefront"
              size={48}
              color={sellerTheme.colors.primary}
            />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.businessName}>
              {seller?.sellerProfile?.businessName || 'Business Name'}
            </Text>
            <Text style={styles.sellerName}>{seller?.name || 'Seller Name'}</Text>
            <Text style={styles.phone}>+91 {seller?.phone}</Text>
            <View style={styles.statusContainer}>
              <StatusBadge 
                status={seller?.sellerProfile?.isVerified ? 'verified' : 'pending'} 
                type="product" 
                size="small" 
              />
              <Text style={styles.ratingText}>
                ⭐ {seller?.sellerProfile?.rating?.toFixed(1) || '0.0'}
              </Text>
            </View>
          </View>
        </View>

        {/* Profile Options */}
        <View style={styles.optionsContainer}>
          {profileOptions.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={styles.optionItem}
              onPress={option.onPress}>
              <View style={styles.optionIcon}>
                <Icon
                  name={option.icon}
                  size={24}
                  color={sellerTheme.colors.primary}
                />
              </View>
              <View style={styles.optionContent}>
                <Text style={styles.optionTitle}>{option.title}</Text>
                <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
              </View>
              <Icon
                name="chevron-right"
                size={24}
                color={sellerTheme.colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout Button */}
        <View style={styles.logoutContainer}>
          <ActionButton
            title="Logout"
            onPress={handleLogout}
            variant="error"
            icon="logout"
            fullWidth
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surface,
    padding: sellerTheme.spacing.lg,
    marginBottom: sellerTheme.spacing.md,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${sellerTheme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: sellerTheme.spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: 4,
  },
  sellerName: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: 2,
  },
  phone: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginBottom: sellerTheme.spacing.sm,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.sm,
  },
  optionsContainer: {
    flex: 1,
    paddingHorizontal: sellerTheme.spacing.md,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.md,
    padding: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${sellerTheme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: sellerTheme.spacing.md,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
  },
  optionSubtitle: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  logoutContainer: {
    padding: sellerTheme.spacing.lg,
  },
});