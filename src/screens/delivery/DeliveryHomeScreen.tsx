import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
// import * as Notifications from 'expo-notifications'; // Comentado: causa error en Expo Go SDK 53
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useDeliveryStore, DeliveryOrder } from '../../store/deliveryStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { supabase } from '../../lib/supabase';

interface DeliveryHomeScreenProps {
  navigation: any;
}

export const DeliveryHomeScreen: React.FC<DeliveryHomeScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();
  const { orders, addOrder, setCurrentOrder, updateOrderStatus } = useDeliveryStore();

  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [stats, setStats] = useState({
    pendientes: 0,
    en_ruta: 0,
    entregados: 0,
  });

  useEffect(() => {
    const initialize = async () => {
      await requestLocationPermission();
      // Comentado: requestNotificationPermission causa error en Expo Go SDK 53
      // await requestNotificationPermission();
      await loadDeliveryOrders();
      startLocationUpdates();
    };
    initialize();
  }, [user]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'Se necesita acceso a la ubicación para esta función');
        return;
      }
      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);
    } catch (error) {
      console.error('Error requesting location permission:', error);
    }
  };

  // Comentado: causa error en Expo Go SDK 53
  // const requestNotificationPermission = async () => {
  //   try {
  //     const { status } = await Notifications.requestPermissionsAsync();
  //     if (status !== 'granted') {
  //       console.log('Notification permission not granted');
  //     }
  //   } catch (error) {
  //     console.error('Error requesting notification permission:', error);
  //   }
  // };

  const startLocationUpdates = async () => {
    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 10000, // Actualizar cada 10 segundos
          distanceInterval: 10, // O cada 10 metros
        },
        (newLocation) => {
          setLocation(newLocation);
        }
      );
      return () => subscription.remove();
    } catch (error) {
      console.error('Error starting location updates:', error);
    }
  };

  const loadDeliveryOrders = async () => {
    if (!user || !user.id_empleado) {
      setLoading(false);
      return;
    }

    try {
      // Obtener ventas asignadas a este repartidor
      const { data: ventas, error } = await supabase
        .from('venta')
        .select(`
          id_venta,
          id_cliente,
          total,
          fecha,
          tipo_entrega,
          direccion_envio,
          estado,
          cliente:id_cliente (
            nombre,
            telefono
          )
        `)
        .eq('id_repartidor', user.id_empleado)
        .in('estado', ['pendiente', 'recogido', 'en_ruta']);

      if (error) throw error;

      const ordersData: DeliveryOrder[] = (ventas || []).map((venta: any) => ({
        id_venta: venta.id_venta,
        id_cliente: venta.id_cliente,
        cliente_nombre: venta.cliente?.nombre || 'Cliente',
        direccion_envio: venta.direccion_envio || 'Recoger en tienda',
        total: venta.total,
        estado: venta.estado || 'pendiente',
        fecha: venta.fecha,
        telefono_cliente: venta.cliente?.telefono,
      }));

      ordersData.forEach(order => addOrder(order));

      // Calcular estadísticas
      const pendientes = ordersData.filter(o => o.estado === 'pendiente').length;
      const en_ruta = ordersData.filter(o => o.estado === 'en_ruta').length;
      const entregados = ordersData.filter(o => o.estado === 'entregado').length;

      setStats({ pendientes, en_ruta, entregados });
    } catch (error) {
      console.error('Error loading delivery orders:', error);
      Alert.alert('Error', 'No se pudieron cargar los pedidos');
    } finally {
      setLoading(false);
    }
  };

  const handlePickupOrder = async (order: DeliveryOrder) => {
    try {
      const { error } = await supabase
        .from('venta')
        .update({ estado: 'recogido' })
        .eq('id_venta', order.id_venta);

      if (error) throw error;

      updateOrderStatus(order.id_venta, 'recogido');
      Alert.alert('Éxito', 'Pedido recogido. ¡A entregar!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al recoger el pedido');
    }
  };

  const handleStartDelivery = (order: DeliveryOrder) => {
    setCurrentOrder(order);
    navigation.navigate('DeliveryMap', { order });
  };

  const handleCallClient = (order: DeliveryOrder) => {
    if (!order.telefono_cliente) {
      Alert.alert('Error', 'No hay número de teléfono disponible');
      return;
    }

    Alert.alert(
      'Llamar',
      `¿Llamar a ${order.cliente_nombre}?`,
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Llamar',
          onPress: async () => {
            try {
              const phoneUrl = `tel:${order.telefono_cliente}`;
              const canOpen = await Linking.canOpenURL(phoneUrl);
              if (canOpen) {
                await Linking.openURL(phoneUrl);
              } else {
                Alert.alert('Error', 'No se puede realizar llamadas en este dispositivo');
              }
            } catch (error) {
              Alert.alert('Error', 'Error al intentar realizar la llamada');
            }
          },
        },
      ]
    );
  };

  const renderOrderItem = ({ item }: { item: DeliveryOrder }) => {
    const getStatusColor = (status: string) => {
      switch (status) {
        case 'pendiente':
          return theme.warning;
        case 'recogido':
          return theme.info;
        case 'en_ruta':
          return theme.secondary;
        case 'entregado':
          return theme.success;
        default:
          return theme.textSecondary;
      }
    };

    const getStatusLabel = (status: string) => {
      switch (status) {
        case 'pendiente':
          return 'Pendiente';
        case 'recogido':
          return 'Recogido';
        case 'en_ruta':
          return 'En ruta';
        case 'entregado':
          return 'Entregado';
        default:
          return status;
      }
    };

    return (
      <Card style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <View style={styles.orderInfo}>
            <Text style={[styles.clientName, { color: theme.text }]}>
              {item.cliente_nombre}
            </Text>
            <Text style={[styles.orderId, { color: theme.textSecondary }]}>
              Pedido #{item.id_venta}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(item.estado) + '20' },
            ]}
          >
            <Text style={[styles.statusText, { color: getStatusColor(item.estado) }]}>
              {getStatusLabel(item.estado)}
            </Text>
          </View>
        </View>

        <View style={styles.orderDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="location" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.textSecondary }]}>
              {item.direccion_envio}
            </Text>
          </View>

          {item.telefono_cliente && (
            <View style={styles.detailRow}>
              <Ionicons name="call" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.textSecondary }]}>
                {item.telefono_cliente}
              </Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Ionicons name="cash" size={16} color={theme.primary} />
            <Text style={[styles.detailText, { color: theme.primary, fontWeight: '500' }]}>
              Bs {item.total.toLocaleString()}
            </Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          {item.estado === 'pendiente' && (
            <Button
              title="Recoger"
              onPress={() => handlePickupOrder(item)}
              style={styles.pickupButton}
            />
          )}

          {(item.estado === 'recogido' || item.estado === 'en_ruta') && (
            <Button
              title="Entregar"
              onPress={() => handleStartDelivery(item)}
              style={styles.deliveryButton}
            />
          )}

          <TouchableOpacity
            style={[styles.callButton, { backgroundColor: theme.success + '20' }]}
            onPress={() => handleCallClient(item)}
          >
            <Ionicons name="call" size={20} color={theme.success} />
          </TouchableOpacity>
        </View>
      </Card>
    );
  };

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
        <Text style={styles.headerTitle}>Mis Entregas</Text>
        <TouchableOpacity
          style={[styles.refreshButton, { backgroundColor: theme.surface }]}
          onPress={loadDeliveryOrders}
        >
          <Ionicons name="refresh" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.statsContainer}>
        <Card style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.warning }]}>
              {stats.pendientes}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Pendientes
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.info }]}>
              {stats.en_ruta}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              En ruta
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.success }]}>
              {stats.entregados}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              Entregados
            </Text>
          </View>
        </Card>
      </ScrollView>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="bicycle-outline" size={80} color={theme.textSecondary} />
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No hay pedidos asignados
          </Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.id_venta.toString()}
          contentContainerStyle={styles.listContent}
          scrollEnabled={false}
        />
      )}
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
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: fontSize.lg,
    fontWeight: '500',
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    padding: spacing.lg,
  },
  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xl,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  statLabel: {
    fontSize: fontSize.sm,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e5e7eb',
  },
  listContent: {
    padding: spacing.lg,
  },
  orderCard: {
    marginBottom: spacing.md,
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
  clientName: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  orderId: {
    fontSize: fontSize.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  orderDetails: {
    marginBottom: spacing.md,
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
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pickupButton: {
    flex: 1,
  },
  deliveryButton: {
    flex: 1,
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: fontSize.lg,
    marginTop: spacing.lg,
  },
});
