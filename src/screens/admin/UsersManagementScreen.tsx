import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { LocationPicker } from '../../components/LocationPicker';
import { supabase } from '../../lib/supabase';

const GOOGLE_MAPS_API_KEY = 'AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk';

interface UsersManagementScreenProps {
  navigation: any;
}

interface Usuario {
  id_usuario: number;
  usuario: string;
  rol: 'cliente' | 'empleado' | 'admin' | 'repartidor';
  nombre?: string;
  telefono?: string;
  direccion?: string;
  latitud?: number;
  longitud?: number;
}

export const UsersManagementScreen: React.FC<UsersManagementScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<Usuario | null>(null);
  const [formData, setFormData] = useState({
    usuario: '',
    nombre: '',
    password: '',
    rol: 'cliente' as 'cliente' | 'empleado' | 'admin' | 'repartidor',
    tipo_cargo: 'vendedor' as 'vendedor' | 'repartidor' | 'administrador',
    telefono: '',
    direccion: '',
    latitud: 0,
    longitud: 0,
  });
  const [showMapModal, setShowMapModal] = useState(false);

  const loadUsuarios = async () => {
    try {
      const { data, error } = await supabase
        .from('usuario')
        .select('*')
        .order('usuario');

      if (error) throw error;

      // Enriquecer datos con información de cliente/empleado
      const usuariosEnriquecidos = await Promise.all(
        (data || []).map(async (user) => {
          let nombre = '';
          let telefono = '';
          let direccion = '';

          if (user.rol === 'cliente') {
            const { data: clienteData } = await supabase
              .from('cliente')
              .select('nombre, telefono, direccion')
              .eq('id_usuario', user.id_usuario)
              .single();
            if (clienteData) {
              nombre = clienteData.nombre;
              telefono = clienteData.telefono;
              direccion = clienteData.direccion;
            }
          } else if (user.rol === 'empleado' || user.rol === 'admin' || user.rol === 'repartidor') {
            const { data: empleadoData } = await supabase
              .from('empleado')
              .select('nombre, telefono, direccion')
              .eq('id_usuario', user.id_usuario)
              .single();
            if (empleadoData) {
              nombre = empleadoData.nombre;
              telefono = empleadoData.telefono;
              direccion = empleadoData.direccion;
            }
          }

          return {
            ...user,
            nombre,
            telefono,
            direccion,
          };
        })
      );

      setUsuarios(usuariosEnriquecidos);
    } catch (error) {
      console.error('Error loading usuarios:', error);
      Alert.alert('Error', 'No se pudieron cargar los usuarios');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsuarios();
  }, []);

  const handleCreateUser = async () => {
    if (!formData.usuario.trim() || !formData.nombre.trim() || !formData.password.trim()) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos');
      return;
    }

    try {
      // 1. Crear usuario
      const { data: newUsuario, error: usuarioError } = await supabase
        .from('usuario')
        .insert([
          {
            usuario: formData.usuario,
            contrasena: formData.password,
            rol: formData.rol,
          },
        ])
        .select()
        .single();

      if (usuarioError) throw usuarioError;

      // 2. Crear cliente o empleado según el rol
      if (formData.rol === 'cliente') {
        const { error: clienteError } = await supabase
          .from('cliente')
          .insert([
            {
              nombre: formData.nombre,
              tipo: 'Natural',
              ci_ruc: '0000000000',
              telefono: formData.telefono || null,
              direccion: formData.direccion || null,
              credito: 0,
              id_usuario: newUsuario.id_usuario,
            },
          ]);

        if (clienteError) {
          await supabase.from('usuario').delete().eq('id_usuario', newUsuario.id_usuario);
          throw clienteError;
        }
      } else if (formData.rol === 'empleado' || formData.rol === 'admin' || formData.rol === 'repartidor') {
        const { error: empleadoError } = await (supabase
          .from('empleado')
          .insert([
            {
              nombre: formData.nombre,
              telefono: formData.telefono || null,
              direccion: formData.direccion || null,
              rol: formData.rol,
              tipo_cargo: formData.tipo_cargo,
              fecha_ingreso: new Date().toISOString().split('T')[0],
              id_usuario: newUsuario.id_usuario,
            },
          ] as any) as any);

        if (empleadoError) {
          await supabase.from('usuario').delete().eq('id_usuario', newUsuario.id_usuario);
          throw empleadoError;
        }
      }

      Alert.alert('Éxito', 'Usuario creado correctamente');
      setModalVisible(false);
      resetForm();
      loadUsuarios();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al crear el usuario');
    }
  };

  const handleUpdateUserRole = async (userId: number, newRole: 'cliente' | 'empleado' | 'admin' | 'repartidor') => {
    try {
      const { error } = await supabase
        .from('usuario')
        .update({ rol: newRole })
        .eq('id_usuario', userId);

      if (error) throw error;

      Alert.alert('Éxito', 'Rol actualizado correctamente');
      loadUsuarios();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al actualizar el rol');
    }
  };

  const handleDeleteUser = async (userId: number) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Estás seguro de que deseas eliminar este usuario?',
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Eliminar',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('usuario')
                .delete()
                .eq('id_usuario', userId);

              if (error) throw error;

              Alert.alert('Éxito', 'Usuario eliminado correctamente');
              loadUsuarios();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Error al eliminar el usuario');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      usuario: '',
      nombre: '',
      password: '',
      rol: 'cliente',
      tipo_cargo: 'vendedor',
      telefono: '',
      direccion: '',
      latitud: 0,
      longitud: 0,
    });
    setEditingUser(null);
  };

  const getRoleColor = (rol: string) => {
    switch (rol) {
      case 'admin':
        return '#ef4444';
      case 'empleado':
        return '#3b82f6';
      case 'cliente':
        return '#10b981';
      default:
        return theme.textSecondary;
    }
  };

  const getRoleLabel = (rol: string) => {
    switch (rol) {
      case 'admin':
        return 'Administrador';
      case 'empleado':
        return 'Empleado';
      case 'repartidor':
        return 'Repartidor';
      case 'cliente':
        return 'Cliente';
      default:
        return rol;
    }
  };

  const renderUserItem = ({ item }: { item: Usuario }) => (
    <Card style={styles.userCard}>
      <View style={styles.userHeader}>
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: theme.text }]}>
            {item.nombre || item.usuario}
          </Text>
          <Text style={[styles.userUsername, { color: theme.textSecondary }]}>
            @{item.usuario}
          </Text>
        </View>
        <View
          style={[
            styles.roleBadge,
            { backgroundColor: getRoleColor(item.rol) + '20' },
          ]}
        >
          <Text style={[styles.roleText, { color: getRoleColor(item.rol) }]}>
            {getRoleLabel(item.rol)}
          </Text>
        </View>
      </View>

      {item.telefono && (
        <Text style={[styles.userDetail, { color: theme.textSecondary }]}>
          📱 {item.telefono}
        </Text>
      )}
      {item.direccion && (
        <Text style={[styles.userDetail, { color: theme.textSecondary }]}>
          📍 {item.direccion}
        </Text>
      )}

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.roleButton, { backgroundColor: theme.surface }]}
          onPress={() => {
            Alert.alert(
              'Cambiar rol',
              'Selecciona el nuevo rol',
              [
                {
                  text: 'Cliente',
                  onPress: () => handleUpdateUserRole(item.id_usuario, 'cliente'),
                },
                {
                  text: 'Empleado',
                  onPress: () => handleUpdateUserRole(item.id_usuario, 'empleado'),
                },
                {
                  text: 'Repartidor',
                  onPress: () => handleUpdateUserRole(item.id_usuario, 'repartidor'),
                },
                {
                  text: 'Administrador',
                  onPress: () => handleUpdateUserRole(item.id_usuario, 'admin'),
                },
                { text: 'Cancelar', onPress: () => {} },
              ]
            );
          }}
        >
          <Ionicons name="swap-vertical" size={18} color={theme.primary} />
          <Text style={[styles.buttonText, { color: theme.primary }]}>Cambiar rol</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.deleteButton, { backgroundColor: theme.error + '20' }]}
          onPress={() => handleDeleteUser(item.id_usuario)}
        >
          <Ionicons name="trash-outline" size={18} color={theme.error} />
          <Text style={[styles.buttonText, { color: theme.error }]}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <Text style={styles.headerTitle}>Gestión de Usuarios</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.success }]}
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}
        >
          <Text style={{ fontSize: 36, color: '#ffffff', fontWeight: 'bold' }}>+</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={usuarios}
        renderItem={renderUserItem}
        keyExtractor={(item) => item.id_usuario.toString()}
        contentContainerStyle={styles.listContent}
        onRefresh={() => {
          setRefreshing(true);
          loadUsuarios();
        }}
        refreshing={refreshing}
      />

      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => {
          setModalVisible(false);
          resetForm();
        }}
      >
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.primary }]}>
            <TouchableOpacity
              onPress={() => {
                setModalVisible(false);
                resetForm();
              }}
              style={styles.closeButton}
            >
              <Text style={{ fontSize: 32, color: '#ffffff' }}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Crear Nuevo Usuario</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={[styles.label, { color: theme.text }]}>Usuario *</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="usuario123"
              placeholderTextColor={theme.textSecondary}
              value={formData.usuario}
              onChangeText={(text) => setFormData({ ...formData, usuario: text })}
            />

            <Text style={[styles.label, { color: theme.text }]}>Nombre completo *</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="Juan Pérez"
              placeholderTextColor={theme.textSecondary}
              value={formData.nombre}
              onChangeText={(text) => setFormData({ ...formData, nombre: text })}
            />

            <Text style={[styles.label, { color: theme.text }]}>Contraseña *</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="••••••••"
              placeholderTextColor={theme.textSecondary}
              value={formData.password}
              onChangeText={(text) => setFormData({ ...formData, password: text })}
              secureTextEntry
            />

            <Text style={[styles.label, { color: theme.text }]}>Rol *</Text>
            <View style={styles.roleSelector}>
              {(['cliente', 'empleado', 'repartidor', 'admin'] as const).map((rol) => (
                <TouchableOpacity
                  key={rol}
                  style={[
                    styles.roleOption,
                    {
                      backgroundColor:
                        formData.rol === rol ? theme.primary : theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => {
                    let tipo_cargo = 'vendedor';
                    if (rol === 'repartidor') tipo_cargo = 'repartidor';
                    if (rol === 'admin') tipo_cargo = 'administrador';
                    setFormData({ ...formData, rol, tipo_cargo: tipo_cargo as any });
                  }}
                >
                  <Text
                    style={[
                      styles.roleOptionText,
                      {
                        color: formData.rol === rol ? '#ffffff' : theme.text,
                      },
                    ]}
                  >
                    {getRoleLabel(rol)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Teléfono</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="+591 1234 5678"
              placeholderTextColor={theme.textSecondary}
              value={formData.telefono}
              onChangeText={(text) => setFormData({ ...formData, telefono: text })}
              keyboardType="phone-pad"
            />

            <Text style={[styles.label, { color: theme.text }]}>Dirección</Text>
            <LocationPicker
              value={formData.direccion}
              onLocationSelected={(address, latitude, longitude) => {
                setFormData({
                  ...formData,
                  direccion: address,
                  latitud: latitude,
                  longitud: longitude,
                });
              }}
              googleMapsApiKey={GOOGLE_MAPS_API_KEY}
              placeholder="Selecciona una dirección"
            />

            <Button
              title="Crear Usuario"
              onPress={handleCreateUser}
              style={styles.createButton}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl + 10,
    paddingBottom: spacing.lg,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: fontSize.lg,
    fontWeight: '500',
  },
  addButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  listContent: {
    padding: spacing.lg,
  },
  userCard: {
    marginBottom: spacing.md,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  userUsername: {
    fontSize: fontSize.sm,
  },
  roleBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  roleText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  userDetail: {
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  roleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  buttonText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl + 15,
    paddingBottom: spacing.lg,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: fontSize.lg,
    fontWeight: '500',
  },
  closeButton: {
    padding: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    padding: spacing.lg,
  },
  label: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fontSize.md,
  },
  roleSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  roleOption: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  roleOptionText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  createButton: {
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
});
