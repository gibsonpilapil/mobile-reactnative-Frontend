import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  FlatList,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { StorageService } from '../services/storage';
import { ProductService } from '../services/product';
import { TransactionService } from '../services/transaction';
import { formatNumber, formatTime } from '../utils/helpers';
import MainLayout from '../components/MainLayout';
import TransactionCRUD from '../components/TransactionCRUD';
import { Product } from '../types/product';
import { Transaction } from '../types/dashboard';

type TransactionScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Transactions'>;

const { width } = Dimensions.get('window');

const TransactionScreen: React.FC = () => {
  const navigation = useNavigation<TransactionScreenNavigationProp>();
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [crudVisible, setCrudVisible] = useState<boolean>(false);
  const [crudMode, setCrudMode] = useState<'create' | 'view'>('create');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const itemsPerPage = 10;

  useEffect(() => {
    loadData();
  }, []);

  const loadProducts = async () => {
    try {
      const apiProducts = await ProductService.getProducts();
      setProducts(apiProducts);
      await StorageService.saveProducts(apiProducts);
    } catch (error) {
      console.log('Failed to reload products');
    }
  };

const loadData = async () => {
  try {
    // Load products first
    const apiProducts = await ProductService.getProducts();
    setProducts(apiProducts);
    await StorageService.saveProducts(apiProducts);

    // Load transactions from API
    let transactionList: any[] = [];
    try {
      transactionList = await TransactionService.getTransactions();
      await StorageService.saveTransactions(transactionList);
    } catch (error) {
      transactionList = await StorageService.getTransactions();
    }
    
    // Enrich with product and user data
    const enrichedTransactions = transactionList.map((t: any) => ({
      ...t,
      product: t.product || apiProducts.find((p: Product) => p.id === t.product_id) || { 
        id: 0, name: 'Unknown', unit: 'pcs', unit_price: 0 
      },
      user: t.user || { id: 1, name: 'Staff' },
    }));
    
    setTransactions(enrichedTransactions);
  } catch (error) {
    console.log('Error loading data:', error);
    const storedTransactions = await StorageService.getTransactions() as any[];
    setTransactions(storedTransactions);
  } finally {
    setIsLoading(false);
  }
};

  const filteredTransactions = useMemo(() => {
    if (!Array.isArray(transactions)) return [];
    let filtered = transactions;
    if (search) {
      const searchTerm = search.toLowerCase();
      filtered = filtered.filter(t => 
        (t.product?.name || '').toLowerCase().includes(searchTerm) ||
        t.type.toLowerCase().includes(searchTerm) ||
        (t.user?.name || '').toLowerCase().includes(searchTerm)
      );
    }
    return filtered.sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [transactions, search]);

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredTransactions.slice(start, end);
  }, [filteredTransactions, currentPage]);

  const handleCreate = () => {
    setCrudMode('create');
    setSelectedTransaction(null);
    setCrudVisible(true);
  };

  const handleView = (transaction: Transaction) => {
    setCrudMode('view');
    setSelectedTransaction(transaction);
    setCrudVisible(true);
  };

