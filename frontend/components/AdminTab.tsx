import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';

const API_URL = Constants.expoConfig?.extra?.EXPO_BACKEND_URL || process.env.EXPO_PUBLIC_API_URL || '';

interface Booking {
  _id: string;
  user_nome: string;
  user_email: string;
  class_nome: string;
  class_dia: string;
  class_hora: string;
}

interface Class {
  _id: string;
  nome: string;
  dia_semana: string;
  hora: string;
  limite: number;
  tipo: string;
}

export default function AdminTab() {
  const [activeTab, setActiveTab] = useState<'reservas' | 'aulas'>('reservas');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    dia_semana: 'Segunda',
    hora: '',
    limite: '',
    tipo: '',
  });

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

      if (!response.ok) {
        if (response.status === 403) {
          Alert.alert('Erro', 'Acesso negado - apenas administradores');
        } else {
          throw new Error('Erro ao carregar reservas');
        }
        return;
      }

      const data = await response.json();
      setBookings(data);
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleExport = () => {
    Alert.alert(
      'Exportar Dados',
      `Total de reservas: ${bookings.length}\n\nEm breve: funcionalidade de exportação para CSV/Excel.`,
      [{ text: 'OK' }]
    );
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

  // Group bookings by class
  const groupedBookings: Record<string, Booking[]> = {};
  bookings.forEach((booking) => {
    const key = `${booking.class_dia} - ${booking.class_hora} - ${booking.class_nome}`;
    if (!groupedBookings[key]) {
      groupedBookings[key] = [];
    }
    groupedBookings[key].push(booking);
  });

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
        <Text style={styles.title}>PAINEL ADMIN</Text>
        <Text style={styles.statsText}>
          Total de Reservas: {bookings.length}
        </Text>
      </View>

      <View style={styles.content}>
        <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
          <Text style={styles.exportButtonText}>Exportar Dados</Text>
        </TouchableOpacity>

        {Object.keys(groupedBookings).length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Sem reservas registadas</Text>
          </View>
        ) : (
          Object.entries(groupedBookings).map(([classKey, classBookings]) => (
            <View key={classKey} style={styles.classSection}>
              <Text style={styles.classTitle}>{classKey}</Text>
              <Text style={styles.classCount}>
                {classBookings.length} reserva(s)
              </Text>
              {classBookings.map((booking) => (
                <View key={booking._id} style={styles.bookingCard}>
                  <Text style={styles.userName}>{booking.user_nome}</Text>
                  <Text style={styles.userEmail}>{booking.user_email}</Text>
                </View>
              ))}
            </View>
          ))
        )}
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
    borderBottomWidth: 2,
    borderBottomColor: '#FFD700',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
    marginBottom: 8,
  },
  statsText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
  },
  content: {
    padding: 16,
  },
  exportButton: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  exportButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
  classSection: {
    marginBottom: 24,
  },
  classTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
  },
  classCount: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  bookingCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#888',
  },
});