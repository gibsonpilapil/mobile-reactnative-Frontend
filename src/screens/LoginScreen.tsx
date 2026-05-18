import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { AuthService } from '../services/auth';

type LoginScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;

interface AlertState {
  message: string;
  type: 'success' | 'error';
}

const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [alert, setAlert] = useState<AlertState | null>(null);

  const scaleValue = new Animated.Value(1);

  const animateButton = (): void => {
    Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const validateForm = (): boolean => {
    if (!email || !password) {
      setAlert({ message: 'Please fill in all required fields', type: 'error' });
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setAlert({ message: 'Please enter a valid email address', type: 'error' });
      return false;
    }

    if (password.length < 6) {
      setAlert({ message: 'Password must be at least 6 characters', type: 'error' });
      return false;
    }

    return true;
  };

  const handleSubmit = async (): Promise<void> => {
    animateButton();
    
    if (!validateForm()) return;

    setLoading(true);
    setAlert(null);

    try {
      const { user } = await AuthService.login({
        email,
        password,
      });
      
      setAlert({ message: `Welcome, ${user.name}!`, type: 'success' });
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Dashboard' }],
        });
      }, 1500);
    } catch (error: any) {
      setAlert({ 
        message: error.message || 'An error occurred. Please try again.', 
        type: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerSection}>
          <View style={styles.logoContainer}>
            <Text style={styles.storeIcon}>🏪</Text>
          </View>
          <Text style={styles.brandTitle}>SCHOOL CANTEEN</Text>
          <Text style={styles.brandSubtitle}>Inventory Management System</Text>
          <Text style={styles.footerText}>Surigao Del Norte State University</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Welcome Back</Text>

          {alert && (
            <View style={[
              styles.alert,
              alert.type === 'success' ? styles.alertSuccess : styles.alertError
            ]}>
              <Text style={styles.alertIcon}>
                {alert.type === 'success' ? '✓' : '⚠️'}
              </Text>
              <Text style={styles.alertMessage}>{alert.message}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.formLabel}>Email Address</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>📧</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter your email"
                placeholderTextColor="#9ca3af"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.formLabel}>Password</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>🔒</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter your password"
                placeholderTextColor="#9ca3af"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          <Animated.View style={[styles.buttonContainer, { transform: [{ scale: scaleValue }] }]}>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <View style={styles.loadingContent}>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={styles.buttonText}>Signing in...</Text>
                </View>
              ) : (
                <Text style={styles.buttonText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#7fb89a',
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  logoContainer: {
    marginBottom: 20,
  },
  storeIcon: {
    fontSize: 80,
    marginBottom: 10,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2d5f3f',
    marginBottom: 8,
    letterSpacing: 1,
  },
  brandSubtitle: {
    fontSize: 14,
    color: '#2d5f3f',
    fontWeight: '500',
    marginBottom: 20,
  },
  footerText: {
    color: '#2d5f3f',
    fontSize: 12,
    opacity: 0.8,
  },
  formContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 24,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -20,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2d5f3f',
    marginBottom: 24,
    textAlign: 'center',
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  alertSuccess: {
    backgroundColor: '#10b981',
  },
  alertError: {
    backgroundColor: '#ef4444',
  },
  alertIcon: {
    fontSize: 18,
    color: '#fff',
    marginRight: 12,
  },
  alertMessage: {
    flex: 1,
    fontSize: 14,
    color: '#fff',
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 20,
  },
  formLabel: {
    marginBottom: 8,
    fontWeight: '600',
    color: '#374151',
    fontSize: 14,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  formInput: {
    flex: 1,
    fontSize: 15,
    color: '#1f2937',
    paddingVertical: 12,
  },
  buttonContainer: {
    marginTop: 10,
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: '#2d5f3f',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default LoginScreen;