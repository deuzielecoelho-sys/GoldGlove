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
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';

const API_URL = Constants.expoConfig?.extra?.EXPO_BACKEND_URL || process.env.EXPO_PUBLIC_API_URL || '';

interface Settings {
  gym_name: string;
  address: string;
  whatsapp: string;
  instagram: string;
  primary_color: string;
  background_color: string;
  description: string;
}

export default function ConfigTab() {
  const [settings, setSettings] = useState<Settings>({
    gym_name: '',
    address: '',
    whatsapp: '',
    instagram: '',
    primary_color: '#FFD700',
    background_color: '#000000',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/settings`);

      if (!response.ok) throw new Error('Erro ao carregar configurações');

      const data = await response.json();
      setSettings(data);
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/admin/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) throw new Error('Erro ao salvar configurações');

      Alert.alert(
        'Sucesso!',
        'Configurações atualizadas!\n\n⚠️ Reinicie o app para ver as alterações aplicadas.'
      );
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setSaving(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSettings();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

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
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="business-outline" size={24} color="#FFD700" />
          <Text style={styles.sectionTitle}>Informações do Ginásio</Text>
        </View>

        <Text style={styles.label}>Nome do Ginásio</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Gold Glove"
          placeholderTextColor="#888"
          value={settings.gym_name}
          onChangeText={(text) =>
            setSettings({ ...settings, gym_name: text })
          }
        />

        <Text style={styles.label}>Descrição</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Ginásio de Boxe e Kickboxing"
          placeholderTextColor="#888"
          value={settings.description}
          onChangeText={(text) =>
            setSettings({ ...settings, description: text })
          }
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="location-outline" size={24} color="#FFD700" />
          <Text style={styles.sectionTitle}>Contacto</Text>
        </View>

        <Text style={styles.label}>Morada</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Rua, número\nCódigo Postal, Cidade\nPaís"
          placeholderTextColor="#888"
          value={settings.address}
          onChangeText={(text) =>
            setSettings({ ...settings, address: text })
          }
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Text style={styles.label}>WhatsApp (com código do país)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: +351912345678"
          placeholderTextColor="#888"
          value={settings.whatsapp}
          onChangeText={(text) =>
            setSettings({ ...settings, whatsapp: text })
          }
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Instagram (nome de utilizador)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: goldglove"
          placeholderTextColor="#888"
          value={settings.instagram}
          onChangeText={(text) =>
            setSettings({ ...settings, instagram: text })
          }
          autoCapitalize="none"
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="color-palette-outline" size={24} color="#FFD700" />
          <Text style={styles.sectionTitle}>Aparência</Text>
        </View>

        <Text style={styles.label}>Cor Principal (Hexadecimal)</Text>
        <View style={styles.colorInputContainer}>
          <TextInput
            style={[styles.input, styles.colorInput]}
            placeholder="#FFD700"
            placeholderTextColor="#888"
            value={settings.primary_color}
            onChangeText={(text) =>
              setSettings({ ...settings, primary_color: text })
            }
            autoCapitalize="none"
          />
          <View
            style={[
              styles.colorPreview,
              { backgroundColor: settings.primary_color || '#FFD700' },
            ]}
          />
        </View>
        <Text style={styles.hint}>
          Ex: #FFD700 (dourado), #FF0000 (vermelho), #00FF00 (verde)
        </Text>

        <Text style={styles.label}>Cor de Fundo (Hexadecimal)</Text>
        <View style={styles.colorInputContainer}>
          <TextInput
            style={[styles.input, styles.colorInput]}
            placeholder="#000000"
            placeholderTextColor="#888"
            value={settings.background_color}
            onChangeText={(text) =>
              setSettings({ ...settings, background_color: text })
            }
            autoCapitalize="none"
          />
          <View
            style={[
              styles.colorPreview,
              { backgroundColor: settings.background_color || '#000000' },
            ]}
          />
        </View>
        <Text style={styles.hint}>
          Ex: #000000 (preto), #FFFFFF (branco), #1a1a1a (cinza escuro)
        </Text>
      </View>

      <TouchableOpacity
        style={styles.saveButton}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#000" />
        ) : (
          <>
            <Ionicons name="save-outline" size={20} color="#000" />
            <Text style={styles.saveButtonText}>Salvar Configurações</Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.warningBox}>
        <Ionicons name="information-circle-outline" size={20} color="#FFD700" />
        <Text style={styles.warningText}>
          Após salvar as configurações, feche e abra o app novamente para ver
          todas as alterações aplicadas.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  label: {
    fontSize: 14,
    color: '#FFD700',
    marginBottom: 8,
    marginTop: 8,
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  colorInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colorInput: {
    flex: 1,
  },
  colorPreview: {
    width: 50,
    height: 50,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  hint: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
    fontStyle: 'italic',
  },
  saveButton: {
    backgroundColor: '#FFD700',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  saveButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  warningBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 16,
    marginTop: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FFD700',
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#FFD700',
    lineHeight: 20,
  },
});
