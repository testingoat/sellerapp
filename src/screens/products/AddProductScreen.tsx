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
  Image,
  Dimensions,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';
import {ActionButton} from '../../components/ui/ActionButton';
import {apiService} from '../../services/api';
import {useProductStore} from '../../state/productStore';
import {sellerTheme, globalStyles} from '../../styles/theme';

const {width} = Dimensions.get('window');

interface ProductFormData {
  name: string;
  category: string;
  price: string;
  discountPrice: string;
  stock: string;
  lowStockAlert: string;
  unit: string;
  description: string;
  images: string[];
}

const productCategories = [
  'Vegetables',
  'Fruits',
  'Dairy',
  'Grains & Cereals',
  'Spices & Herbs',
  'Packaged Foods',
  'Beverages',
  'Snacks',
  'Personal Care',
  'Household Items',
];

const units = ['kg', 'gram', 'liter', 'ml', 'piece', 'dozen', 'packet'];

export const AddProductScreen: React.FC = () => {
  const navigation = useNavigation();
  const {addProduct} = useProductStore();
  
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    category: productCategories[0],
    price: '',
    discountPrice: '',
    stock: '',
    lowStockAlert: '10',
    unit: 'kg',
    description: '',
    images: [],
  });
  
  const [loading, setLoading] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);

  const updateFormData = (field: keyof ProductFormData, value: string | string[]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Product name is required');
      return false;
    }
    
    if (!formData.price || parseFloat(formData.price) <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return false;
    }
    
    if (!formData.stock || parseInt(formData.stock) < 0) {
      Alert.alert('Error', 'Please enter a valid stock quantity');
      return false;
    }
    
    return true;
  };

  const handleImagePicker = () => {
    // Mock image picker for now
    Alert.alert(
      'Add Product Image',
      'Choose an option',
      [
        {text: 'Camera', onPress: () => handleImageFromCamera()},
        {text: 'Gallery', onPress: () => handleImageFromGallery()},
        {text: 'Cancel', style: 'cancel'},
      ]
    );
  };

  const handleImageFromCamera = () => {
    // Mock camera functionality
    const mockImageUrl = `https://picsum.photos/300/300?random=${Date.now()}`;
    updateFormData('images', [...formData.images, mockImageUrl]);
    Alert.alert('Success', 'Image captured successfully');
  };

  const handleImageFromGallery = () => {
    // Mock gallery functionality
    const mockImageUrl = `https://picsum.photos/300/300?random=${Date.now()}`;
    updateFormData('images', [...formData.images, mockImageUrl]);
    Alert.alert('Success', 'Image selected successfully');
  };

  const removeImage = (index: number) => {
    const updatedImages = formData.images.filter((_, i) => i !== index);
    updateFormData('images', updatedImages);
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const productData = {
        name: formData.name.trim(),
        category: formData.category,
        price: parseFloat(formData.price),
        discountPrice: formData.discountPrice ? parseFloat(formData.discountPrice) : undefined,
        stock: parseInt(formData.stock),
        lowStockAlert: parseInt(formData.lowStockAlert),
        unit: formData.unit,
        description: formData.description.trim(),
        images: formData.images,
        isActive: true,
      };

      // Add to local store for now (will be replaced with API call)
      const newProduct = {
        ...productData,
        _id: Date.now().toString(),
        rating: 0,
        reviewCount: 0,
        sellerId: 'current-seller-id',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      addProduct(newProduct);

      Alert.alert(
        'Success',
        'Product added successfully!',
        [
          {
            text: 'Add Another',
            onPress: () => {
              setFormData({
                name: '',
                category: productCategories[0],
                price: '',
                discountPrice: '',
                stock: '',
                lowStockAlert: '10',
                unit: 'kg',
                description: '',
                images: [],
              });
            },
          },
          {
            text: 'Done',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      console.error('Add product error:', error);
      Alert.alert('Error', 'Failed to add product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Product Images */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Product Images</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageScrollContainer}>
              {formData.images.map((imageUri, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{uri: imageUri}} style={styles.productImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Icon name="close" size={16} color={sellerTheme.colors.onPrimary} />
                  </TouchableOpacity>
                </View>
              ))}
              
              {formData.images.length < 5 && (
                <TouchableOpacity style={styles.addImageButton} onPress={handleImagePicker}>
                  <Icon name="add-a-photo" size={32} color={sellerTheme.colors.primary} />
                  <Text style={styles.addImageText}>Add Photo</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          {/* Basic Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Product Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter product name"
                placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                value={formData.name}
                onChangeText={(value) => updateFormData('name', value)}
                autoFocus
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Category *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryContainer}>
                {productCategories.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={[
                      styles.categoryChip,
                      formData.category === category && styles.categoryChipSelected,
                    ]}
                    onPress={() => updateFormData('category', category)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        formData.category === category && styles.categoryChipTextSelected,
                      ]}
                    >
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe your product..."
                placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                value={formData.description}
                onChangeText={(value) => updateFormData('description', value)}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>

          {/* Pricing & Stock */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pricing & Stock</Text>
            
            <View style={styles.row}>
              <View style={[styles.inputGroup, {flex: 2}]}>
                <Text style={styles.label}>Price (₹) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                  value={formData.price}
                  onChangeText={(value) => updateFormData('price', value)}
                  keyboardType="numeric"
                />
              </View>
              
              <View style={[styles.inputGroup, {flex: 2}]}>
                <Text style={styles.label}>Discount Price (₹)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                  value={formData.discountPrice}
                  onChangeText={(value) => updateFormData('discountPrice', value)}
                  keyboardType="numeric"
                />
              </View>

              <View style={[styles.inputGroup, {flex: 1}]}>
                <Text style={styles.label}>Unit</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {units.map((unit) => (
                    <TouchableOpacity
                      key={unit}
                      style={[
                        styles.unitChip,
                        formData.unit === unit && styles.unitChipSelected,
                      ]}
                      onPress={() => updateFormData('unit', unit)}
                    >
                      <Text
                        style={[
                          styles.unitChipText,
                          formData.unit === unit && styles.unitChipTextSelected,
                        ]}
                      >
                        {unit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, {flex: 1}]}>
                <Text style={styles.label}>Stock Quantity *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                  value={formData.stock}
                  onChangeText={(value) => updateFormData('stock', value)}
                  keyboardType="numeric"
                />
              </View>
              
              <View style={[styles.inputGroup, {flex: 1}]}>
                <Text style={styles.label}>Low Stock Alert</Text>
                <TextInput
                  style={styles.input}
                  placeholder="10"
                  placeholderTextColor={sellerTheme.colors.onSurfaceVariant}
                  value={formData.lowStockAlert}
                  onChangeText={(value) => updateFormData('lowStockAlert', value)}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Submit Button */}
        <View style={styles.submitContainer}>
          <ActionButton
            title="Add Product"
            onPress={handleSubmit}
            loading={loading}
            icon="add"
            fullWidth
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
  scrollContent: {
    padding: sellerTheme.spacing.lg,
  },
  section: {
    marginBottom: sellerTheme.spacing.xl,
  },
  sectionTitle: {
    fontSize: sellerTheme.typography.headline.fontSize,
    fontWeight: sellerTheme.typography.headline.fontWeight,
    color: sellerTheme.colors.onSurface,
    marginBottom: sellerTheme.spacing.lg,
  },
  imageScrollContainer: {
    flexDirection: 'row',
  },
  imageContainer: {
    position: 'relative',
    marginRight: sellerTheme.spacing.md,
  },
  productImage: {
    width: 100,
    height: 100,
    borderRadius: sellerTheme.borderRadius.md,
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: sellerTheme.colors.error,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    width: 100,
    height: 100,
    borderRadius: sellerTheme.borderRadius.md,
    borderWidth: 2,
    borderColor: sellerTheme.colors.primary,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: `${sellerTheme.colors.primary}05`,
  },
  addImageText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.primary,
    marginTop: sellerTheme.spacing.xs,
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
  },
  categoryChipSelected: {
    backgroundColor: sellerTheme.colors.primary,
  },
  categoryChipText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: sellerTheme.colors.onPrimary,
  },
  row: {
    flexDirection: 'row',
    gap: sellerTheme.spacing.md,
  },
  unitChip: {
    backgroundColor: sellerTheme.colors.surfaceVariant,
    paddingHorizontal: sellerTheme.spacing.sm,
    paddingVertical: sellerTheme.spacing.xs,
    borderRadius: sellerTheme.borderRadius.sm,
    marginRight: sellerTheme.spacing.xs,
  },
  unitChipSelected: {
    backgroundColor: sellerTheme.colors.primary,
  },
  unitChipText: {
    fontSize: sellerTheme.typography.caption.fontSize,
    color: sellerTheme.colors.onSurfaceVariant,
    fontWeight: '500',
  },
  unitChipTextSelected: {
    color: sellerTheme.colors.onPrimary,
  },
  submitContainer: {
    padding: sellerTheme.spacing.lg,
    backgroundColor: sellerTheme.colors.surface,
  },
});