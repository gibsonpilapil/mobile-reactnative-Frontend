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
import { Product } from '../types/product';
import { Transaction } from '../types/dashboard';

interface TransactionCRUDProps {
  visible: boolean;
  mode: 'create' | 'view';
  transaction: Transaction | null;
  products: Product[];
  onClose: () => void;
  onSave: (data: any) => void;
}

const TransactionCRUD: React.FC<TransactionCRUDProps> = ({
  visible,
  mode,
  transaction,
  products,
  onClose,
  onSave,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    product_id: '',
    type: 'stock_out',
    quantity: '',
    notes: '',
  });
  const [showProductPicker, setShowProductPicker] = useState<boolean>(false);
  const [showTypePicker, setShowTypePicker] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (mode === 'view' && transaction) {
      setFormData({
        product_id: transaction.product_id.toString(),
        type: transaction.type,
        quantity: transaction.quantity.toString(),
        notes: transaction.notes || '',
      });
    } else if (mode === 'create') {
      resetForm();
    }
  }, [mode, transaction]);

  const resetForm = () => {
    setFormData({
      product_id: '',
      type: 'stock_out',
      quantity: '',
      notes: '',
    });
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.product_id) errors.product_id = 'Product is required';
    if (!formData.type) errors.type = 'Type is required';
    if (!formData.quantity || parseInt(formData.quantity) <= 0) errors.quantity = 'Valid quantity is required';
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (mode === 'view') return;
    if (!validateForm()) return;

    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      onSave(formData);
    } catch (error) {
      Alert.alert('Error', 'Failed to save transaction');
    } finally {
      setLoading(false);
    }
  };

  const getSelectedProduct = () => {
    return products.find(p => p.id.toString() === formData.product_id);
  };

  const formatNumber = (num: number): string => {
    if (!num) return '0.00';
    return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const renderViewMode = () => {
    if (!transaction) return null;

    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.viewContainer}>
          <View style={styles.viewHeader}>
            <Text style={styles.viewIcon}>
              {transaction.type === 'stock_in' ? '📥' : '📤'}
            </Text>
            <Text style={styles.viewTitle}>
              {transaction.type === 'stock_in' ? 'Stock In' : 'Stock Out'}
            </Text>
            <View style={[styles.typeBadge, { 
              backgroundColor: transaction.type === 'stock_in' ? '#d1fae5' : '#fee2e2' 
            }]}>
              <Text style={[styles.typeBadgeText, { 
                color: transaction.type === 'stock_in' ? '#059669' : '#dc2626' 
              }]}>
                #{transaction.id}
              </Text>
            </View>
          </View>

          <View style={styles.viewDetails}>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Product</Text>
              <Text style={styles.viewDetailValue}>{transaction.product?.name || 'N/A'}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Quantity</Text>
              <Text style={[styles.viewDetailValue, { 
                color: transaction.type === 'stock_in' ? '#059669' : '#dc2626',
                fontWeight: '700' 
              }]}>
                {transaction.type === 'stock_in' ? '+' : '-'}{Math.abs(transaction.quantity)} {transaction.unit || 'pcs'}
              </Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Unit Price</Text>
              <Text style={styles.viewDetailValue}>₱{formatNumber(transaction.product?.unit_price || 0)}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Total Value</Text>
              <Text style={[styles.viewDetailValue, styles.totalValue]}>
                ₱{formatNumber((transaction.product?.unit_price || 0) * Math.abs(transaction.quantity))}
              </Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Processed by</Text>
              <Text style={styles.viewDetailValue}>{transaction.user?.name || 'N/A'}</Text>
            </View>
            <View style={styles.viewDetailRow}>
              <Text style={styles.viewDetailLabel}>Date & Time</Text>
              <Text style={styles.viewDetailValue}>
                {new Date(transaction.created_at).toLocaleString()}
              </Text>
            </View>
            {transaction.notes ? (
              <View style={styles.viewDetailRow}>
                <Text style={styles.viewDetailLabel}>Notes</Text>
                <Text style={styles.viewDetailValue}>{transaction.notes}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderFormMode = () => {
    const selectedProduct = getSelectedProduct();
    
    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.formContainer}>
          {/* Product Picker */}
          <View style={[styles.inputGroup, { zIndex: 999 }]}>
            <Text style={styles.label}>Product *</Text>
            <TouchableOpacity 
              style={[styles.pickerButton, formErrors.product_id && styles.inputError]}
              onPress={() => setShowProductPicker(!showProductPicker)}
            >
              <Text style={selectedProduct ? styles.pickerText : styles.pickerPlaceholder}>
                {selectedProduct 
                  ? `${selectedProduct.name} (${selectedProduct.quantity} ${selectedProduct.unit} available)`
                  : 'Select a product'}
              </Text>
              <Text>▼</Text>
            </TouchableOpacity>
            {formErrors.product_id && <Text style={styles.errorText}>{formErrors.product_id}</Text>}
            {showProductPicker && (
              <>
                <TouchableOpacity 
                  style={styles.pickerOverlay}
                  onPress={() => setShowProductPicker(false)}
                  activeOpacity={1}
                />
                <View style={styles.pickerDropdown}>
                  <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true}>
                    {products.map((product) => (
                      <TouchableOpacity
                        key={product.id}
                        style={styles.pickerDropdownItem}
                        onPress={() => {
                          setFormData({...formData, product_id: product.id.toString()});
                          setShowProductPicker(false);
                        }}
                      >
                        <Text style={styles.pickerDropdownItemText}>
                          {product.name}
                        </Text>
                        <Text style={styles.pickerDropdownItemSub}>
                          {product.quantity} {product.unit} available
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </>
            )}
          </View>

          {/* Transaction Type */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Transaction Type *</Text>
            <View style={styles.typeButtons}>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  formData.type === 'stock_in' && styles.typeBtnActiveIn,
                ]}
                onPress={() => setFormData({...formData, type: 'stock_in'})}
              >
                <Text style={[styles.typeBtnText, formData.type === 'stock_in' && styles.typeBtnTextActive]}>
                  📥 Stock In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  formData.type === 'stock_out' && styles.typeBtnActiveOut,
                ]}
                onPress={() => setFormData({...formData, type: 'stock_out'})}
              >
                <Text style={[styles.typeBtnText, formData.type === 'stock_out' && styles.typeBtnTextActive]}>
                  📤 Stock Out
                </Text>
              </TouchableOpacity>
            </View>
            {formErrors.type && <Text style={styles.errorText}>{formErrors.type}</Text>}
          </View>

          {/* Quantity */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Quantity *</Text>
            <TextInput
              style={[styles.input, formErrors.quantity && styles.inputError]}
              placeholder="Enter quantity"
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

          {/* Notes */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add any notes about this transaction"
              placeholderTextColor="#9ca3af"
              value={formData.notes}
              onChangeText={(text) => setFormData({...formData, notes: text})}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Preview */}
          {selectedProduct && formData.quantity && (
            <View style={styles.previewCard}>
              <Text style={styles.previewTitle}>📋 Transaction Preview</Text>
              <Text style={styles.previewText}>
                {formData.type === 'stock_in' ? '📥 Adding' : '📤 Removing'} {formData.quantity} {selectedProduct.unit} of {selectedProduct.name}
              </Text>
              <Text style={styles.previewText}>
                Total Value: ₱{formatNumber((parseInt(formData.quantity) || 0) * selectedProduct.unit_price)}
              </Text>
            </View>
          )}

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>
                  {mode === 'create' ? '💾 Create Transaction' : 'Update'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  };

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
            {mode === 'create' ? 'New Transaction' : 'Transaction Details'}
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: 50, paddingBottom: 16,
    backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  modalCloseBtn: { fontSize: 24, color: '#374151', width: 32 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#1f2937' },
  formContainer: { padding: 20 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  input: {
    backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: '#1f2937',
  },
  inputError: { borderColor: '#ef4444' },
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  textArea: { height: 80, textAlignVertical: 'top' },
  pickerButton: {
    backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  pickerText: { fontSize: 14, color: '#1f2937', flex: 1 },
  pickerPlaceholder: { fontSize: 14, color: '#9ca3af' },
  pickerOverlay: { position: 'absolute', top: -500, left: -200, right: -200, bottom: -500, zIndex: 9999 },
  pickerDropdown: {
    position: 'absolute', top: '100%', left: 0, right: 0,
    backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb',
    borderRadius: 10, marginTop: 4, maxHeight: 200, zIndex: 10000,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 8, elevation: 8, overflow: 'hidden',
  },
  pickerDropdownItem: {
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  pickerDropdownItemText: { fontSize: 15, color: '#374151' },
  pickerDropdownItemSub: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  typeButtons: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center',
    borderWidth: 2, borderColor: '#e5e7eb', backgroundColor: '#ffffff',
  },
  typeBtnActiveIn: { borderColor: '#10b981', backgroundColor: '#d1fae5' },
  typeBtnActiveOut: { borderColor: '#ef4444', backgroundColor: '#fee2e2' },
  typeBtnText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },
  typeBtnTextActive: { color: '#1f2937' },
  previewCard: {
    backgroundColor: '#f0fdf4', borderRadius: 10, padding: 16,
    marginBottom: 20, borderWidth: 1, borderColor: '#bbf7d0',
  },
  previewTitle: { fontSize: 16, fontWeight: '600', color: '#166534', marginBottom: 8 },
  previewText: { fontSize: 14, color: '#374151', marginBottom: 4 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  cancelBtn: {
    flex: 1, paddingVertical: 16, borderRadius: 10, backgroundColor: '#f3f4f6',
    alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb',
  },
  cancelBtnText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  saveBtn: {
    flex: 1, paddingVertical: 16, borderRadius: 10, backgroundColor: '#2d5f3f',
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 16, paddingHorizontal: 16, fontWeight: '600', color: '#ffffff' },
  viewContainer: { padding: 20 },
  viewHeader: { alignItems: 'center', marginBottom: 24 },
  viewIcon: { fontSize: 48, marginBottom: 8 },
  viewTitle: { fontSize: 22, fontWeight: '700', color: '#1f2937', marginBottom: 8 },
  typeBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  typeBadgeText: { fontSize: 12, fontWeight: '600' },
  viewDetails: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16 },
  viewDetailRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  viewDetailLabel: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  viewDetailValue: { fontSize: 14, color: '#1f2937', fontWeight: '600', textAlign: 'right', flex: 1 },
  totalValue: { fontWeight: '700', fontSize: 16, color: '#2d5f3f' },
});

export default TransactionCRUD;