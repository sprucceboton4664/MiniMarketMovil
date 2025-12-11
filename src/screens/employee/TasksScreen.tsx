import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Task {
  id_tarea: number;
  descripcion: string;
  fecha_inicio: string;
  fecha_limite: string | null;
  prioridad: 'Baja' | 'Media' | 'Alta';
  estado: 'Pendiente' | 'En progreso' | 'Completada';
  observaciones: string | null;
}

export const TasksScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');

  const loadTasks = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('Tarea')
        .select('*')
        .eq('id_empleado', user.id_usuario)
        .order('fecha_limite', { ascending: true });

      if (filter === 'pending') {
        query = query.eq('estado', 'Pendiente');
      } else if (filter === 'in_progress') {
        query = query.eq('estado', 'En progreso');
      } else if (filter === 'completed') {
        query = query.eq('estado', 'Completada');
      }

      const { data, error } = await query;

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      console.error('Error loading tasks:', error);
      Alert.alert('Error', 'No se pudieron cargar las tareas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [user, filter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTasks();
    setRefreshing(false);
  };

  const updateTaskStatus = async (taskId: number, newStatus: string) => {
    try {
      const updateData: any = { estado: newStatus };
      if (newStatus === 'Completada') {
        updateData.fecha_completado = new Date().toISOString();
      }

      const { error } = await supabase
        .from('Tarea')
        .update(updateData)
        .eq('id_tarea', taskId);

      if (error) throw error;

      Alert.alert('Éxito', 'Estado de tarea actualizado');
      loadTasks();
    } catch (error) {
      console.error('Error updating task:', error);
      Alert.alert('Error', 'No se pudo actualizar la tarea');
    }
  };

  const getPriorityColor = (prioridad: string) => {
    switch (prioridad) {
      case 'Alta':
        return theme.error;
      case 'Media':
        return theme.warning;
      case 'Baja':
        return theme.info;
      default:
        return theme.textSecondary;
    }
  };

  const getStatusColor = (estado: string) => {
    switch (estado) {
      case 'Pendiente':
        return theme.warning;
      case 'En progreso':
        return theme.info;
      case 'Completada':
        return theme.success;
      default:
        return theme.textSecondary;
    }
  };

  const renderTask = ({ item }: { item: Task }) => (
    <Card>
      <View style={styles.taskHeader}>
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: getPriorityColor(item.prioridad) + '20' }]}>
            <Text style={[styles.badgeText, { color: getPriorityColor(item.prioridad) }]}>
              {item.prioridad}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: getStatusColor(item.estado) + '20' }]}>
            <Text style={[styles.badgeText, { color: getStatusColor(item.estado) }]}>
              {item.estado}
            </Text>
          </View>
        </View>
      </View>

      <Text style={[styles.taskDescription, { color: theme.text }]}>
        {item.descripcion}
      </Text>

      {item.fecha_limite && (
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.dateText, { color: theme.textSecondary }]}>
            Vence: {format(new Date(item.fecha_limite), "d 'de' MMMM, HH:mm", { locale: es })}
          </Text>
        </View>
      )}

      {item.observaciones && (
        <View style={[styles.observaciones, { backgroundColor: theme.surface }]}>
          <Text style={[styles.observacionesText, { color: theme.textSecondary }]}>
            {item.observaciones}
          </Text>
        </View>
      )}

      {item.estado !== 'Completada' && (
        <View style={styles.actions}>
          {item.estado === 'Pendiente' && (
            <Button
              title="Iniciar"
              onPress={() => updateTaskStatus(item.id_tarea, 'En progreso')}
              size="small"
              style={styles.actionButton}
            />
          )}
          <Button
            title="Completar"
            onPress={() => updateTaskStatus(item.id_tarea, 'Completada')}
            variant="secondary"
            size="small"
            style={styles.actionButton}
          />
        </View>
      )}
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'all' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, { color: filter === 'all' ? '#ffffff' : theme.text }]}>
            Todas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'pending' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilter('pending')}
        >
          <Text style={[styles.filterText, { color: filter === 'pending' ? '#ffffff' : theme.text }]}>
            Pendientes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'in_progress' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilter('in_progress')}
        >
          <Text style={[styles.filterText, { color: filter === 'in_progress' ? '#ffffff' : theme.text }]}>
            En Progreso
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'completed' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilter('completed')}
        >
          <Text style={[styles.filterText, { color: filter === 'completed' ? '#ffffff' : theme.text }]}>
            Completadas
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={tasks}
        renderItem={renderTask}
        keyExtractor={(item) => item.id_tarea.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-circle-outline" size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No hay tareas
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterContainer: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.xs,
  },
  filterButton: {
    flex: 1,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  listContent: {
    padding: spacing.md,
  },
  taskHeader: {
    marginBottom: spacing.md,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  badge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
  },
  taskDescription: {
    fontSize: fontSize.md,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  dateText: {
    fontSize: fontSize.sm,
  },
  observaciones: {
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  observacionesText: {
    fontSize: fontSize.sm,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    fontSize: fontSize.md,
    marginTop: spacing.md,
  },
});
