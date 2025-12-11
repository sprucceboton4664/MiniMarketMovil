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
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface AttendanceRecord {
  id_asistencia: number;
  fecha: string;
  hora_entrada: string | null;
  hora_salida: string | null;
  empleado: {
    id_empleado: number;
    nombre: string;
    tipo_cargo: string | null;
  };
}

export const AllAttendanceScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [filterMode, setFilterMode] = useState<'today' | 'week' | 'month'>('today');

  const loadAttendance = async () => {
    try {
      let startDate: string;
      let endDate: string;

      const today = new Date();
      
      if (filterMode === 'today') {
        startDate = format(today, 'yyyy-MM-dd');
        endDate = startDate;
      } else if (filterMode === 'week') {
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        startDate = format(weekStart, 'yyyy-MM-dd');
        endDate = format(today, 'yyyy-MM-dd');
      } else {
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        startDate = format(monthStart, 'yyyy-MM-dd');
        endDate = format(today, 'yyyy-MM-dd');
      }

      const { data, error } = await supabase
        .from('asistencia')
        .select(`
          *,
          empleado:id_empleado (
            id_empleado,
            nombre,
            tipo_cargo
          )
        `)
        .gte('fecha', startDate)
        .lte('fecha', endDate)
        .order('fecha', { ascending: false })
        .order('hora_entrada', { ascending: false });

      if (error) throw error;
      setAttendanceRecords(data || []);
    } catch (error) {
      console.error('Error loading attendance:', error);
      Alert.alert('Error', 'No se pudo cargar la asistencia');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [filterMode]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAttendance();
    setRefreshing(false);
  };

  const calculateHours = (entrada: string | null, salida: string | null): string => {
    if (!entrada || !salida) return '-';
    
    const entradaDate = new Date(entrada);
    const salidaDate = new Date(salida);
    const diff = salidaDate.getTime() - entradaDate.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  const getStatusColor = (entrada: string | null, salida: string | null) => {
    if (!entrada) return theme.textSecondary;
    if (!salida) return theme.warning;
    return theme.success;
  };

  const getStatusText = (entrada: string | null, salida: string | null) => {
    if (!entrada) return 'Sin registro';
    if (!salida) return 'En turno';
    return 'Completado';
  };

  const renderAttendance = ({ item }: { item: AttendanceRecord }) => (
    <Card style={styles.attendanceCard}>
      <View style={styles.attendanceHeader}>
        <View style={styles.employeeInfo}>
          <Text style={[styles.employeeName, { color: theme.text }]}>
            {item.empleado?.nombre || 'Empleado no disponible'}
          </Text>
          {item.empleado?.tipo_cargo && (
            <Text style={[styles.employeeCargo, { color: theme.textSecondary }]}>
              {item.empleado.tipo_cargo}
            </Text>
          )}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.hora_entrada, item.hora_salida) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.hora_entrada, item.hora_salida) }]}>
            {getStatusText(item.hora_entrada, item.hora_salida)}
          </Text>
        </View>
      </View>

      <View style={styles.attendanceDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.detailText, { color: theme.text }]}>
            {format(new Date(item.fecha), "d 'de' MMMM, yyyy", { locale: es })}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="log-in-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.detailText, { color: theme.text }]}>
            Entrada: {item.hora_entrada ? format(new Date(item.hora_entrada), 'HH:mm') : 'No registrada'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="log-out-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.detailText, { color: theme.text }]}>
            Salida: {item.hora_salida ? format(new Date(item.hora_salida), 'HH:mm') : 'No registrada'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="time-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.detailText, { color: theme.primary, fontWeight: '500' }]}>
            Total: {calculateHours(item.hora_entrada, item.hora_salida)}
          </Text>
        </View>
      </View>
    </Card>
  );

  // Agrupar por empleado para mostrar resumen
  const getEmployeeSummary = () => {
    const summary: { [key: number]: { nombre: string; dias: number; horas: number } } = {};
    
    attendanceRecords.forEach(record => {
      if (!record.empleado) return;
      
      const empleadoId = record.empleado.id_empleado;
      if (!summary[empleadoId]) {
        summary[empleadoId] = {
          nombre: record.empleado.nombre,
          dias: 0,
          horas: 0,
        };
      }
      
      if (record.hora_entrada) {
        summary[empleadoId].dias++;
        
        if (record.hora_salida) {
          const entrada = new Date(record.hora_entrada);
          const salida = new Date(record.hora_salida);
          const diff = salida.getTime() - entrada.getTime();
          summary[empleadoId].horas += diff / (1000 * 60 * 60);
        }
      }
    });
    
    return Object.values(summary);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            filterMode === 'today' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilterMode('today')}
        >
          <Text style={[styles.filterText, { color: filterMode === 'today' ? '#ffffff' : theme.text }]}>
            Hoy
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filterMode === 'week' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilterMode('week')}
        >
          <Text style={[styles.filterText, { color: filterMode === 'week' ? '#ffffff' : theme.text }]}>
            Semana
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filterMode === 'month' && { backgroundColor: theme.primary },
            { borderColor: theme.border },
          ]}
          onPress={() => setFilterMode('month')}
        >
          <Text style={[styles.filterText, { color: filterMode === 'month' ? '#ffffff' : theme.text }]}>
            Mes
          </Text>
        </TouchableOpacity>
      </View>

      {/* Resumen */}
      {filterMode !== 'today' && (
        <Card style={styles.summaryCard}>
          <Text style={[styles.summaryTitle, { color: theme.text }]}>Resumen de Asistencia</Text>
          {getEmployeeSummary().map((emp, index) => (
            <View key={index} style={styles.summaryRow}>
              <Text style={[styles.summaryName, { color: theme.text }]}>{emp.nombre}</Text>
              <View style={styles.summaryStats}>
                <Text style={[styles.summaryValue, { color: theme.primary }]}>
                  {emp.dias} días
                </Text>
                <Text style={[styles.summaryValue, { color: theme.secondary }]}>
                  {emp.horas.toFixed(1)}h
                </Text>
              </View>
            </View>
          ))}
        </Card>
      )}

      <FlatList
        data={attendanceRecords}
        renderItem={renderAttendance}
        keyExtractor={(item) => item.id_asistencia.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No hay registros de asistencia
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
    gap: spacing.sm,
  },
  filterButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  summaryCard: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  summaryTitle: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  summaryName: {
    fontSize: fontSize.md,
    flex: 1,
  },
  summaryStats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  summaryValue: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  listContent: {
    padding: spacing.md,
  },
  attendanceCard: {
    marginBottom: spacing.md,
  },
  attendanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  employeeCargo: {
    fontSize: fontSize.sm,
  },
  statusBadge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  attendanceDetails: {
    gap: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    fontSize: fontSize.sm,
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