const handleSave = async (formData: any) => {
  try {
    const selectedProduct = products.find(p => p.id.toString() === formData.product_id);
    
    if (!selectedProduct) {
      Alert.alert('Error', 'Please select a product');
      return;
    }

    // Check if enough stock for stock_out
    const currentQty = selectedProduct.quantity || 0;
    if (formData.type === 'stock_out' && currentQty < parseInt(formData.quantity)) {
      Alert.alert('Error', `Not enough stock. Only ${currentQty} ${selectedProduct.unit} available.`);
      return;
    }

    const apiData = {
      product_id: parseInt(formData.product_id),
      type: formData.type,
      quantity: parseInt(formData.quantity),
      unit: selectedProduct.unit || 'pcs',
      notes: formData.notes || '',
    };

    const newTransaction = await TransactionService.createTransaction(apiData);
    
    const localTransaction: Transaction = {
      ...newTransaction,
      product: {
        id: selectedProduct.id,
        name: selectedProduct.name,
        unit: selectedProduct.unit || 'pcs',
        unit_price: selectedProduct.unit_price || 0,
      },
      user: { id: 1, name: 'Staff' },
    };
    
    const updatedTransactions = [localTransaction, ...transactions];
    setTransactions(updatedTransactions);
    await StorageService.saveTransactions(updatedTransactions as any);

    await loadProducts();
    
    setCrudVisible(false);
    Alert.alert('Success', 'Transaction recorded successfully');
  } catch (error: any) {
    Alert.alert('Error', error.message || 'Failed to save transaction');
  }
};

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const getTransactionIcon = (type: string): string => {
    return type === 'stock_in' ? '📥' : '📤';
  };

  const getTransactionColor = (type: string): string => {
    return type === 'stock_in' ? '#10b981' : '#ef4444';
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity 
      style={styles.transactionCard}
      onPress={() => handleView(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.transactionIcon, { backgroundColor: getTransactionColor(item.type) + '20' }]}>
        <Text style={styles.transactionIconText}>{getTransactionIcon(item.type)}</Text>
      </View>
      <View style={styles.transactionInfo}>
        <View style={styles.transactionRow}>
          <Text style={styles.transactionProduct} numberOfLines={1}>
            {item.product?.name || 'Unknown'}
          </Text>
          <Text style={[styles.transactionType, { color: getTransactionColor(item.type) }]}>
            {item.type === 'stock_in' ? 'Stock In' : 'Stock Out'}
          </Text>
        </View>
        <View style={styles.transactionRow}>
          <Text style={styles.transactionQty}>
            {item.type === 'stock_in' ? '+' : '-'}{Math.abs(item.quantity)} {item.unit || 'pcs'}
          </Text>
          <Text style={styles.transactionTime}>{formatTime(item.created_at)}</Text>
        </View>
        <Text style={styles.transactionUser}>{item.user?.name || 'Unknown'}</Text>
      </View>
      <Text style={styles.viewArrow}>›</Text>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <MainLayout title="Transactions">
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2d5f3f" />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Transactions">
      <View style={styles.content}>
        <View style={styles.topBar}>
          <Text style={styles.transactionCount}>{transactions.length} transactions</Text>
          <TouchableOpacity style={styles.addBtn} onPress={handleCreate}>
            <Text style={styles.addBtnText}>➕ New Transaction</Text>
          </TouchableOpacity>
        </View>

        {transactions.length > 0 && (
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search transactions..."
              placeholderTextColor="#9ca3af"
              value={search}
              onChangeText={setSearch}
            />
            {search !== '' && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Text style={styles.clearBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <FlatList
          data={paginatedTransactions}
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyTitle}>No Transactions Yet</Text>
              <Text style={styles.emptyText}>Click "New Transaction" to record stock movements</Text>
              <TouchableOpacity style={styles.emptyAddBtn} onPress={handleCreate}>
                <Text style={styles.emptyAddBtnText}>➕ Record Transaction</Text>
              </TouchableOpacity>
            </View>
          }
        />

        {totalPages > 1 && (
          <View style={styles.pagination}>
            <TouchableOpacity
              style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]}
              onPress={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <Text style={styles.pageBtnText}>← Previous</Text>
            </TouchableOpacity>
            <Text style={styles.pageInfo}>{currentPage} / {totalPages}</Text>
            <TouchableOpacity
              style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]}
              onPress={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <Text style={styles.pageBtnText}>Next →</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <TransactionCRUD
        visible={crudVisible}
        mode={crudMode}
        transaction={selectedTransaction}
        products={products}
        onClose={() => setCrudVisible(false)}
        onSave={handleSave}
      />
    </MainLayout>
  );
};
const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#6b7280' },
  content: { flex: 1, padding: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  transactionCount: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  addBtn: { backgroundColor: '#2d5f3f', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
    borderRadius: 12, paddingHorizontal: 12, marginBottom: 16, borderWidth: 1, borderColor: '#e5e7eb',
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1f2937' },
  clearBtn: { fontSize: 18, color: '#9ca3af', padding: 4 },
  listContent: { paddingBottom: 20, flexGrow: 1 },
  transactionCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
    borderRadius: 12, padding: 14, marginBottom: 10,
  },
  transactionIcon: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  transactionIconText: { fontSize: 18 },
  transactionInfo: { flex: 1 },
  transactionRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  transactionProduct: { fontSize: 14, fontWeight: '600', color: '#1f2937', flex: 1, marginRight: 8 },
  transactionType: { fontSize: 11, fontWeight: '600' },
  transactionQty: { fontSize: 12, color: '#6b7280' },
  transactionTime: { fontSize: 11, color: '#9ca3af' },
  transactionUser: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  viewArrow: { fontSize: 22, color: '#9ca3af', marginLeft: 8 },
  emptyState: { alignItems: 'center', justifyContent: 'center', padding: 60 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  emptyAddBtn: { backgroundColor: '#2d5f3f', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 10 },
  emptyAddBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 16 },
  pagination: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, paddingVertical: 16 },
  pageBtn: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#e5e7eb', borderRadius: 8 },
  pageBtnDisabled: { opacity: 0.5 },
  pageBtnText: { fontSize: 14, color: '#374151', fontWeight: '500' },
  pageInfo: { fontSize: 14, fontWeight: '600', color: '#374151' },
});

export default TransactionScreen;