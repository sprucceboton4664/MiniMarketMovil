import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { supabase } from '../../lib/supabase';

interface EmployeeHomeScreenProps {
  navigation: any;
}

export const EmployeeHomeScreen: React.FC<EmployeeHomeScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();

  const [stats, setStats] = useState({
    repartosPendientes: 0,
    ventasHoy: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async () => {
    if (!user || !user.id_empleado) return;

    const empleadoId = user.id_empleado;

    try {
      // Repartos pendientes
      const { count: repartosCount } = await supabase
        .from('reparto')
        .select('*', { count: 'exact', head: true })
        .eq('id_empleado', empleadoId)
        .in('estado', ['Pendiente', 'En proceso']);

      // Ventas de hoy
      const today = new Date().toISOString().split('T')[0];
      const { count: ventasHoyCount } = await supabase
        .from('venta')
        .select('*', { count: 'exact', head: true })
        .eq('id_empleado', empleadoId)
        .gte('fecha', today)
        .lte('fecha', today + 'T23:59:59');

      setStats({
        repartosPendientes: repartosCount || 0,
        ventasHoy: ventasHoyCount || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  useEffect(() => {
    loadStats();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const menuItems = [
    {
      title: 'Seguimiento de Repartos',
      icon: 'bicycle-outline',
      color: theme.primary,
      onPress: () => navigation.navigate('Orders'),
      badge: stats.repartosPendientes,
    },
    {
      title: 'Asistencia',
      icon: 'time-outline',
      color: theme.info,
      onPress: () => navigation.navigate('Attendance'),
    },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={[styles.greeting, { color: theme.textSecondary }]}>
            Hola,
          </Text>
          <Text style={[styles.name, { color: theme.text }]}>
            {user?.nombre}
          </Text>
          <Text style={[styles.role, { color: theme.textSecondary }]}>
            {user?.rol === 'empleado' ? 'Empleado' : 'Administrador'}
          </Text>
        </View>

        <Card style={styles.statsCard}>
          <Text style={[styles.statsTitle, { color: theme.text }]}>
            Resumen del día
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>
                {stats.repartosPendientes}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Repartos pendientes
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.secondary }]}>
                {stats.ventasHoy}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                Ventas de hoy
              </Text>
            </View>
          </View>
        </Card>

        <View style={styles.menu}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                {
                  backgroundColor: theme.card,
                  ...theme.shadow,
                },
              ]}
              onPress={item.onPress}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                <Ionicons name={item.icon as any} size={28} color={item.color} />
              </View>
              <Text style={[styles.menuTitle, { color: theme.text }]}>
                {item.title}
              </Text>
              {item.badge !== undefined && item.badge > 0 && (
                <View style={[styles.badge, { backgroundColor: theme.error }]}>
                  <Text style={styles.badgeText}>{item.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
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
  header: {
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: fontSize.md,
  },
  name: {
    fontSize: fontSize.xxxl,
    fontWeight: '500',
    marginVertical: spacing.xs,
  },
  role: {
    fontSize: fontSize.sm,
  },
  statsCard: {
    marginBottom: spacing.lg,
  },
  statsTitle: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xxxl,
    fontWeight: '500',
  },
  statLabel: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  menu: {
    gap: spacing.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  menuTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  badge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
});
