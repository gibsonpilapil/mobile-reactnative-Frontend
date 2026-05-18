import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { Product } from '../types/product';
import { DashboardData, StockStatus, CategoryDistribution, Transaction } from '../types/dashboard';
import { StorageService } from '../services/storage';
import { ProductService } from '../services/product';
import { TransactionService } from '../services/transaction';
import { 
  formatNumber, 
  formatTime, 
  formatCurrency,
  getCategoryName,
} from '../utils/helpers';
import MainLayout from '../components/MainLayout';

type DashboardScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

const { width } = Dimensions.get('window');

const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<DashboardScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    totalItems: 0,
    totalValue: 0,
    lowStockItems: 0,
    todayTransactions: 0,
    stockStatus: {
      in_stock: 0,
      low_stock: 0,
      out_of_stock: 0,
    },
    categories: [],
    recentTransactions: [],
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
      animateIn();
    }, [])
  );

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(50);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  };

const loadDashboardData = async () => {
  try {
    setIsLoading(true);
    
    // Load products
    let products: Product[] = [];
    try {
      products = await ProductService.getProducts();
      await StorageService.saveProducts(products);
    } catch (error) {
      products = await StorageService.getProducts();
    }
    
    // Load transactions from API - FIX HERE
    let transactions: any[] = [];
    try {
      const response = await TransactionService.getTransactions();
      // API might return { data: [...] } or just [...]
      transactions = Array.isArray(response) ? response : (response as any)?.data || [];
      await StorageService.saveTransactions(transactions);
    } catch (error) {
      const stored = await StorageService.getTransactions();
      transactions = Array.isArray(stored) ? stored : [];
    }

    // Make sure transactions is an array before passing
    if (!Array.isArray(transactions)) {
      transactions = [];
    }

    const data = calculateDashboardMetrics(products, transactions);
    setDashboardData(data);
  } catch (error) {
    console.error('Error loading dashboard data:', error);
  } finally {
    setIsLoading(false);
    setRefreshing(false);
  }
};
const calculateDashboardMetrics = (products: Product[], transactions: any[]): DashboardData => {
  // Ensure transactions is an array
  const txns = Array.isArray(transactions) ? transactions : [];
  
  const totalItems = products.length;

  const totalValue = products.reduce((total, product) => {
    return total + ((product.quantity || 0) * (product.unit_price || 0));
  }, 0);

  const lowStockItems = products.filter(p => {
    const threshold = p.min_stock || 10;
    return (p.quantity || 0) < threshold;
  }).length;

  const stockStatus: StockStatus = {
    in_stock: products.filter(p => {
      const threshold = p.min_stock || 10;
      return (p.quantity || 0) >= threshold;
    }).length,
    low_stock: products.filter(p => {
      const threshold = p.min_stock || 10;
      return (p.quantity || 0) > 0 && (p.quantity || 0) < threshold;
    }).length,
    out_of_stock: products.filter(p => (p.quantity || 0) === 0).length,
  };

  const categoryMap = new Map<string, number>();
  products.forEach(product => {
    const catName = getCategoryName(product.category);
    const count = categoryMap.get(catName) || 0;
    categoryMap.set(catName, count + 1);
  });
  
  const categories: CategoryDistribution[] = Array.from(categoryMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTransactions = txns.filter(t => {
    if (!t.created_at) return false;
    const transactionDate = new Date(t.created_at);
    return transactionDate >= today;
  }).length;

  const recentTransactions = txns
    .filter(t => t.created_at)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);

  return {
    totalItems,
    totalValue,
    lowStockItems,
    todayTransactions,
    stockStatus,
    categories,
    recentTransactions,
  };
};

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData();
  }, []);

  const getTransactionIcon = (type: string): string => {
    return type === 'stock_in' ? '📥' : '📤';
  };

  const getTransactionColor = (type: string): string => {
    return type === 'stock_in' ? '#10b981' : '#ef4444';
  };

  const hasProducts = dashboardData.totalItems > 0;
  const hasTransactions = dashboardData.recentTransactions.length > 0;

  if (isLoading && !refreshing) {
    return (
      <MainLayout title="Dashboard">
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2d5f3f" />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Dashboard">
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
{/* Quick Stats */}
<Animated.View style={[styles.section, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
  <Text style={styles.sectionTitle}>📊 Quick Statistics</Text>
  <View style={styles.statsGrid}>
    <TouchableOpacity 
      style={[styles.statCard, styles.statPrimary]} 
      onPress={() => navigation.navigate('Products')}
    >
      <Text style={styles.statIcon}>📦</Text>
      <Text style={styles.statValue}>{dashboardData.totalItems}</Text>
      <Text style={styles.statLabel}>Total Products</Text>
    </TouchableOpacity>
    <View style={[styles.statCard, styles.statSuccess]}>
      <Text style={styles.statIcon}>💰</Text>
      <Text style={styles.statValue}>{formatCurrency(dashboardData.totalValue)}</Text>
      <Text style={styles.statLabel}>Total Value</Text>
    </View>
    <TouchableOpacity 
      style={[styles.statCard, styles.statWarning]} 
      onPress={() => navigation.navigate('Products')}
    >
      <Text style={styles.statIcon}>⚠️</Text>
      <Text style={[styles.statValue, { color: dashboardData.lowStockItems > 0 ? '#ef4444' : '#10b981' }]}>
        {dashboardData.lowStockItems}
      </Text>
      <Text style={styles.statLabel}>Low Stock Items</Text>
    </TouchableOpacity>
    <TouchableOpacity 
      style={[styles.statCard, styles.statInfo]} 
      onPress={() => navigation.navigate('Transactions')}
    >
      <Text style={styles.statIcon}>📥</Text>
      <Text style={styles.statValue}>{dashboardData.todayTransactions}</Text>
      <Text style={styles.statLabel}>Today's Trans.</Text>
    </TouchableOpacity>
  </View>
</Animated.View>

        {/* Stock Status */}
        {hasProducts && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📈 Stock Status</Text>
            <View style={styles.stockStatusCard}>
              {(['in_stock', 'low_stock', 'out_of_stock'] as const).map((key) => {
                const value = dashboardData.stockStatus[key];
                const percentage = dashboardData.totalItems > 0 ? (value / dashboardData.totalItems) * 100 : 0;
                const barColor = key === 'in_stock' ? '#10b981' : key === 'low_stock' ? '#f59e0b' : '#ef4444';
                const label = key === 'in_stock' ? '✅ In Stock' : key === 'low_stock' ? '⚠️ Low Stock' : '❌ Out of Stock';
                
                return (
                  <View key={key} style={styles.stockStatusItem}>
                    <View style={styles.stockStatusHeader}>
                      <Text style={styles.stockStatusLabel}>{label}</Text>
                      <Text style={styles.stockStatusValue}>{value}</Text>
                    </View>
                    <View style={styles.progressBar}>
                      <View style={[styles.progressFill, { width: percentage + '%' as any, backgroundColor: barColor }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Categories */}
        {dashboardData.categories.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📊 Categories</Text>
            <View style={styles.categoriesGrid}>
              {dashboardData.categories.map((category, index) => (
                <View key={index} style={styles.categoryCard}>
                  <View style={styles.categoryHeader}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <Text style={styles.categoryCount}>{category.count}</Text>
                  </View>
                  <View style={styles.categoryBar}>
                    <View style={[styles.categoryBarFill, { width: Math.min((category.count / Math.max(...dashboardData.categories.map(c => c.count), 1)) * 100, 100) + '%' as any }]} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Recent Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🔄 Recent Transactions</Text>
          {!hasTransactions ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyText}>No transactions yet</Text>
            </View>
          ) : (
            dashboardData.recentTransactions.map((transaction) => (
              <View key={transaction.id} style={styles.transactionItem}>
                <View style={[styles.transactionIcon, { backgroundColor: getTransactionColor(transaction.type) + '20' }]}>
                  <Text>{getTransactionIcon(transaction.type)}</Text>
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionProduct}>{transaction.product?.name || 'Unknown'}</Text>
                  <Text style={styles.transactionMeta}>
                    {transaction.type === 'stock_in' ? '+' : '-'}{Math.abs(transaction.quantity)} {transaction.product?.unit || 'pcs'}
                  </Text>
                </View>
                <Text style={styles.transactionTime}>{formatTime(transaction.created_at)}</Text>
              </View>
            ))
          )}
        </View>

{/* Quick Actions */}
<View style={styles.section}>
  <Text style={styles.sectionTitle}>⚡ Quick Actions</Text>
  <View style={styles.quickActions}>
    <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('ProductCreate')}>
      <Text style={styles.actionIcon}>➕</Text>
      <Text style={styles.actionTitle}>Add Product</Text>
      <Text style={styles.actionDesc}>Create new item</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('Products')}>
      <Text style={styles.actionIcon}>📦</Text>
      <Text style={styles.actionTitle}>Products</Text>
      <Text style={styles.actionDesc}>{dashboardData.totalItems} items</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('Transactions')}>
      <Text style={styles.actionIcon}>📥</Text>
      <Text style={styles.actionTitle}>Transactions</Text>
      <Text style={styles.actionDesc}>{dashboardData.todayTransactions} today</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.actionCard} onPress={() => navigation.navigate('Reports')}>
      <Text style={styles.actionIcon}>📊</Text>
      <Text style={styles.actionTitle}>Reports</Text>
      <Text style={styles.actionDesc}>View analytics</Text>
    </TouchableOpacity>
  </View>
</View>
      </ScrollView>
    </MainLayout>
  );
};
const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
  },
  liveBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 12,
  },
  statCard: {
    width: (width - 44) / 2,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statPrimary: {
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  statSuccess: {
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  statWarning: {
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  statInfo: {
    borderLeftWidth: 4,
    borderLeftColor: '#06b6d4',
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  statChange: {
    fontSize: 11,
    color: '#6b7280',
  },
  statChangePositive: {
    fontSize: 11,
    color: '#10b981',
  },
  statChangeNegative: {
    fontSize: 11,
    color: '#ef4444',
  },
  stockStatusCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  stockStatusItem: {
    marginBottom: 20,
  },
  stockStatusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  stockStatusLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  stockStatusDescription: {
    fontSize: 12,
    color: '#9ca3af',
  },
  stockStatusRight: {
    alignItems: 'flex-end',
  },
  stockStatusValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
  },
  stockStatusPercentage: {
    fontSize: 12,
    color: '#6b7280',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  categoriesGrid: {
    gap: 12,
  },
  categoryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  categoryCount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2d5f3f',
  },
  categoryBar: {
    height: 6,
    backgroundColor: '#f3f4f6',
    borderRadius: 3,
    marginBottom: 6,
    overflow: 'hidden',
  },
  categoryBarFill: {
    height: '100%',
    backgroundColor: '#2d5f3f',
    borderRadius: 3,
  },
  categoryPercentage: {
    fontSize: 11,
    color: '#9ca3af',
  },
  emptyState: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  emptyActionBtn: {
    backgroundColor: '#2d5f3f',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyActionBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
    transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionItem: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  transactionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionIconText: {
    fontSize: 18,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  transactionProduct: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
    marginRight: 8,
  },
  transactionTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  transactionTypeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  transactionMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  transactionQuantity: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  transactionTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  transactionNotes: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  viewAllLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2d5f3f',
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: (width - 56) / 2,
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  actionDesc: {
    fontSize: 12,
    color: '#6b7280',
  },
});

export default DashboardScreen;