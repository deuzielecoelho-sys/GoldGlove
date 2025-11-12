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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import ConfigTab from './ConfigTab';
import AlunosTab from './AlunosTab';
import DashboardTab from './DashboardTab';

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
  const [activeTab, setActiveTab] = useState<'dashboard' | 'reservas' | 'aulas' | 'alunos' | 'config'>('dashboard');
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
    limite: '20',
    tipo: '',
  });

  useEffect(() => {
    if (activeTab === 'reservas') {
      loadBookings();
    } else if (activeTab === 'aulas') {
      loadClasses();
    } else {
      // dashboard, alunos e config tabs load their own data
      setLoading(false);
    }
  }, [activeTab]);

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
      // Flatten the grouped classes
      const allClasses: Class[] = [];
      Object.values(data).forEach((dayClasses: any) => {
        allClasses.push(...dayClasses);
      });
      setClasses(allClasses);
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAddClass = () => {
    setEditingClass(null);
    setFormData({
      nome: '',
      dia_semana: 'Segunda',
      hora: '',
      limite: '20',
      tipo: '',
    });
    setModalVisible(true);
  };

  const handleEditClass = (classItem: Class) => {
    setEditingClass(classItem);
    setFormData({
      nome: classItem.nome,
      dia_semana: classItem.dia_semana,
      hora: classItem.hora,
      limite: classItem.limite.toString(),
      tipo: classItem.tipo,
    });
    setModalVisible(true);
  };

  const handleSaveClass = async () => {
    if (!formData.nome || !formData.hora || !formData.tipo) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const body = {
        nome: formData.nome,
        dia_semana: formData.dia_semana,
        hora: formData.hora,
        limite: parseInt(formData.limite),
        tipo: formData.tipo,
      };

      let response;
      if (editingClass) {
        response = await fetch(`${API_URL}/api/admin/classes/${editingClass._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        });
      } else {
        response = await fetch(`${API_URL}/api/admin/classes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        });
      }

      if (!response.ok) throw new Error('Erro ao salvar aula');

      Alert.alert('Sucesso', editingClass ? 'Aula atualizada!' : 'Aula criada!');
      setModalVisible(false);
      loadClasses();
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    }
  };

  const handleDeleteBooking = (bookingId: string, userName: string) => {
    Alert.alert(
      'Excluir Reserva',
      `Tem certeza que deseja excluir a reserva de ${userName}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(
                `${API_URL}/api/admin/bookings/${bookingId}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );

              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Erro ao excluir reserva');
              }

              // Recarregar lista de reservas
              await loadBookings();
              Alert.alert('Sucesso', 'Reserva excluída!');
            } catch (error: any) {
              Alert.alert('Erro', error.message);
            }
          },
        },
      ]
    );
  };

  const handleDeleteClass = (classItem: Class) => {
    Alert.alert(
      'Excluir Aula',
      `Tem certeza que deseja excluir "${classItem.nome}" de ${classItem.dia_semana} às ${classItem.hora}?\n\nTodas as reservas desta aula serão canceladas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(
                `${API_URL}/api/admin/classes/${classItem._id}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );

              if (!response.ok) throw new Error('Erro ao excluir aula');

              Alert.alert('Sucesso', 'Aula excluída!');
              loadClasses();
            } catch (error: any) {
              Alert.alert('Erro', error.message);
            }
          },
        },
      ]
    );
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
    if (activeTab === 'reservas') {
      loadBookings();
    } else {
      loadClasses();
    }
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

  // Group classes by day
  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const groupedClasses: Record<string, Class[]> = {};
  days.forEach((day) => {
    groupedClasses[day] = classes
      .filter((c) => c.dia_semana === day)
      .sort((a, b) => a.hora.localeCompare(b.hora));
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>PAINEL ADMIN</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'dashboard' && styles.activeTabButton]}
              onPress={() => setActiveTab('dashboard')}
            >
              <Text style={[styles.tabText, activeTab === 'dashboard' && styles.activeTabText]}>
                Dashboard
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'reservas' && styles.activeTabButton]}
              onPress={() => setActiveTab('reservas')}
            >
              <Text style={[styles.tabText, activeTab === 'reservas' && styles.activeTabText]}>
                Reservas
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'aulas' && styles.activeTabButton]}
              onPress={() => setActiveTab('aulas')}
            >
              <Text style={[styles.tabText, activeTab === 'aulas' && styles.activeTabText]}>
                Aulas
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'alunos' && styles.activeTabButton]}
              onPress={() => setActiveTab('alunos')}
            >
              <Text style={[styles.tabText, activeTab === 'alunos' && styles.activeTabText]}>
                Alunos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'config' && styles.activeTabButton]}
              onPress={() => setActiveTab('config')}
            >
              <Text style={[styles.tabText, activeTab === 'config' && styles.activeTabText]}>
                Config
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>

      {activeTab === 'dashboard' ? (
        <DashboardTab />
      ) : activeTab === 'alunos' ? (
        <AlunosTab />
      ) : activeTab === 'config' ? (
        <ConfigTab />
      ) : (
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FFD700"
          />
        }
      >
        {activeTab === 'reservas' ? (
          <View>
            <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
              <Ionicons name="download-outline" size={20} color="#000" />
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
                      <View style={styles.bookingInfo}>
                        <Text style={styles.userName}>{booking.user_nome}</Text>
                        <Text style={styles.userEmail}>{booking.user_email}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteBookingButton}
                        onPress={() => handleDeleteBooking(booking._id, booking.user_nome)}
                      >
                        <Ionicons name="trash" size={20} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ))
            )}
          </View>
        ) : (
          <View>
            <TouchableOpacity style={styles.addButton} onPress={handleAddClass}>
              <Ionicons name="add-circle-outline" size={20} color="#000" />
              <Text style={styles.addButtonText}>Adicionar Aula</Text>
            </TouchableOpacity>

            {days.map((day) => (
              <View key={day} style={styles.daySection}>
                <Text style={styles.dayTitle}>{day}</Text>
                {groupedClasses[day] && groupedClasses[day].length > 0 ? (
                  groupedClasses[day].map((classItem) => (
                    <View key={classItem._id} style={styles.classManageCard}>
                      <View style={styles.classManageInfo}>
                        <Text style={styles.classManageName}>
                          {classItem.nome}
                        </Text>
                        <Text style={styles.classManageDetails}>
                          {classItem.hora} • {classItem.limite} vagas
                        </Text>
                      </View>
                      <View style={styles.classManageActions}>
                        <TouchableOpacity
                          style={styles.editButton}
                          onPress={() => handleEditClass(classItem)}
                        >
                          <Ionicons name="pencil" size={20} color="#FFD700" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleDeleteClass(classItem)}
                        >
                          <Ionicons name="trash" size={20} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.noClasses}>Sem aulas</Text>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingClass ? 'Editar Aula' : 'Nova Aula'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={28} color="#FFD700" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text style={styles.label}>Nome da Aula</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Kickboxing"
                placeholderTextColor="#888"
                value={formData.nome}
                onChangeText={(text) =>
                  setFormData({ ...formData, nome: text, tipo: text })
                }
              />

              <Text style={styles.label}>Dia da Semana</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={formData.dia_semana}
                  onValueChange={(value) =>
                    setFormData({ ...formData, dia_semana: value })
                  }
                  style={styles.picker}
                  dropdownIconColor="#FFD700"
                >
                  <Picker.Item label="Segunda" value="Segunda" />
                  <Picker.Item label="Terça" value="Terça" />
                  <Picker.Item label="Quarta" value="Quarta" />
                  <Picker.Item label="Quinta" value="Quinta" />
                  <Picker.Item label="Sexta" value="Sexta" />
                  <Picker.Item label="Sábado" value="Sábado" />
                </Picker>
              </View>

              <Text style={styles.label}>Hora (formato HH:MM)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 10:30"
                placeholderTextColor="#888"
                value={formData.hora}
                onChangeText={(text) =>
                  setFormData({ ...formData, hora: text })
                }
              />

              <Text style={styles.label}>Limite de Vagas</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: 20"
                placeholderTextColor="#888"
                value={formData.limite}
                onChangeText={(text) =>
                  setFormData({ ...formData, limite: text })
                }
                keyboardType="number-pad"
              />

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveClass}
              >
                <Text style={styles.saveButtonText}>
                  {editingClass ? 'Atualizar' : 'Criar'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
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
    marginBottom: 16,
  },
  tabsScroll: {
    maxHeight: 60,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFD700',
    alignItems: 'center',
  },
  activeTabButton: {
    backgroundColor: '#FFD700',
  },
  tabText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
  },
  activeTabText: {
    color: '#000',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  exportButton: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  exportButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonText: {
    color: '#000',
    fontSize: 16,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingInfo: {
    flex: 1,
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
  deleteBookingButton: {
    padding: 8,
  },
  daySection: {
    marginBottom: 24,
  },
  dayTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 12,
  },
  classManageCard: {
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
  classManageInfo: {
    flex: 1,
  },
  classManageName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
  },
  classManageDetails: {
    fontSize: 14,
    color: '#fff',
  },
  classManageActions: {
    flexDirection: 'row',
    gap: 12,
  },
  editButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
  noClasses: {
    color: '#888',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalContent: {
    backgroundColor: '#000',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 2,
    borderColor: '#FFD700',
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  label: {
    fontSize: 16,
    color: '#FFD700',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    color: '#fff',
    fontSize: 16,
  },
  pickerContainer: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    color: '#fff',
  },
  saveButton: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  saveButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
