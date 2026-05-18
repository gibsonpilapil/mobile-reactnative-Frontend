import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
} from 'react-native';
import Header from './Header';
import MobileNavigation from './MobileNavigation';
import { AuthService } from '../services/auth';
import { User } from '../types/user';

interface MainLayoutProps {
  children: React.ReactNode;
  title?: string;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, title }) => {
  const [menuVisible, setMenuVisible] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    const user = await AuthService.getCurrentUser();
    setCurrentUser(user);
  };

  const userInfo = {
    name: currentUser?.name || 'User',
    role: currentUser?.role || 'Staff',
    avatar: currentUser?.avatar,
  };

  return (
    <View style={styles.container}>
      <Header
        onMenuPress={() => setMenuVisible(true)}
        title={title}
      />

      <MobileNavigation
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        userInfo={userInfo}
      />

      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
  },
});

export default MainLayout;  