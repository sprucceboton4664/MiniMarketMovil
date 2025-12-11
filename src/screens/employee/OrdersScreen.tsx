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
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Order {
  id_reparto: number;
  id_venta: number;
  fecha: string;
  estado: string | null;
  venta: {
    total: number | null;
    fecha: string;
    cliente: {
      nombre: string;
      telefono: string | null;
      direccion: string | null;
    };
  };
}

interface OrdersScreenProps {
  navigation: any;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');

  const loadOrders = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('venta')
        .select(`
          id_venta,
          fecha,
          estado,
          total,
          id_repartidor,
          cliente:id_cliente (
            nombre,
            telefono,
            direccion
          )
        `)
        .order('fecha', { ascending: false });

      // Si es admin (rol admin), mostrar TODOS los repartos
      // Si es repartidor, mostrar solo sus repartos
      if (user.rol === 'admin') {
        // Admin ve todos los repartos asignados
        query = query.not('id_repartidor', 'is', null);
      } else if (user.id_empleado) {
        // Repartidor ve solo sus repartos
        query = query.eq('id_repartidor', user.id_empleado);
      } else {
        setLoading(false);
        return;
      }

      if (filter === 'pending') {
        query = query.eq('estado', 'pendiente');
      } else if (filter === 'in_progress') {
        query = query.eq('estado', 'en_ruta');
      } else if (filter === 'completed') {
        query = query.eq('estado', 'entregado');
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transformar datos para que coincidan con la interfaz Order
      const ordersData = (data || []).map((venta: any) => ({
        id_reparto: venta.id_venta, // Usar id_venta como id_reparto
        id_venta: venta.id_venta,
        fecha: venta.fecha,
        estado: venta.estado,
        venta: {
          total: venta.total,
          fecha: venta.fecha,
          cliente: venta.cliente,
        },
      }));

      setOrders(ordersData);
    } catch (error) {
      console.error('Error loading orders:', error);
      Alert.alert('Error', 'No se pudieron cargar los pedidos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [user, filter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const getStatusColor = (estado: string | null) => {
    switch (estado) {
      case 'Pendiente':
        return theme.warning;
      case 'En proceso':
        return theme.info;
      case 'Entregado':
        return theme.success;
      case 'Cancelado':
        return theme.error;
      default:
        return theme.textSecondary;
    }
  };

  const renderOrder = ({ item }: { item: Order }) => (
    <TouchableOpacity
      activeOpacity={0.7}
    >
      <Card>
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Text style={[styles.orderId, { color: theme.text }]}>
              Reparto #{item.id_reparto} - Venta #{item.id_venta}
            </Text>
            <Text style={[styles.orderDate, { color: theme.textSecondary }]}>
              {format(new Date(item.fecha), "d 'de' MMMM, HH:mm", { locale: es })}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.estado) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.estado) }]}>
              {item.estado || 'Sin estado'}
            </Text>
          </View>
        </View>

        <View style={styles.orderDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.text }]}>
              {item.venta?.cliente?.nombre || 'Cliente no disponible'}
            </Text>
          </View>

          {item.venta?.cliente?.telefono && (
            <View style={styles.detailRow}>
              <Ionicons name="call-outline" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.text }]}>
                {item.venta.cliente.telefono}
              </Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Ionicons
              name="bicycle-outline"
              size={16}
              color={theme.textSecondary}
            />
            <Text style={[styles.detailText, { color: theme.text }]}>
              Entrega a domicilio
            </Text>
          </View>

          {item.venta?.cliente?.direccion && (
            <View style={styles.detailRow}>
              <Ionicons name="location-outline" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.text }]} numberOfLines={1}>
                {item.venta.cliente.direccion}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.orderFooter}>
          <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
            Total:
          </Text>
          <Text style={[styles.totalAmount, { color: theme.primary }]}>
            Bs {(item.venta?.total || 0).toLocaleString()}
          </Text>
        </View>
      </Card>
    </TouchableOpacity>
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
          <Text
            style={[
              styles.filterText,
              { color: filter === 'all' ? '#ffffff' : theme.text },
            ]}
          >
            Todos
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
          <Text
            style={[
              styles.filterText,
              { color: filter === 'pending' ? '#ffffff' : theme.text },
            ]}
          >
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
          <Text
            style={[
              styles.filterText,
              { color: filter === 'in_progress' ? '#ffffff' : theme.text },
            ]}
          >
            En proceso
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
          <Text
            style={[
              styles.filterText,
              { color: filter === 'completed' ? '#ffffff' : theme.text },
            ]}
          >
            Entregados
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={orders}
        renderItem={renderOrder}
        keyExtractor={(item) => item.id_reparto.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cube-outline" size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No hay repartos asignados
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
  listContent: {
    padding: spacing.md,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  orderDate: {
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
  orderDetails: {
    gap: spacing.sm,
    marginBottom: spacing.md,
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
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  totalLabel: {
    fontSize: fontSize.md,
  },
  totalAmount: {
    fontSize: fontSize.xl,
    fontWeight: '500',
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
