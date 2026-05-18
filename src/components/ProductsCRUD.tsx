import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Product, ProductsCRUDProps } from '../types/product';

const CATEGORIES = ['Beverages', 'Snacks', 'Meals', 'Desserts', 'Supplies', 'Others'];

// Weight/volume units that need an additional amount input
const WEIGHT_VOLUME_UNITS = ['kg', 'g', 'liters', 'ml'];

// Count/piece units that don't need amount
const COUNT_UNITS = ['pcs', 'packs', 'boxes', 'bottles', 'cans', 'slices'];

const ALL_UNITS = [...WEIGHT_VOLUME_UNITS, ...COUNT_UNITS];

const ProductsCRUD: React.FC<ProductsCRUDProps> = ({ 
  visible, 
  mode, 
  product, 
  onClose, 
  onSave,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    quantity: '',
    unit: '',
    unit_amount: '', // For weight/volume: the 1 in "2 1kg"
    unit_price: '',
    max_stock: '',
    min_stock: '',
    description: '',
  });
  const [showCategoryPicker, setShowCategoryPicker] = useState<boolean>(false);
  const [showUnitPicker, setShowUnitPicker] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const isWeightVolumeUnit = (unit: string): boolean => {
    return WEIGHT_VOLUME_UNITS.includes(unit);
  };

  useEffect(() => {
    if ((mode === 'edit' || mode === 'view') && product) {
      const categoryName = typeof product.category === 'object' 
        ? (product.category as any)?.name || ''
        : product.category || '';

      // Parse unit to extract amount for weight/volume
      let unitAmount = '';
      let unitName = product.unit || '';
      
      if (product.unit && isWeightVolumeUnit(product.unit)) {
        // If unit is weight/volume type, we need to know the amount
        // This would come from the product data structure
        unitAmount = (product as any).unit_amount || '';
      }

      setFormData({
        name: product.name || '',
        category: categoryName,
        quantity: (product.quantity || 0).toString(),
        unit: unitName,
        unit_amount: unitAmount,
        unit_price: (product.unit_price || 0).toString(),
        max_stock: (product.max_stock || 0).toString(),
        min_stock: (product.min_stock || 0).toString(),
        description: product.description || '',
      });
    } else if (mode === 'create') {
      resetForm();
    }
  }, [mode, product]);

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      quantity: '',
      unit: '',
      unit_amount: '',
      unit_price: '',
      max_stock: '',
      min_stock: '',
      description: '',
    });
    setFormErrors({});
  };

  const formatNumberSafe = (num: number | undefined | null): string => {
    if (num === undefined || num === null) return '0.00';
    const value = Number(num);
    if (isNaN(value)) return '0.00';
    return value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.name.trim()) errors.name = 'Product name is required';
    if (!formData.category) errors.category = 'Category is required';
    if (!formData.quantity || parseInt(formData.quantity) < 0) errors.quantity = 'Valid quantity is required';
    if (!formData.unit) errors.unit = 'Unit is required';
    if (isWeightVolumeUnit(formData.unit) && !formData.unit_amount) {
      errors.unit_amount = 'Unit amount is required for weight/volume';
    }
    if (!formData.unit_price || parseFloat(formData.unit_price) <= 0) errors.unit_price = 'Valid price is required';
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (mode === 'view') return;
    
    if (!validateForm()) return;

    setLoading(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 500));

      // Build the unit string
      let unitString = formData.unit;
      if (isWeightVolumeUnit(formData.unit) && formData.unit_amount) {
        unitString = `${formData.unit_amount}${formData.unit}`; // e.g., "1kg", "500ml"
      }

      const savedProduct: Product = {
        id: mode === 'create' ? Date.now() : product!.id,
        name: formData.name.trim(),
        category: formData.category,
        quantity: parseInt(formData.quantity) || 0,
        unit: unitString,
        unit_price: parseFloat(formData.unit_price) || 0,
        max_stock: parseInt(formData.max_stock) || 100,
        min_stock: parseInt(formData.min_stock) || 10,
        description: formData.description.trim(),
        created_at: mode === 'create' ? new Date().toISOString() : product!.created_at,
      };

      onSave(savedProduct);
    } catch (error) {
      Alert.alert('Error', 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  const renderViewMode = () => {
    if (!product) return null;

    const categoryName = typeof product.category === 'object' 
      ? (product.category as any)?.name || 'Unknown'
      : product.category || 'Unknown';

    const quantity = product.quantity || 0;
    const unitPrice = product.unit_price || 0;
    const maxStock = product.max_stock || 0;
    const minStock = product.min_stock || 0;
    const totalValue = quantity * unitPrice;

    const getStatusColor = () => {
      if (quantity === 0) return '#ef4444';
      if (quantity <= minStock) return '#f97316';
      if (quantity <= maxStock * 0.5) return '#f59e0b';
      return '#10b981';
    };

    const getStatusText = () => {
      if (quantity === 0) return 'Out of Stock';
      if (quantity <= minStock) return 'Low Stock';
      if (quantity <= maxStock * 0.5) return 'Medium';
      return 'In Stock';
    };

    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.viewContainer}>
          <View style={styles.viewHeader}>
            <Text style={styles.viewTitle}>{product.name || 'Unknown'}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor() + '20' }]}>
              <Text style={[styles.statusBadgeText, { color: getStatusColor() }]}>
                {getStatusText()}
              </Text>
            </View>
          </View>

          <View style={styles.viewDetails}>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Category</Text>
              <Text style={styles.viewDetailValue}>{categoryName}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Quantity</Text>
              <Text style={styles.viewDetailValue}>{quantity} × {product.unit || 'pcs'}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Unit Price</Text>
              <Text style={styles.viewDetailValue}>₱{formatNumberSafe(unitPrice)}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Total Value</Text>
              <Text style={styles.viewDetailValue}>₱{formatNumberSafe(totalValue)}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Min Stock</Text>
              <Text style={styles.viewDetailValue}>{minStock}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Max Stock</Text>
              <Text style={styles.viewDetailValue}>{maxStock}</Text>
            </View>
            {product.description ? (
              <View style={styles.viewDetailRow}>
                <Text style={styles.viewDetailLabel}>Description</Text>
                <Text style={styles.viewDetailValue}>{product.description}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    );
  };

