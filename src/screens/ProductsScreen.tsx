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
import { Product } from '../types/product';
import { StorageService } from '../services/storage';
import { ProductService } from '../services/product';
import { formatNumber, getStatusColor, getStatusText } from '../utils/helpers';
import MainLayout from '../components/MainLayout';
import ProductsCRUD from '../components/ProductsCRUD';

type ProductsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Products'>;

const { width } = Dimensions.get('window');

const ProductsScreen: React.FC = () => {
  const navigation = useNavigation<ProductsScreenNavigationProp>();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [crudVisible, setCrudVisible] = useState<boolean>(false);
  const [crudMode, setCrudMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const itemsPerPage = 10;

  useEffect(() => {
    loadProducts();
  }, []);

const loadProducts = async () => {
  try {
    // Always fetch from API first
    const apiProducts = await ProductService.getProducts();
    setProducts(apiProducts);
    // Cache for offline use
    await StorageService.saveProducts(apiProducts);
  } catch (error) {
    console.log('API unavailable, loading from cache...');
    // Fall back to local cache only if API fails
    const cachedProducts = await StorageService.getProducts();
    setProducts(cachedProducts);
  } finally {
    setIsLoading(false);
  }
};

const filteredProducts = useMemo(() => {
  let filtered = products;
  if (search) {
    const searchTerm = search.toLowerCase();
    filtered = filtered.filter(product => {
      // Safe name check
      const nameMatch = (product.name || '').toLowerCase().includes(searchTerm);
      
      // Safe category check
      let categoryName = '';
      if (typeof product.category === 'string') {
        categoryName = product.category;
      } else if (product.category && typeof product.category === 'object') {
        categoryName = (product.category as any).name || '';
      }
      const categoryMatch = categoryName.toLowerCase().includes(searchTerm);
      
      return nameMatch || categoryMatch;
    });
  }
  return filtered;
}, [products, search]);
  const totalValue = useMemo(() => {
    return products.reduce((total, product) => {
      return total + ((product.quantity || 0) * (product.unit_price || 0));
    }, 0);
  }, [products]);

  const lowStockCount = useMemo(() => {
    return products.filter(p => (p.quantity || 0) < (p.min_stock || 10)).length;
  }, [products]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredProducts.slice(start, end);
  }, [filteredProducts, currentPage]);

  const handleCreate = () => {
    setCrudMode('create');
    setSelectedProduct(null);
    setCrudVisible(true);
  };

  const handleEdit = (product: Product) => {
    setCrudMode('edit');
    setSelectedProduct(product);
    setCrudVisible(true);
  };

  const handleView = (product: Product) => {
    setCrudMode('view');
    setSelectedProduct(product);
    setCrudVisible(true);
  };

const handleDelete = (productId: number) => {
  Alert.alert(
    'Delete Product',
    'Are you sure you want to delete this product?',
    [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          try {
            // Delete via API
            await ProductService.deleteProduct(productId);
            
            // Update local state
            const updatedProducts = products.filter(p => p.id !== productId);
            setProducts(updatedProducts);
            
            // Update cache
            await StorageService.saveProducts(updatedProducts);
            
            Alert.alert('Success', 'Product deleted successfully');
          } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to delete product');
          }
        }
      },
    ]
  );
};

// Helper to map category name to ID
const getCategoryId = (categoryName: string): number => {
  const categoryMap: Record<string, number> = {
    'Beverages': 1,
    'Snacks': 2,
    'Meals': 3,
    'Desserts': 4,
    'Supplies': 5,
    'Others': 6,
  };
  return categoryMap[categoryName] || 6;
};

const handleSave = async (productData: Product) => {
  try {
    // Get category_id from category name
    const categoryId = getCategoryId(
      typeof productData.category === 'string' 
        ? productData.category 
        : (productData.category as any)?.name || 'Others'
    );

    const apiData = {
      name: productData.name,
      category_id: categoryId,  // Send category_id instead of category
      quantity: productData.quantity,
      unit: productData.unit,
      unit_price: productData.unit_price,
      max_stock: productData.max_stock,
      min_stock: productData.min_stock,
      description: productData.description,
    };

    if (crudMode === 'create') {
      const newProduct = await ProductService.createProduct(apiData);
      setProducts(prev => [newProduct, ...prev]);
      await StorageService.saveProducts([newProduct, ...products]);
      Alert.alert('Success', 'Product added successfully');
    } else if (crudMode === 'edit') {
      const updatedProduct = await ProductService.updateProduct(productData.id, apiData);
      setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
      await StorageService.saveProducts(products.map(p => p.id === updatedProduct.id ? updatedProduct : p));
      Alert.alert('Success', 'Product updated successfully');
    }
    
    setCrudVisible(false);
  } catch (error: any) {
    Alert.alert('Error', error.message || 'Failed to save product');
  }
};

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProducts();
    setRefreshing(false);
  }, []);

