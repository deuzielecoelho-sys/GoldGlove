import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface TabBarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  userRole: string;
  onLogout: () => void;
}

export default function TabBar({
  activeTab,
  onTabChange,
  userRole,
  onLogout,
}: TabBarProps) {
  const handleLogout = () => {
    Alert.alert(
      'Terminar Sessão',
      'Tem a certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sair', onPress: onLogout, style: 'destructive' },
      ]
    );
  };

  const tabs = [
    { id: 'agenda', label: 'Agenda', icon: 'calendar-outline' },
    { id: 'reservas', label: 'Minhas', icon: 'list-outline' },
    { id: 'contacto', label: 'Contacto', icon: 'mail-outline' },
  ];

  if (userRole === 'admin') {
    tabs.push({ id: 'admin', label: 'Admin', icon: 'shield-outline' });
  }

  tabs.push({ id: 'logout', label: 'Sair', icon: 'log-out-outline' });

  return (
    <View style={styles.container}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={styles.tab}
          onPress={() => {
            if (tab.id === 'logout') {
              handleLogout();
            } else {
              onTabChange(tab.id);
            }
          }}
        >
          <Ionicons
            name={tab.icon as any}
            size={24}
            color={activeTab === tab.id ? '#FFD700' : '#888'}
          />
          <Text
            style={[
              styles.label,
              activeTab === tab.id && styles.activeLabel,
            ]}
          >
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#FFD700',
    paddingBottom: 8,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  label: {
    fontSize: 10,
    color: '#888',
    marginTop: 4,
  },
  activeLabel: {
    color: '#FFD700',
  },
});