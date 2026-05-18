import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { AuthService } from '../services/auth';
import MainLayout from '../components/MainLayout';

type ReportsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Reports'>;

const { width } = Dimensions.get('window');

interface TopProduct {
  id: number;
  product_id: number;
  product?: {
    id: number;
    name: string;
    category?: {
      id: number;
      name: string;
    };
  };
  total_sold: number;
  revenue: number;
  transaction_count: number;
}

interface DetailedSale {
  product_id: number;
  product?: {
    id: number;
    name: string;
    category?: {
      id: number;
      name: string;
    };
  };
  total_sold: number;
  transaction_count: number;
  revenue: number;
}

const ReportsScreen: React.FC = () => {
  const navigation = useNavigation<ReportsScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('daily');
  const [totalRevenue, setTotalRevenue] = useState<number>(0);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [detailedSales, setDetailedSales] = useState<DetailedSale[]>([]);

  const periods = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
  ];

  useEffect(() => {
    loadReportData();
  }, [selectedPeriod]);

  const loadReportData = async () => {
    try {
      setIsLoading(true);
      
      interface ReportResponse {
        totalRevenue: number;
        topProducts: TopProduct[];
        detailedSales: DetailedSale[];
      }
      
      const data = await AuthService.apiRequest<ReportResponse>(`/reports?period=${selectedPeriod}`);
      
      setTotalRevenue(data.totalRevenue || 0);
      setTopProducts(data.topProducts || []);
      setDetailedSales(data.detailedSales || []);
    } catch (error) {
      console.log('Error loading reports:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadReportData();
  }, [selectedPeriod]);

  const formatNumber = (num: number): string => {
    if (!num) return '0.00';
    return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const formatCurrency = (amount: number): string => {
    return `₱${formatNumber(amount)}`;
  };

  if (isLoading && !refreshing) {
    return (
      <MainLayout title="Reports">
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2d5f3f" />
          <Text style={styles.loadingText}>Loading reports...</Text>
        </View>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Reports">
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Period Selector */}
        <View style={styles.periodSelector}>
          {periods.map((period) => (
            <TouchableOpacity
              key={period.value}
              style={[
                styles.periodBtn,
                selectedPeriod === period.value && styles.periodBtnActive,
              ]}
              onPress={() => setSelectedPeriod(period.value)}
            >
              <Text style={[
                styles.periodBtnText,
                selectedPeriod === period.value && styles.periodBtnTextActive,
              ]}>
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Total Revenue Card */}
        <View style={styles.section}>
          <View style={styles.revenueCard}>
            <Text style={styles.revenueLabel}>💰 Total Revenue</Text>
            <Text style={styles.revenueAmount}>{formatCurrency(totalRevenue)}</Text>
            <Text style={styles.revenuePeriod}>
              {selectedPeriod.charAt(0).toUpperCase() + selectedPeriod.slice(1)} Sales
            </Text>
          </View>
        </View>

        {/* Top 5 Products */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏆 Top Products</Text>
          {topProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📊</Text>
              <Text style={styles.emptyText}>No sales data yet</Text>
            </View>
          ) : (
            <View style={styles.topProductsList}>
 {topProducts.slice(0, 5).map((item, index) => {
  const rankStyle = index === 0 ? styles.rank1 : index === 1 ? styles.rank2 : index === 2 ? styles.rank3 : styles.rankOther;
  
  return (
    <View key={item.product_id || index} style={styles.topProductItem}>
      <View style={[styles.rankBadge, rankStyle]}>
        <Text style={styles.rankText}>{index + 1}</Text>
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>
          {item.product?.name || 'Unknown'}
        </Text>
        <Text style={styles.productCategory}>
          {item.product?.category?.name || 'N/A'}
        </Text>
      </View>
      <View style={styles.productStats}>
        <Text style={styles.productSold}>{item.total_sold} sold</Text>
        <Text style={styles.productRevenue}>{formatCurrency(item.revenue)}</Text>
      </View>
    </View>
  );
})}
            </View>
          )}
        </View>

        {/* Detailed Sales Table */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 Detailed Sales Report</Text>
          {detailedSales.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyText}>No detailed data available</Text>
            </View>
          ) : (
            <View style={styles.tableCard}>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Product</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1 }]}>Sold</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1 }]}>Orders</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 1.5 }]}>Revenue</Text>
              </View>
              
              {/* Table Rows */}
              {detailedSales.map((item, index) => (
                <View key={item.product_id || index} style={[styles.tableRow, index % 2 === 0 && styles.tableRowAlt]}>
                  <View style={{ flex: 2 }}>
                    <Text style={styles.tableCellText} numberOfLines={1}>{item.product?.name || 'N/A'}</Text>
                    <Text style={styles.tableCellSub}>{item.product?.category?.name || 'N/A'}</Text>
                  </View>
                  <Text style={[styles.tableCellText, { flex: 1 }]}>{item.total_sold}</Text>
                  <Text style={[styles.tableCellText, { flex: 1 }]}>{item.transaction_count}</Text>
                  <Text style={[styles.tableCellText, styles.tableCellRevenue, { flex: 1.5 }]}>{formatCurrency(item.revenue)}</Text>
                </View>
              ))}
            </View>
          )}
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
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  periodBtnActive: {
    backgroundColor: '#2d5f3f',
  },
  periodBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  periodBtnTextActive: {
    color: '#ffffff',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 14,
  },
  revenueCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 2,
    borderColor: '#2d5f3f20',
  },
  revenueLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  revenueAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#2d5f3f',
    marginBottom: 4,
  },
  revenuePeriod: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  topProductsList: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  topProductItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  rank1: { backgroundColor: '#fbbf24' },
  rank2: { backgroundColor: '#9ca3af' },
  rank3: { backgroundColor: '#d97706' },
  rankOther: { backgroundColor: '#2d5f3f' },
  rankText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  productInfo: {
    flex: 1,
    marginRight: 8,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  productCategory: {
    fontSize: 11,
    color: '#6b7280',
  },
  productStats: {
    alignItems: 'flex-end',
  },
  productSold: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  productRevenue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2d5f3f',
    marginTop: 2,
  },
  emptyState: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
  },
  tableCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 2,
    borderBottomColor: '#e5e7eb',
  },
  tableHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  tableRowAlt: {
    backgroundColor: '#f9fafb',
  },
  tableCell: {
    fontSize: 13,
  },
  tableCellText: {
    fontSize: 13,
    color: '#1f2937',
    fontWeight: '500',
  },
  tableCellSub: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 1,
  },
  tableCellRevenue: {
    fontWeight: '700',
    color: '#2d5f3f',
  },
});

export default ReportsScreen;