const renderProduct = ({ item }: { item: Product }) => {
  const quantity = item.quantity || 0;
  const unitPrice = item.unit_price || 0;
  const maxStock = item.max_stock || 100;
  const minStock = item.min_stock || 10;
  const statusColor = getStatusColor(quantity, minStock, maxStock);
  const statusText = getStatusText(quantity, minStock, maxStock);
  const stockPercentage = maxStock > 0 ? (quantity / maxStock) * 100 : 0;
  const categoryName = typeof item.category === 'object' 
    ? (item.category as any)?.name || 'Uncategorized'
    : item.category || 'Uncategorized'; 

    return (
      <TouchableOpacity 
        style={styles.productCard}
        onPress={() => handleView(item)}
        activeOpacity={0.7}
      >
        <View style={styles.productHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.productName} numberOfLines={1}>{item.name || 'Unknown'}</Text>
            <Text style={styles.productCategory}>{categoryName}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
          </View>
        </View>
        
        <View style={styles.stockBar}>
          <View style={[styles.stockBarFill, { width: Math.min(stockPercentage, 100) + '%' as any, backgroundColor: statusColor }]} />
        </View>

        <View style={styles.productDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Qty: {quantity} {item.unit || 'pcs'}</Text>
            <Text style={styles.detailValue}>₱{formatNumber(unitPrice)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Value:</Text>
            <Text style={styles.detailValue}>₱{formatNumber(quantity * unitPrice)}</Text>
          </View>
        </View>
        
        <View style={styles.productActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleEdit(item)}>
            <Text style={styles.actionBtnText}>📝 Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleView(item)}>
            <Text style={styles.actionBtnText}>👁️ View</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDelete(item.id)}>
            <Text style={[styles.actionBtnText, { color: '#dc2626' }]}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <MainLayout title="Products">
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2d5f3f" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Products">
      <View style={styles.content}>
        <View style={styles.topBar}>
          <Text style={styles.productCount}>{products.length} items</Text>
          <TouchableOpacity style={styles.addBtn} onPress={handleCreate}>
            <Text style={styles.addBtnText}>➕ Add Product</Text>
          </TouchableOpacity>
        </View>

        {products.length > 0 && (
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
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

        {products.length > 0 && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statEmoji}>📦</Text>
              <Text style={styles.statValue}>{products.length}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statEmoji}>💰</Text>
              <Text style={styles.statValue}>₱{formatNumber(totalValue)}</Text>
              <Text style={styles.statLabel}>Total Value</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statEmoji}>⚠️</Text>
              <Text style={[styles.statValue, { color: lowStockCount > 0 ? '#ef4444' : '#10b981' }]}>
                {lowStockCount}
              </Text>
              <Text style={styles.statLabel}>Low Stock</Text>
            </View>
          </View>
        )}

<FlatList<Product>
  data={paginatedProducts}
  renderItem={renderProduct}
  keyExtractor={(item) => item.id.toString()}
  contentContainerStyle={styles.listContent}
  showsVerticalScrollIndicator={false}
  refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
  ListEmptyComponent={
    <View style={styles.emptyState}>
      <Text style={styles.emptyEmoji}>📦</Text>
      <Text style={styles.emptyTitle}>No Products Yet</Text>
      <Text style={styles.emptyText}>Click "Add Product" to start building your inventory</Text>
      <TouchableOpacity style={styles.emptyAddBtn} onPress={handleCreate}>
        <Text style={styles.emptyAddBtnText}>➕ Add Your First Product</Text>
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

      <ProductsCRUD
        visible={crudVisible}
        mode={crudMode}
        product={selectedProduct}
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
  productCount: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  addBtn: { backgroundColor: '#2d5f3f', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
    borderRadius: 12, paddingHorizontal: 12, marginBottom: 16, borderWidth: 1, borderColor: '#e5e7eb',
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1f2937' },
  clearBtn: { fontSize: 18, color: '#9ca3af', padding: 4 },
  statsRow: {
    flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#ffffff',
    borderRadius: 12, padding: 16, marginBottom: 16,
  },
  statItem: { alignItems: 'center' },
  statEmoji: { fontSize: 24, marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '700', color: '#1f2937' },
  statLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  listContent: { paddingBottom: 20, flexGrow: 1 },
  productCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, marginBottom: 12 },
  productHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  productName: { fontSize: 16, fontWeight: '700', color: '#1f2937', marginBottom: 2 },
  productCategory: { fontSize: 12, color: '#6b7280' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: '600' },
  stockBar: { height: 6, backgroundColor: '#f3f4f6', borderRadius: 3, marginBottom: 12, overflow: 'hidden' },
  stockBarFill: { height: '100%', borderRadius: 3 },
  productDetails: { marginBottom: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  detailLabel: { fontSize: 13, color: '#6b7280' },
  detailValue: { fontSize: 13, fontWeight: '600', color: '#1f2937' },
  productActions: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 12 },
  actionBtn: { flex: 1, backgroundColor: '#f3f4f6', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  deleteBtn: { backgroundColor: '#fee2e2', flex: 0.5 },
  actionBtnText: { fontSize: 12, fontWeight: '600', color: '#374151' },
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

export default ProductsScreen;