const renderFormMode = () => (
  <ScrollView showsVerticalScrollIndicator={false}>
    <View style={styles.formContainer}>
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Product Name *</Text>
        <TextInput
          style={[styles.input, formErrors.name && styles.inputError]}
          placeholder="Enter product name"
          placeholderTextColor="#9ca3af"
          value={formData.name}
          onChangeText={(text) => {
            setFormData({...formData, name: text});
            if (formErrors.name) setFormErrors({...formErrors, name: ''});
          }}
        />
        {formErrors.name && <Text style={styles.errorText}>{formErrors.name}</Text>}
      </View>

      {/* Category Picker */}
      <View style={[styles.inputGroup, { zIndex: 999 }]}>
        <Text style={styles.label}>Category *</Text>
        <TouchableOpacity 
          style={[styles.pickerButton, formErrors.category && styles.inputError]}
          onPress={() => {
            setShowCategoryPicker(!showCategoryPicker);
            setShowUnitPicker(false);
          }}
        >
          <Text style={formData.category ? styles.pickerText : styles.pickerPlaceholder}>
            {formData.category || 'Select category'}
          </Text>
          <Text>▼</Text>
        </TouchableOpacity>
        {formErrors.category && <Text style={styles.errorText}>{formErrors.category}</Text>}
{showCategoryPicker && (
  <>
    <TouchableOpacity 
      style={styles.pickerOverlay}
      onPress={() => setShowCategoryPicker(false)}
      activeOpacity={1}
    />
    <View style={styles.pickerDropdown}>
      {CATEGORIES.map((cat) => (
        <TouchableOpacity
          key={cat}
          style={styles.pickerDropdownItem}
          onPress={() => {
            setFormData({...formData, category: cat});
            setShowCategoryPicker(false);
          }}
        >
          <Text style={styles.pickerDropdownItemText}>{cat}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </>
)}
      </View>

      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.label}>Quantity *</Text>
          <TextInput
            style={[styles.input, formErrors.quantity && styles.inputError]}
            placeholder="0"
            placeholderTextColor="#9ca3af"
            value={formData.quantity}
            onChangeText={(text) => {
              setFormData({...formData, quantity: text});
              if (formErrors.quantity) setFormErrors({...formErrors, quantity: ''});
            }}
            keyboardType="numeric"
          />
          {formErrors.quantity && <Text style={styles.errorText}>{formErrors.quantity}</Text>}
        </View>

        {/* Unit Picker */}
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8, zIndex: 998 }]}>
          <Text style={styles.label}>Unit *</Text>
          <TouchableOpacity 
            style={[styles.pickerButton, formErrors.unit && styles.inputError]}
            onPress={() => {
              setShowUnitPicker(!showUnitPicker);
              setShowCategoryPicker(false);
            }}
          >
            <Text style={formData.unit ? styles.pickerText : styles.pickerPlaceholder}>
              {formData.unit || 'Select unit'}
            </Text>
            <Text>▼</Text>
          </TouchableOpacity>
          {formErrors.unit && <Text style={styles.errorText}>{formErrors.unit}</Text>}
{showUnitPicker && (
  <>
    <TouchableOpacity 
      style={styles.pickerOverlay}
      onPress={() => setShowUnitPicker(false)}
      activeOpacity={1}
    />
    <View style={styles.pickerDropdown}>
      <Text style={styles.pickerSectionTitle}>Weight/Volume</Text>
      {WEIGHT_VOLUME_UNITS.map((unit) => (
        <TouchableOpacity
          key={unit}
          style={styles.pickerDropdownItem}
          onPress={() => {
            setFormData({...formData, unit: unit, unit_amount: ''});
            setShowUnitPicker(false);
            if (formErrors.unit) setFormErrors({...formErrors, unit: ''});
          }}
        >
          <Text style={styles.pickerDropdownItemText}>{unit}</Text>
        </TouchableOpacity>
      ))}
      <View style={styles.pickerDivider} />
      <Text style={styles.pickerSectionTitle}>Count/Piece</Text>
      {COUNT_UNITS.map((unit) => (
        <TouchableOpacity
          key={unit}
          style={styles.pickerDropdownItem}
          onPress={() => {
            setFormData({...formData, unit: unit, unit_amount: ''});
            setShowUnitPicker(false);
            if (formErrors.unit) setFormErrors({...formErrors, unit: ''});
          }}
        >
          <Text style={styles.pickerDropdownItemText}>{unit}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </>
)}
        </View>
      </View>

        {/* Conditional Unit Amount Input for Weight/Volume */}
        {isWeightVolumeUnit(formData.unit) && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Unit Amount *</Text>
            <View style={styles.unitAmountRow}>
              <TextInput
                style={[styles.input, { flex: 1 }, formErrors.unit_amount && styles.inputError]}
                placeholder="e.g., 1, 500, 2.5"
                placeholderTextColor="#9ca3af"
                value={formData.unit_amount}
                onChangeText={(text) => {
                  setFormData({...formData, unit_amount: text});
                  if (formErrors.unit_amount) setFormErrors({...formErrors, unit_amount: ''});
                }}
                keyboardType="decimal-pad"
              />
              <Text style={styles.unitLabel}>{formData.unit}</Text>
            </View>
            {formErrors.unit_amount && <Text style={styles.errorText}>{formErrors.unit_amount}</Text>}
            <Text style={styles.helpText}>
              Example: {formData.quantity || 0} {formData.unit_amount || '1'}{formData.unit} total
            </Text>
          </View>
        )}

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.label}>Unit Price (₱) *</Text>
            <TextInput
              style={[styles.input, formErrors.unit_price && styles.inputError]}
              placeholder="0.00"
              placeholderTextColor="#9ca3af"
              value={formData.unit_price}
              onChangeText={(text) => {
                setFormData({...formData, unit_price: text});
                if (formErrors.unit_price) setFormErrors({...formErrors, unit_price: ''});
              }}
              keyboardType="decimal-pad"
            />
            {formErrors.unit_price && <Text style={styles.errorText}>{formErrors.unit_price}</Text>}
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
            <Text style={styles.label}>Min Stock</Text>
            <TextInput
              style={styles.input}
              placeholder="10"
              placeholderTextColor="#9ca3af"
              value={formData.min_stock}
              onChangeText={(text) => setFormData({...formData, min_stock: text})}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Max Stock</Text>
          <TextInput
            style={styles.input}
            placeholder="100"
            placeholderTextColor="#9ca3af"
            value={formData.max_stock}
            onChangeText={(text) => setFormData({...formData, max_stock: text})}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Product description (optional)"
            placeholderTextColor="#9ca3af"
            value={formData.description}
            onChangeText={(text) => setFormData({...formData, description: text})}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.modalActions}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.saveBtnText}>
                {mode === 'create' ? 'Create Product' : 'Update Product'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.modalCloseBtn}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {mode === 'create' ? 'Add Product' : mode === 'edit' ? 'Edit Product' : 'Product Details'}
          </Text>
          <View style={{ width: 32 }} />
        </View>
        {mode === 'view' ? renderViewMode() : renderFormMode()}
      </View>
    </Modal>
  );
};
const styles = StyleSheet.create({
  modalContainer: { flex: 1, backgroundColor: '#f8f9fa' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalCloseBtn: { fontSize: 24, color: '#374151', width: 32 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1f2937' },
  formContainer: { padding: 20 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1f2937',
  },
  inputError: { borderColor: '#ef4444' },
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  textArea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row' },
  pickerButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerText: { fontSize: 15, color: '#1f2937' },
  pickerPlaceholder: { fontSize: 15, color: '#9ca3af' },
  pickerList: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    marginTop: 4,
    maxHeight: 200,
  },
  pickerItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  unitAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    minWidth: 40,
  },
  helpText: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
    fontStyle: 'italic',
  },

  pickerItemText: { fontSize: 15, color: '#374151' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cancelBtnText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  saveBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 10,
    backgroundColor: '#2d5f3f',
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
  viewContainer: { padding: 20 },
  viewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  viewTitle: { fontSize: 24, fontWeight: '700', color: '#1f2937', flex: 1, marginRight: 12 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusBadgeText: { fontSize: 11, fontWeight: '600' },
  viewDetails: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16 },
  viewDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },

  pickerOverlay: {
  position: 'absolute',
  top: -500,
  left: -200,
  right: -200,
  bottom: -500,
  zIndex: 9999,
},
pickerDropdown: {
  position: 'absolute',
  top: '100%',
  left: 0,
  right: 0,
  backgroundColor: '#ffffff',
  borderWidth: 1,
  borderColor: '#e5e7eb',
  borderRadius: 10,
  marginTop: 4,
  maxHeight: 600,
  zIndex: 10000,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.15,
  shadowRadius: 8,
  elevation: 8,
  overflow: 'hidden',  // ADD THIS
},
pickerDropdownScroll: {
  maxHeight: 200,
},
pickerSectionTitle: {
  fontSize: 11,
  fontWeight: '700',
  color: '#9ca3af',
  paddingHorizontal: 14,
  paddingVertical: 8,
  backgroundColor: '#f9fafb',
  textTransform: 'uppercase',
  letterSpacing: 0.5,
},
pickerDropdownItem: {
  paddingHorizontal: 14,
  paddingVertical: 12,
  borderBottomWidth: 1,
  borderBottomColor: '#f3f4f6',
},
pickerDropdownItemText: {
  fontSize: 15,
  color: '#374151',
},
pickerDivider: {
  height: 1,
  backgroundColor: '#e5e7eb',
},

  viewDetailLabel: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  viewDetailValue: { fontSize: 14, color: '#1f2937', fontWeight: '600', flex: 1, textAlign: 'right' },
});

export default ProductsCRUD;