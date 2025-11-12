import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import AgendaTab from '../components/AgendaTab';
import ReservasTab from '../components/ReservasTab';
import ContactoTab from '../components/ContactoTab';
import AdminTab from '../components/AdminTab';
import TabBar from '../components/TabBar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { router } from 'expo-router';

export default function HomeScreen() {
  const [activeTab, setActiveTab] = useState('agenda');
  const [userRole, setUserRole] = useState('aluno');

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const userStr = await AsyncStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      setUserRole(user.role || 'aluno');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.clear();
    router.replace('/');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'agenda':
        return <AgendaTab />;
      case 'reservas':
        return <ReservasTab />;
      case 'contacto':
        return <ContactoTab />;
      case 'admin':
        return <AdminTab />;
      default:
        return <AgendaTab />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>{renderContent()}</View>
      <TabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        userRole={userRole}
        onLogout={handleLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
  },
});