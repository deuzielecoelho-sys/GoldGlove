import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.EXPO_BACKEND_URL || process.env.EXPO_PUBLIC_API_URL || '';

interface Class {
  _id: string;
  nome: string;
  hora: string;
  limite: number;
  vagas_disponiveis: number;
  reservado: boolean;
}

export default function AgendaTab() {
  const [classes, setClasses] = useState<Record<string, Class[]>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/classes`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Erro ao carregar aulas');

      const data = await response.json();
      setClasses(data);
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleBooking = async (classId: string, isBooked: boolean) => {
    try {
      const token = await AsyncStorage.getItem('token');

      if (isBooked) {
        const response = await fetch(`${API_URL}/api/bookings/${classId}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) throw new Error('Erro ao cancelar reserva');

        Alert.alert('Sucesso', 'Reserva cancelada!');
      } else {
        const response = await fetch(`${API_URL}/api/bookings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ class_id: classId }),
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.detail || 'Erro ao reservar');

        Alert.alert('Sucesso', 'Reserva criada!');
      }

      loadClasses();
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadClasses();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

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
        <Text style={styles.title}>AGENDA SEMANAL</Text>
        <Text style={styles.subtitle}>Gold Glove</Text>
      </View>

      {days.map((day) => (
        <View key={day} style={styles.daySection}>
          <Text style={styles.dayTitle}>{day}</Text>
          {classes[day] && classes[day].length > 0 ? (
            classes[day].map((classItem) => (
              <View key={classItem._id} style={styles.classCard}>
                <View style={styles.classInfo}>
                  <Text style={styles.className}>{classItem.nome}</Text>
                  <Text style={styles.classTime}>{classItem.hora}</Text>
                  <Text
                    style={[
                      styles.classSpots,
                      classItem.vagas_disponiveis === 0 && styles.fullClass,
                    ]}
                  >
                    {classItem.vagas_disponiveis} vagas disponíveis
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.bookButton,
                    classItem.reservado && styles.cancelButton,
                    classItem.vagas_disponiveis === 0 &&
                      !classItem.reservado &&
                      styles.disabledButton,
                  ]}
                  onPress={() =>
                    handleBooking(classItem._id, classItem.reservado)
                  }
                  disabled={
                    classItem.vagas_disponiveis === 0 && !classItem.reservado
                  }
                >
                  <Text style={styles.bookButtonText}>
                    {classItem.reservado ? 'Cancelar' : 'Reservar'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={styles.noClasses}>Sem aulas</Text>
          )}
        </View>
      ))}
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
  },
  subtitle: {
    fontSize: 14,
    color: '#FFD700',
    textAlign: 'center',
    marginTop: 4,
  },
  daySection: {
    padding: 16,
  },
  dayTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 12,
  },
  classCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  classInfo: {
    flex: 1,
  },
  className: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
  },
  classTime: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 4,
  },
  classSpots: {
    fontSize: 14,
    color: '#4ade80',
  },
  fullClass: {
    color: '#ef4444',
  },
  bookButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 90,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#ef4444',
  },
  disabledButton: {
    backgroundColor: '#444',
    opacity: 0.5,
  },
  bookButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 14,
  },
  noClasses: {
    color: '#888',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
});