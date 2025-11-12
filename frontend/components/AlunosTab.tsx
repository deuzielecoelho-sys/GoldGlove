import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';

const API_URL = Constants.expoConfig?.extra?.EXPO_BACKEND_URL || process.env.EXPO_PUBLIC_API_URL || '';

interface Student {
  _id: string;
  nome: string;
  email: string;
  created_at: string;
}

export default function AlunosTab() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/students`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStudents(data);
      }
    } catch (error) {
      console.log('Erro ao carregar alunos:', error);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleCreateStudent = async () => {
    if (!nome || !email || !password) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/register-student`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Erro ao cadastrar aluno');
      }

      Alert.alert(
        'Sucesso!',
        `Aluno cadastrado com sucesso!\n\nCredenciais:\nEmail: ${email}\nSenha: ${password}\n\nEnvie essas informações ao aluno.`
      );
      
      setNome('');
      setEmail('');
      setPassword('');
      loadStudents(); // Recarregar lista
    } catch (error: any) {
      alert('Erro: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`Tem certeza que deseja excluir o aluno ${studentName}?\n\nTodas as reservas deste aluno também serão excluídas.`)) {
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/students/${studentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        alert('Erro: ' + (errorData.detail || 'Erro ao excluir aluno'));
        return;
      }

      await loadStudents();
      alert('Aluno excluído com sucesso!');
    } catch (error: any) {
      alert('Erro: ' + error.message);
    }
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pass = '';
    for (let i = 0; i < 8; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(pass);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="person-add-outline" size={40} color="#FFD700" />
          <Text style={styles.title}>Cadastrar Novo Aluno</Text>
          <Text style={styles.subtitle}>
            Crie credenciais de acesso para o aluno
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Nome Completo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: João Silva"
            placeholderTextColor="#888"
            value={nome}
            onChangeText={setNome}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: joao@email.com"
            placeholderTextColor="#888"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <View style={styles.passwordContainer}>
            <View style={styles.passwordHeader}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity
                style={styles.generateButton}
                onPress={generatePassword}
              >
                <Ionicons name="refresh" size={16} color="#FFD700" />
                <Text style={styles.generateText}>Gerar</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor="#888"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateStudent}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#000" />
                <Text style={styles.createButtonText}>Criar Aluno</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={24} color="#FFD700" />
          <View style={styles.infoTextContainer}>
            <Text style={styles.infoTitle}>Importante:</Text>
            <Text style={styles.infoText}>
              • Guarde as credenciais criadas{'\n'}
              • Envie email e senha ao aluno{'\n'}
              • Aluno usará essas credenciais para login
            </Text>
          </View>
        </View>

        <View style={styles.studentsSection}>
          <View style={styles.studentsSectionHeader}>
            <Ionicons name="people-outline" size={24} color="#FFD700" />
            <Text style={styles.studentsSectionTitle}>
              Alunos Cadastrados ({students.length})
            </Text>
          </View>

          {loadingStudents ? (
            <ActivityIndicator size="large" color="#FFD700" style={{ marginTop: 24 }} />
          ) : students.length === 0 ? (
            <Text style={styles.noStudentsText}>Nenhum aluno cadastrado ainda</Text>
          ) : (
            students.map((student) => (
              <View key={student._id} style={styles.studentCard}>
                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{student.nome}</Text>
                  <Text style={styles.studentEmail}>{student.email}</Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteStudentButton}
                  onPress={() => handleDeleteStudent(student._id, student.nome)}
                >
                  <Ionicons name="trash" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  header: {
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#FFD700',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
  },
  form: {
    padding: 24,
  },
  label: {
    fontSize: 14,
    color: '#FFD700',
    marginBottom: 8,
    marginTop: 16,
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
  passwordContainer: {
    marginBottom: 8,
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  generateText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '600',
  },
  createButton: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  createButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoBox: {
    margin: 24,
    marginTop: 32,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFD700',
    flexDirection: 'row',
    gap: 12,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
  },
  studentsSection: {
    margin: 24,
    marginTop: 32,
  },
  studentsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  studentsSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  noStudentsText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginTop: 16,
  },
  studentCard: {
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
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
    color: '#888',
  },
  deleteStudentButton: {
    padding: 8,
  },
});
