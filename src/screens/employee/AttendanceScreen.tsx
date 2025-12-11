import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  FlatList,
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

const EnterIcon = ({ color }: { color: string }) => (
  <View style={{ width: 64, height: 64, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{ width: 50, height: 50, borderWidth: 3, borderColor: color, borderRadius: 8, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: 42, height: 3, backgroundColor: color, marginRight: 8 }} />
      <View style={{ width: 15, height: 3, backgroundColor: color, position: 'absolute', right: 5, top: 15, transform: [{ rotate: '45deg' }] }} />
      <View style={{ width: 15, height: 3, backgroundColor: color, position: 'absolute', right: 5, bottom: 15, transform: [{ rotate: '-45deg' }] }} />
    </View>
  </View>
);

const ExitIcon = ({ color }: { color: string }) => (
  <View style={{ width: 64, height: 64, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{ width: 50, height: 50, borderWidth: 3, borderColor: color, borderRadius: 8, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: 42, height: 3, backgroundColor: color, marginLeft: 8 }} />
      <View style={{ width: 15, height: 3, backgroundColor: color, position: 'absolute', left: 5, top: 15, transform: [{ rotate: '-45deg' }] }} />
      <View style={{ width: 15, height: 3, backgroundColor: color, position: 'absolute', left: 5, bottom: 15, transform: [{ rotate: '45deg' }] }} />
    </View>
  </View>
);

interface Attendance {
  id_asistencia: number;
  fecha: string;
  hora_entrada: string | null;
  hora_salida: string | null;
  ubicacion_entrada: string | null;
  ubicacion_salida: string | null;
}

export const AttendanceScreen: React.FC = () => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();

  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [history, setHistory] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);

  const loadAttendance = async () => {
    if (!user) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      // Cargar asistencia de hoy
      const { data: todayData } = await supabase
        .from('asistencia')
        .select('*')
        .eq('id_empleado', user.id_empleado)
        .eq('fecha', today)
        .single();

      setTodayAttendance(todayData);

      // Cargar historial (últimos 30 días)
      const { data: historyData } = await supabase
        .from('asistencia')
        .select('*')
        .eq('id_empleado', user.id_empleado)
        .order('fecha', { ascending: false })
        .limit(30);

      setHistory(historyData || []);
    } catch (error) {
      console.error('Error loading attendance:', error);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [user]);

  const markEntry = async () => {
    if (!user) return;

    if (todayAttendance?.hora_entrada) {
      Alert.alert('Aviso', 'Ya has marcado tu entrada hoy');
      return;
    }

    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toISOString();

    try {
      const { error } = await supabase
        .from('asistencia')
        .insert([
          {
            id_empleado: user.id_empleado,
            fecha: today,
            hora_entrada: now,
          },
        ]);

      if (error) throw error;

      Alert.alert('Éxito', 'Entrada registrada correctamente');
      loadAttendance();
    } catch (error: any) {
      console.error('Error marking entry:', error);
      Alert.alert('Error', 'No se pudo registrar la entrada');
    } finally {
      setLoading(false);
    }
  };

  const markExit = async () => {
    if (!user || !todayAttendance) return;

    if (!todayAttendance.hora_entrada) {
      Alert.alert('Aviso', 'Debes marcar tu entrada primero');
      return;
    }

    if (todayAttendance.hora_salida) {
      Alert.alert('Aviso', 'Ya has marcado tu salida hoy');
      return;
    }

    setLoading(true);
    const now = new Date().toISOString();

    try {
      const { error } = await supabase
        .from('asistencia')
        .update({
          hora_salida: now,
        })
        .eq('id_asistencia', todayAttendance.id_asistencia);

      if (error) throw error;

      Alert.alert('Éxito', 'Salida registrada correctamente');
      loadAttendance();
    } catch (error: any) {
      console.error('Error marking exit:', error);
      Alert.alert('Error', 'No se pudo registrar la salida');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp: string | null) => {
    if (!timestamp) return 'No registrada';
    try {
      const date = new Date(timestamp);
      return format(date, 'HH:mm:ss');
    } catch {
      return 'No registrada';
    }
  };

  const renderHistoryItem = ({ item }: { item: Attendance }) => (
    <Card style={styles.historyCard}>
      <View style={styles.historyHeader}>
        <Text style={[styles.historyDate, { color: theme.text }]}>
          {format(new Date(item.fecha), "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })}
        </Text>
      </View>

      <View style={styles.historyDetails}>
        <View style={styles.timeRow}>
          <EnterIcon color={theme.success} />
          <View style={styles.timeContent}>
            <Text style={[styles.timeLabel, { color: theme.textSecondary }]}>Entrada</Text>
            <Text style={[styles.timeValue, { color: theme.text }]}>
              {formatTime(item.hora_entrada)}
            </Text>
          </View>
        </View>

        <View style={styles.timeRow}>
          <ExitIcon color={theme.error} />
          <View style={styles.timeContent}>
            <Text style={[styles.timeLabel, { color: theme.textSecondary }]}>Salida</Text>
            <Text style={[styles.timeValue, { color: theme.text }]}>
              {formatTime(item.hora_salida)}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.todayCard}>
          <Text style={[styles.todayTitle, { color: theme.text }]}>
            Asistencia de Hoy
          </Text>
          <Text style={[styles.todayDate, { color: theme.textSecondary }]}>
            {format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: es })}
          </Text>

          <View style={styles.statusContainer}>
            <View style={styles.statusItem}>
              <EnterIcon color={theme.success} />
              <Text style={[styles.statusLabel, { color: theme.textSecondary }]}>
                Entrada
              </Text>
              <Text style={[styles.statusTime, { color: theme.text }]}>
                {todayAttendance?.hora_entrada ? formatTime(todayAttendance.hora_entrada) : '--:--:--'}
              </Text>
            </View>

            <View style={styles.statusItem}>
              <ExitIcon color={theme.error} />
              <Text style={[styles.statusLabel, { color: theme.textSecondary }]}>
                Salida
              </Text>
              <Text style={[styles.statusTime, { color: theme.text }]}>
                {todayAttendance?.hora_salida ? formatTime(todayAttendance.hora_salida) : '--:--:--'}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Button
              title="Marcar Entrada"
              onPress={markEntry}
              disabled={!!todayAttendance?.hora_entrada}
              loading={loading}
              style={styles.actionButton}
              icon={<Ionicons name="log-in" size={20} color="#ffffff" />}
            />
            <Button
              title="Marcar Salida"
              onPress={markExit}
              variant="secondary"
              disabled={!todayAttendance?.hora_entrada || !!todayAttendance?.hora_salida}
              loading={loading}
              style={styles.actionButton}
              icon={<Ionicons name="log-out" size={20} color="#ffffff" />}
            />
          </View>
        </Card>

        <View style={styles.historySection}>
          <Text style={[styles.historyTitle, { color: theme.text }]}>
            Historial de Asistencias
          </Text>
          <FlatList
            data={history}
            renderItem={renderHistoryItem}
            keyExtractor={(item) => item.id_asistencia.toString()}
            scrollEnabled={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="calendar-outline" size={48} color={theme.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  No hay registros de asistencia
                </Text>
              </View>
            }
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  todayCard: {
    marginBottom: spacing.xl,
  },
  todayTitle: {
    fontSize: fontSize.xl,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  todayDate: {
    fontSize: fontSize.sm,
    marginBottom: spacing.lg,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.lg,
  },
  statusItem: {
    alignItems: 'center',
  },
  statusIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statusLabel: {
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  statusTime: {
    fontSize: fontSize.lg,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  historySection: {
    marginTop: spacing.md,
  },
  historyTitle: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  historyCard: {
    marginBottom: spacing.md,
  },
  historyHeader: {
    marginBottom: spacing.md,
  },
  historyDate: {
    fontSize: fontSize.md,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  historyDetails: {
    gap: spacing.sm,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  timeIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeContent: {
    flex: 1,
  },
  timeLabel: {
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  timeValue: {
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.sm,
    marginTop: spacing.sm,
  },
});
