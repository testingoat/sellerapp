import React, {useState, useEffect, useRef} from 'react';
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
import {useNavigation, useRoute} from '@react-navigation/native';
import {ActionButton} from '../../components/ui/ActionButton';
import {apiService} from '../../services/api';
import {useAuthStore} from '../../state/authStore';
import {sellerTheme, globalStyles} from '../../styles/theme';

interface RouteParams {
  phone: string;
  requestId?: string;
}

export const OTPScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const {phone, requestId} = route.params as RouteParams;
  
  const {setSeller, setTokens} = useAuthStore();
  
  const [otp, setOTP] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setCanResend(true);
    }
  }, [timer]);

  const handleOTPChange = (value: string, index: number) => {
    if (value.length > 1) {
      // Handle pasted OTP
      const newOTP = value.slice(0, 6).split('');
      setOTP([...newOTP, ...Array(6 - newOTP.length).fill('')]);
      return;
    }

    const newOTP = [...otp];
    newOTP[index] = value;
    setOTP(newOTP);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const otpString = otp.join('');
    
    if (otpString.length !== 6) {
      Alert.alert('Error', 'Please enter complete 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.verifyOTP(phone, otpString);
      
      if (response.success) {
        // Store authentication data
        setSeller(response.seller);
        setTokens(response.accessToken, response.refreshToken);
        
        Alert.alert(
          'Welcome!',
          `Welcome to Seller Dashboard, ${response.seller.name || 'Seller'}!`,
          [
            {
              text: 'Continue',
              onPress: () => {
                // Navigation will automatically switch to main tabs
                // due to the seller state change
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', response.message || 'Invalid OTP');
      }
    } catch (error: any) {
      console.error('OTP verification error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Verification failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResendLoading(true);
    try {
      const response = await apiService.requestOTP(phone);
      
      if (response.success) {
        setTimer(60);
        setCanResend(false);
        setOTP(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
        Alert.alert('Success', 'OTP sent successfully');
      } else {
        Alert.alert('Error', response.message || 'Failed to resend OTP');
      }
    } catch (error: any) {
      console.error('OTP resend error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to resend OTP'
      );
    } finally {
      setResendLoading(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Icon
                name="verified-user"
                size={48}
                color={sellerTheme.colors.primary}
              />
            </View>
            <Text style={styles.title}>Verify Your Account</Text>
            <Text style={styles.subtitle}>
              Enter the 6-digit code sent to{' \n'}
              <Text style={styles.phoneNumber}>+91 {phone}</Text>
            </Text>
          </View>

          {/* OTP Input */}
          <View style={styles.form}>
            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => (inputRefs.current[index] = ref)}
                  style={[
                    styles.otpInput,
                    digit ? styles.otpInputFilled : null,
                  ]}
                  value={digit}
                  onChangeText={(value) => handleOTPChange(value, index)}
                  onKeyPress={({nativeEvent}) =>
                    handleKeyPress(nativeEvent.key, index)
                  }
                  keyboardType="numeric"
                  maxLength={1}
                  selectTextOnFocus
                  autoFocus={index === 0}
                />
              ))}
            </View>

            <ActionButton
              title="Verify OTP"
              onPress={handleVerifyOTP}
              loading={loading}
              disabled={otp.join('').length !== 6}
              fullWidth
              icon="check-circle"
              variant="primary"
              size="large"
            />

            {/* Resend OTP */}
            <View style={styles.resendContainer}>
              {canResend ? (
                <ActionButton
                  title="Resend OTP"
                  onPress={handleResendOTP}
                  loading={resendLoading}
                  variant="secondary"
                  size="medium"
                  icon="refresh"
                />
              ) : (
                <View style={styles.timerContainer}>
                  <Icon
                    name="timer"
                    size={16}
                    color={sellerTheme.colors.onSurfaceVariant}
                  />
                  <Text style={styles.timerText}>
                    Resend OTP in {formatTimer(timer)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Help Text */}
          <View style={styles.helpContainer}>
            <Text style={styles.helpText}>
              Didn't receive the code? Check your SMS or try resending.
            </Text>
            <Text style={styles.helpText}>
              For support, contact your admin.
            </Text>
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
    marginBottom: sellerTheme.spacing.xl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${sellerTheme.colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.lg,
  },
  title: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 24,
  },
  phoneNumber: {
    fontWeight: '600',
    color: sellerTheme.colors.primary,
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
    marginBottom: sellerTheme.spacing.lg,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: sellerTheme.spacing.xl,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: sellerTheme.colors.outline,
    borderRadius: sellerTheme.borderRadius.md,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '600',
    color: sellerTheme.colors.onSurface,
    backgroundColor: sellerTheme.colors.surfaceVariant,
  },
  otpInputFilled: {
    borderColor: sellerTheme.colors.primary,
    backgroundColor: sellerTheme.colors.surface,
  },
  resendContainer: {
    alignItems: 'center',
    marginTop: sellerTheme.spacing.lg,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: sellerTheme.spacing.sm,
  },
  timerText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.sm,
  },
  helpContainer: {
    paddingHorizontal: sellerTheme.spacing.md,
  },
  helpText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: sellerTheme.spacing.sm,
  },
});