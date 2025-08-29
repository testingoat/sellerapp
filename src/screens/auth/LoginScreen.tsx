import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';
import {ActionButton} from '../../components/ui/ActionButton';
import {apiService} from '../../services/api';
import {sellerTheme, globalStyles} from '../../styles/theme';

interface NavigationProps {
  navigate: (screen: string, params?: any) => void;
}

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProps>();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    if (!phone || phone.length < 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.requestOTP(phone);
      
      if (response.success) {
        navigation.navigate('OTP', {phone, requestId: response.requestId});
      } else {
        Alert.alert('Error', response.message || 'Failed to send OTP');
      }
    } catch (error: any) {
      console.error('OTP request error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Network error. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatPhoneNumber = (text: string) => {
    // Remove non-numeric characters
    const cleaned = text.replace(/\\D/g, '');
    // Limit to 10 digits
    return cleaned.slice(0, 10);
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Icon
                name="storefront"
                size={64}
                color={sellerTheme.colors.primary}
              />
            </View>
            <Text style={styles.title}>Seller Dashboard</Text>
            <Text style={styles.subtitle}>
              Manage your business efficiently
            </Text>
          </View>

          {/* Login Form */}
          <View style={styles.form}>
            <Text style={styles.formTitle}>Sign in to your account</Text>
            <Text style={styles.formSubtitle}>
              Enter your phone number to receive OTP
            </Text>

            <View style={styles.inputContainer}>
              <Icon
                name="phone"
                size={20}
                color={sellerTheme.colors.onSurfaceVariant}
                style={styles.inputIcon}
              />
              <Text style={styles.countryCode}>+91</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter phone number"
                placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                value={phone}
                onChangeText={(text) => setPhone(formatPhoneNumber(text))}
                keyboardType="numeric"
                maxLength={10}
                autoFocus
              />
            </View>

            <ActionButton
              title="Send OTP"
              onPress={handleSendOTP}
              loading={loading}
              disabled={phone.length < 10}
              fullWidth
              icon="send"
              variant="primary"
              size="large"
            />
          </View>

          {/* Business Info */}
          <View style={styles.businessInfo}>
            <View style={styles.featureRow}>
              <Icon
                name="analytics"
                size={24}
                color={sellerTheme.colors.analytics}
              />
              <Text style={styles.featureText}>Real-time Business Analytics</Text>
            </View>
            <View style={styles.featureRow}>
              <Icon
                name="inventory"
                size={24}
                color={sellerTheme.colors.success}
              />
              <Text style={styles.featureText}>Smart Inventory Management</Text>
            </View>
            <View style={styles.featureRow}>
              <Icon
                name="receipt-long"
                size={24}
                color={sellerTheme.colors.pending}
              />
              <Text style={styles.featureText}>Efficient Order Processing</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: sellerTheme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginTop: sellerTheme.spacing.xl,
    marginBottom: sellerTheme.spacing.xxl,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: `${sellerTheme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.lg,
  },
  title: {
    fontSize: sellerTheme.typography.display.fontSize,
    fontWeight: sellerTheme.typography.display.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
  },
  form: {
    backgroundColor: sellerTheme.colors.surface,
    borderRadius: sellerTheme.borderRadius.lg,
    padding: sellerTheme.spacing.lg,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: sellerTheme.spacing.xl,
  },
  formTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
    textAlign: 'center',
  },
  formSubtitle: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: sellerTheme.spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: sellerTheme.borderRadius.md,
    marginBottom: sellerTheme.spacing.lg,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
  },
  inputIcon: {
    marginRight: sellerTheme.spacing.sm,
  },
  countryCode: {
    fontSize: sellerTheme.typography.body.fontSize,
    fontWeight: sellerTheme.typography.body.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginRight: sellerTheme.spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    paddingVertical: sellerTheme.spacing.sm,
  },
  businessInfo: {
    marginTop: sellerTheme.spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.md,
    paddingHorizontal: sellerTheme.spacing.sm,
  },
  featureText: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.md,
    flex: 1,
  },
});