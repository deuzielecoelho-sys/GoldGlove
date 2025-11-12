import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';

const API_URL = Constants.expoConfig?.extra?.EXPO_BACKEND_URL || process.env.EXPO_PUBLIC_API_URL || '';

interface Booking {
  _id: string;
  created_at: string;
  class_dia: string;
}

export default function DashboardTab() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/bookings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setBookings(data);
      }
    } catch (error) {
      console.log('Erro ao carregar reservas:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadBookings();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  // Calcular estatísticas
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  
  const thisMonth = today.getMonth();
  const thisYear = today.getFullYear();

  const todayBookings = bookings.filter(b => {
    const bookingDate = new Date(b.created_at).toISOString().split('T')[0];
    return bookingDate === todayStr;
  }).length;

  const monthBookings = bookings.filter(b => {
    const bookingDate = new Date(b.created_at);
    return bookingDate.getMonth() === thisMonth && bookingDate.getFullYear() === thisYear;
  }).length;

  const totalBookings = bookings.length;

  // Reservas por dia da semana
  const dayCount: Record<string, number> = {};
  bookings.forEach(b => {
    const day = b.class_dia;
    dayCount[day] = (dayCount[day] || 0) + 1;
  });

  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const dayStats = days.map(day => ({
    day,
    count: dayCount[day] || 0,
  }));

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#FFD700"
        />
      }
    >
      <View style={styles.header}>
        <Ionicons name="stats-chart" size={40} color="#FFD700" />
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.subtitle}>Estatísticas de Reservas</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Ionicons name="today-outline" size={32} color="#FFD700" />
          <Text style={styles.statNumber}>{todayBookings}</Text>
          <Text style={styles.statLabel}>Hoje</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="calendar-outline" size={32} color="#FFD700" />
          <Text style={styles.statNumber}>{monthBookings}</Text>
          <Text style={styles.statLabel}>Este Mês</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons name="trending-up-outline" size={32} color="#FFD700" />
          <Text style={styles.statNumber}>{totalBookings}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reservas por Dia da Semana</Text>
        {dayStats.map((stat) => (
          <View key={stat.day} style={styles.dayRow}>
            <Text style={styles.dayName}>{stat.day}</Text>
            <View style={styles.barContainer}>
              <View
                style={[
                  styles.bar,
                  {
                    width: `${Math.max(5, (stat.count / Math.max(...dayStats.map(d => d.count))) * 100)}%`,
                  },
                ]}
              />
              <Text style={styles.barLabel}>{stat.count}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.infoBox}>
        <Ionicons name="information-circle-outline" size={20} color="#FFD700" />
        <Text style={styles.infoText}>
          Estatísticas atualizadas em tempo real
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  header: {
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#FFD700',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  section: {
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 16,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dayName: {
    fontSize: 14,
    color: '#fff',
    width: 80,
  },
  barContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bar: {
    height: 24,
    backgroundColor: '#FFD700',
    borderRadius: 4,
    minWidth: 4,
  },
  barLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFD700',
    marginLeft: 8,
  },
  infoBox: {
    margin: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#888',
  },
});
