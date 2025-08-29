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
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';
import {ActionButton} from '../../components/ui/ActionButton';
import {apiService} from '../../services/api';
import {useAuthStore} from '../../state/authStore';
import {sellerTheme, globalStyles} from '../../styles/theme';

interface BusinessInfo {
  businessName: string;
  businessCategory: string;
  businessLicense: string;
  address: string;
  operatingHours: {
    openTime: string;
    closeTime: string;
  };
  description: string;
}

export const BusinessSetupScreen: React.FC = () => {
  const navigation = useNavigation();
  const {seller, updateSellerProfile} = useAuthStore();
  
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>({
    businessName: '',
    businessCategory: 'Grocery',
    businessLicense: '',
    address: '',
    operatingHours: {
      openTime: '09:00',
      closeTime: '21:00',
    },
    description: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  const businessCategories = [
    'Grocery Store',
    'Supermarket',
    'Fresh Produce',
    'Organic Foods',
    'Convenience Store',
    'Specialty Foods',
  ];

  const updateBusinessInfo = (field: keyof BusinessInfo, value: any) => {
    setBusinessInfo(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const validateCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return businessInfo.businessName.length >= 2 && businessInfo.businessCategory;
      case 2:
        return businessInfo.address.length >= 10;
      case 3:
        return businessInfo.operatingHours.openTime && businessInfo.operatingHours.closeTime;
      default:
        return false;
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Send businessCategory as a separate field, not part of sellerProfile
      const profileUpdate: any = {
        sellerProfile: {
          businessName: businessInfo.businessName,
          businessLicense: businessInfo.businessLicense,
          address: businessInfo.address,
          operatingHours: businessInfo.operatingHours,
          isVerified: false, // Pending admin approval
          commission: 0.15, // Default 15%
          rating: 0,
        },
        description: businessInfo.description,
      };

      // Add businessCategory as a separate field if it exists
      if (businessInfo.businessCategory) {
        profileUpdate.businessCategory = businessInfo.businessCategory;
      }

      const response = await apiService.updateSellerProfile(profileUpdate);

      if (response.success) {
        // Update local store
        updateSellerProfile({
          sellerProfile: {
            ...seller?.sellerProfile,
            ...response.seller.sellerProfile,
          },
        });

        Alert.alert(
          'Setup Complete!',
          'Your business profile has been created. You can start managing your products and orders.',
          [
            {
              text: 'Continue to Dashboard',
              onPress: () => {
                // Navigation will automatically switch to main tabs
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', response.message || 'Failed to setup business profile');
      }
    } catch (error: any) {
      console.error('Business setup error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Setup failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="store" size={32} color={sellerTheme.colors.primary} />
        <Text style={styles.stepTitle}>Business Information</Text>
        <Text style={styles.stepSubtitle}>Tell us about your business</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your business name"
          placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
          value={businessInfo.businessName}
          onChangeText={(value) => updateBusinessInfo('businessName', value)}
          autoFocus
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business Category *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryContainer}>
          {businessCategories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryChip,
                businessInfo.businessCategory === category && styles.categoryChipSelected,
              ]}
              onPress={() => updateBusinessInfo('businessCategory', category)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  businessInfo.businessCategory === category && styles.categoryChipTextSelected,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business License (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter license number"
          placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
          value={businessInfo.businessLicense}
          onChangeText={(value) => updateBusinessInfo('businessLicense', value)}
        />
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="location-on" size={32} color={sellerTheme.colors.primary} />
        <Text style={styles.stepTitle}>Location & Contact</Text>
        <Text style={styles.stepSubtitle}>Where can customers find you?</Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business Address *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Enter your complete business address"
          placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
          value={businessInfo.address}
          onChangeText={(value) => updateBusinessInfo('address', value)}
          multiline
          numberOfLines={3}
          autoFocus
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe your business and what you offer"
          placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
          value={businessInfo.description}
          onChangeText={(value) => updateBusinessInfo('description', value)}
          multiline
          numberOfLines={3}
        />
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Icon name="schedule" size={32} color={sellerTheme.colors.primary} />
        <Text style={styles.stepTitle}>Operating Hours</Text>
        <Text style={styles.stepSubtitle}>When are you open for business?</Text>
      </View>

      <View style={styles.timeContainer}>
        <View style={styles.timeInputGroup}>
          <Text style={styles.label}>Opening Time *</Text>
          <TextInput
            style={styles.timeInput}
            placeholder="09:00"
            placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
            value={businessInfo.operatingHours.openTime}
            onChangeText={(value) => 
              updateBusinessInfo('operatingHours', {
                ...businessInfo.operatingHours,
                openTime: value,
              })
            }
            autoFocus
          />
        </View>

        <View style={styles.timeInputGroup}>
          <Text style={styles.label}>Closing Time *</Text>
          <TextInput
            style={styles.timeInput}
            placeholder="21:00"
            placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
            value={businessInfo.operatingHours.closeTime}
            onChangeText={(value) => 
              updateBusinessInfo('operatingHours', {
                ...businessInfo.operatingHours,
                closeTime: value,
              })
            }
          />
        </View>
      </View>

      <View style={styles.infoCard}>
        <Icon name="info" size={20} color={sellerTheme.colors.primary} />
        <Text style={styles.infoText}>
          Your business hours help customers know when to place orders. You can update these anytime from settings.
        </Text>
      </View>
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      default:
        return renderStep1();
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Progress Header */}
        <View style={styles.progressHeader}>
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill,
                  { width: `${(currentStep / totalSteps) * 100}%` }
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              Step {currentStep} of {totalSteps}
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {renderCurrentStep()}
        </ScrollView>

        {/* Navigation Buttons */}
        <View style={styles.navigationContainer}>
          {currentStep > 1 && (
            <ActionButton
              title="Back"
              onPress={handleBack}
              variant="outline"
              style={styles.backButton}
            />
          )}
          
          <ActionButton
            title={currentStep === totalSteps ? 'Complete Setup' : 'Next'}
            onPress={handleNext}
            loading={loading}
            disabled={!validateCurrentStep()}
            icon={currentStep === totalSteps ? 'check' : 'arrow-forward'}
            style={styles.nextButton}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: sellerTheme.colors.background,
  },
  progressHeader: {
    backgroundColor: sellerTheme.colors.surface,
    paddingHorizontal: sellerTheme.spacing.lg,
    paddingVertical: sellerTheme.spacing.md,
    elevation: sellerTheme.elevation.card,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: 2,
    marginBottom: sellerTheme.spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: sellerTheme.colors.primary,
    borderRadius: 2,
  },
  progressText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    fontWeight: '500',
  },
  scrollContent: {
    flexGrow: 1,
    padding: sellerTheme.spacing.lg,
  },
  stepContainer: {
    flex: 1,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: sellerTheme.spacing.xl,
  },
  stepTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginTop: sellerTheme.spacing.md,
    marginBottom: sellerTheme.spacing.sm,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: sellerTheme.spacing.lg,
  },
  label: {
    fontSize: sellerTheme.typography.caption.fontSize,
    fontWeight: '500',
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.sm,
  },
  input: {
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.md,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
  },
  categoryChip: {
    backgroundColor: sellerTheme.colors.surfaceVariant,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.sm,
    borderRadius: sellerTheme.borderRadius.full,
    marginRight: sellerTheme.spacing.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryChipSelected: {
    backgroundColor: sellerTheme.colors.primary,
    borderColor: sellerTheme.colors.primary,
  },
  categoryChipText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: sellerTheme.colors.onPrimary,
  },
  timeContainer: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.md,
  },
  timeInputGroup: {
    flex: 1,
  },
  timeInput: {
    backgroundColor: sellerTheme.colors.surfaceVariant,
    borderRadius: sellerTheme.borderRadius.md,
    paddingHorizontal: sellerTheme.spacing.md,
    paddingVertical: sellerTheme.spacing.md,
    fontSize: sellerTheme.typography.body.fontSize,
    color: sellerTheme.colors.onSurface,
    textAlign: 'center',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: `${sellerTheme.colors.primary}10`,
    borderRadius: sellerTheme.borderRadius.md,
    padding: sellerTheme.spacing.md,
    marginTop: sellerTheme.spacing.lg,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    marginLeft: sellerTheme.spacing.sm,
    lineHeight: 18,
  },
  navigationContainer: {
    flexDirection: 'row',
    padding: sellerTheme.spacing.lg,
    backgroundColor: sellerTheme.colors.surface,
    gap: sellerTheme.spacing.md,
  },
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
});