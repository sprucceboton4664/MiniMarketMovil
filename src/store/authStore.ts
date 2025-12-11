import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserRole = 'cliente' | 'empleado' | 'admin' | 'repartidor';

export interface User {
  id_usuario: number;
  usuario: string;
  rol: UserRole;
  // Datos adicionales según el rol
  id_cliente?: number;
  id_empleado?: number;
  nombre: string;
  telefono: string | null;
  direccion: string | null;
  // Para clientes
  tipo?: string;
  ci_ruc?: string;
  credito?: number;
  // Para empleados
  tipo_cargo?: string;
  fecha_ingreso?: string | null;
}

interface AuthState {
  user: User | null;
  session: any;
  isLoading: boolean;
  isAuthenticated: boolean;
  
  // Actions
  signIn: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (data: { nombre: string; usuario: string; password: string; telefono?: string; direccion?: string; tipo?: string; ci_ruc?: string }) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  loadUser: () => Promise<void>;
  updateUser: (data: any) => Promise<{ success: boolean; error?: string }>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  isLoading: true,
  isAuthenticated: false,

  signIn: async (username: string, password: string) => {
    try {
      // Buscar usuario por nombre de usuario
      const { data: usuarioData, error: userError } = await supabase
        .from('usuario')
        .select('*')
        .eq('usuario', username)
        .single();

      if (userError || !usuarioData) {
        return { success: false, error: 'Credenciales inválidas' };
      }

      // Comparar contraseña (en producción usar bcrypt)
      if (usuarioData.contrasena !== password) {
        return { success: false, error: 'Credenciales inválidas' };
      }

      let userData: User = {
        id_usuario: usuarioData.id_usuario,
        usuario: usuarioData.usuario,
        rol: usuarioData.rol as UserRole,
        nombre: '',
        telefono: null,
        direccion: null,
      };

      // Cargar datos adicionales según el rol
      if (usuarioData.rol === 'cliente') {
        const { data: clienteData } = await supabase
          .from('cliente')
          .select('*')
          .eq('id_usuario', usuarioData.id_usuario)
          .single();

        if (clienteData) {
          userData = {
            ...userData,
            id_cliente: clienteData.id_cliente,
            nombre: clienteData.nombre,
            telefono: clienteData.telefono,
            direccion: clienteData.direccion,
            tipo: clienteData.tipo,
            ci_ruc: clienteData.ci_ruc,
            credito: clienteData.credito,
          };
        }
      } else if (usuarioData.rol === 'empleado' || usuarioData.rol === 'admin' || usuarioData.rol === 'repartidor') {
        const { data: empleadoData } = await supabase
          .from('empleado')
          .select('*')
          .eq('id_usuario', usuarioData.id_usuario)
          .single();

        if (empleadoData) {
          userData = {
            ...userData,
            id_empleado: empleadoData.id_empleado,
            nombre: empleadoData.nombre,
            telefono: empleadoData.telefono,
            direccion: empleadoData.direccion,
            tipo_cargo: empleadoData.tipo_cargo,
            fecha_ingreso: empleadoData.fecha_ingreso,
          };
        }
      }

      // Guardar sesión
      await AsyncStorage.setItem('user_session', JSON.stringify(userData));
      
      set({ 
        user: userData, 
        isAuthenticated: true,
        isLoading: false 
      });

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Error al iniciar sesión' };
    }
  },

  signUp: async (data) => {
    try {
      // Crear usuario
      const { data: newUsuario, error: usuarioError } = await supabase
        .from('usuario')
        .insert([
          {
            usuario: data.usuario,
            contrasena: data.password, // En producción usar bcrypt
            rol: 'cliente',
          },
        ])
        .select()
        .single();

      if (usuarioError) {
        return { success: false, error: usuarioError.message };
      }

      // Crear cliente
      const { data: newCliente, error: clienteError } = await supabase
        .from('cliente')
        .insert([
          {
            nombre: data.nombre,
            tipo: data.tipo || 'Natural',
            ci_ruc: data.ci_ruc || '0000000000',
            telefono: data.telefono || null,
            direccion: data.direccion || null,
            credito: 0,
            id_usuario: newUsuario.id_usuario,
          },
        ])
        .select()
        .single();

      if (clienteError) {
        // Si falla, eliminar el usuario creado
        await supabase.from('usuario').delete().eq('id_usuario', newUsuario.id_usuario);
        return { success: false, error: clienteError.message };
      }

      const userData: User = {
        id_usuario: newUsuario.id_usuario,
        usuario: newUsuario.usuario,
        rol: 'cliente',
        id_cliente: newCliente.id_cliente,
        nombre: newCliente.nombre,
        telefono: newCliente.telefono,
        direccion: newCliente.direccion,
        tipo: newCliente.tipo,
        ci_ruc: newCliente.ci_ruc,
        credito: newCliente.credito,
      };

      // Auto login después del registro
      await AsyncStorage.setItem('user_session', JSON.stringify(userData));
      
      set({ 
        user: userData, 
        isAuthenticated: true,
        isLoading: false 
      });

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Error al registrarse' };
    }
  },

  signOut: async () => {
    await AsyncStorage.removeItem('user_session');
    set({ 
      user: null, 
      session: null, 
      isAuthenticated: false 
    });
  },

  loadUser: async () => {
    try {
      console.log('Loading user from storage...');
      const sessionData = await AsyncStorage.getItem('user_session');
      
      if (sessionData) {
        console.log('Session data found');
        const userData = JSON.parse(sessionData);
        
        // Por ahora, confiar en los datos guardados sin verificar con Supabase
        // para evitar problemas de conexión en la carga inicial
        set({ 
          user: userData, 
          isAuthenticated: true,
          isLoading: false 
        });
        console.log('User loaded:', userData.usuario);
        return;
      }
      
      console.log('No session data found');
      set({ isLoading: false, isAuthenticated: false, user: null });
    } catch (error) {
      console.error('Error loading user:', error);
      set({ isLoading: false, isAuthenticated: false, user: null });
    }
  },

  updateUser: async (data) => {
    try {
      const currentUser = get().user;
      if (!currentUser) {
        return { success: false, error: 'No hay usuario autenticado' };
      }

      // Actualizar según el rol
      if (currentUser.rol === 'cliente' && currentUser.id_cliente) {
        const { error } = await supabase
          .from('cliente')
          .update({
            nombre: data.nombre,
            telefono: data.telefono,
            direccion: data.direccion,
          })
          .eq('id_cliente', currentUser.id_cliente);

        if (error) {
          return { success: false, error: error.message };
        }

        const updatedUser = { ...currentUser, ...data };
        await AsyncStorage.setItem('user_session', JSON.stringify(updatedUser));
        set({ user: updatedUser });
      } else if ((currentUser.rol === 'empleado' || currentUser.rol === 'admin') && currentUser.id_empleado) {
        const { error } = await supabase
          .from('empleado')
          .update({
            nombre: data.nombre,
            telefono: data.telefono,
            direccion: data.direccion,
          })
          .eq('id_empleado', currentUser.id_empleado);

        if (error) {
          return { success: false, error: error.message };
        }

        const updatedUser = { ...currentUser, ...data };
        await AsyncStorage.setItem('user_session', JSON.stringify(updatedUser));
        set({ user: updatedUser });
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Error al actualizar usuario' };
    }
  },
}));
