import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { ChecklistIcon } from '../../components/BootstrapIcons';
import { supabase } from '../../lib/supabase';

interface OrderItem {
  id_producto: number;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

interface Order {
  id_venta: number;
  fecha: string;
  total: number;
  items: OrderItem[];
  empleado_nombre?: string;
  estado: 'pendiente' | 'recogido' | 'en_ruta' | 'entregado';
  tipo_entrega: string;
  direccion_envio?: string;
  repartidor_nombre?: string;
}

interface MyOrdersScreenProps {
  navigation: any;
}

export const MyOrdersScreen: React.FC<MyOrdersScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      if (!user) return;

      // 1. Obtener el id_cliente
      const { data: clienteData, error: clienteError } = await supabase
        .from('cliente')
        .select('id_cliente')
        .eq('id_usuario', user.id_usuario)
        .maybeSingle();

      if (clienteError) {
        console.error('Error getting cliente:', clienteError);
        setOrders([]);
        return;
      }

      if (!clienteData) {
        console.log('Usuario no es un cliente');
        setOrders([]);
        return;
      }

      // 2. Obtener las ventas del cliente con información del empleado y repartidor
      const { data: ventasData, error: ventasError } = await supabase
        .from('venta')
        .select(`
          id_venta,
          fecha,
          total,
          estado,
          tipo_entrega,
          direccion_envio,
          empleado:id_empleado (
            nombre
          ),
          repartidor:id_repartidor (
            nombre
          )
        `)
        .eq('id_cliente', (clienteData as any).id_cliente)
        .order('fecha', { ascending: false });

      if (ventasError) {
        console.error('Error loading orders:', ventasError);
        return;
      }

      // 3. Para cada venta, obtener los detalles con nombres de productos
      const ordersWithDetails = await Promise.all(
        (ventasData || []).map(async (venta: any) => {
          const { data: detallesData, error: detallesError } = await supabase
            .from('detalle_venta')
            .select(`
              id_producto,
              cantidad,
              precio_unitario,
              producto:id_producto (
                nombre
              )
            `)
            .eq('id_venta', venta.id_venta);

          if (detallesError) {
            console.error('Error loading order details:', detallesError);
            return null;
          }

          const items = (detallesData || []).map((detalle: any) => ({
            id_producto: detalle.id_producto,
            nombre: detalle.producto?.nombre || 'Producto desconocido',
            cantidad: detalle.cantidad,
            precio_unitario: detalle.precio_unitario,
            subtotal: detalle.cantidad * detalle.precio_unitario,
          }));

          return {
            id_venta: venta.id_venta,
            fecha: venta.fecha,
            total: venta.total,
            items,
            empleado_nombre: venta.empleado?.nombre,
            estado: venta.estado || 'pendiente',
            tipo_entrega: venta.tipo_entrega || 'Recoger en tienda',
            direccion_envio: venta.direccion_envio,
            repartidor_nombre: venta.repartidor?.nombre,
          };
        })
      );

      setOrders(ordersWithDetails.filter((order) => order !== null) as Order[]);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const toggleOrderExpansion = (orderId: number) => {
    setExpandedOrders((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(orderId)) {
        newSet.delete(orderId);
      } else {
        newSet.add(orderId);
      }
      return newSet;
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderOrderItem = ({ item: order }: { item: Order }) => {
    const isExpanded = expandedOrders.has(order.id_venta);

    return (
      <Card style={styles.orderCard}>
        <TouchableOpacity
          onPress={() => toggleOrderExpansion(order.id_venta)}
          activeOpacity={0.7}
        >
          {/* Header del pedido */}
          <View style={styles.orderHeader}>
            <View style={styles.orderHeaderLeft}>
              <View style={[styles.orderBadge, { backgroundColor: theme.primary }]}>
                <ChecklistIcon size={20} color="#ffffff" />
              </View>
              <View>
                <Text style={[styles.orderNumber, { color: theme.text }]}>
                  Pedido #{order.id_venta}
                </Text>
                <Text style={[styles.orderDate, { color: theme.textSecondary }]}>
                  {formatDate(order.fecha)}
                </Text>
              </View>
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={24}
              color={theme.textSecondary}
            />
          </View>

          {/* Info rápida */}
          <View style={[styles.orderSummary, { borderTopColor: theme.border }]}>
            <View style={styles.summaryItem}>
              <Ionicons name="cube-outline" size={16} color={theme.textSecondary} />
              <Text style={[styles.summaryText, { color: theme.textSecondary }]}>
                {order.items.length} {order.items.length === 1 ? 'producto' : 'productos'}
              </Text>
            </View>
            
            {/* Estado del pedido */}
            <View style={styles.summaryItem}>
              <View style={[styles.statusBadge, { 
                backgroundColor: order.estado === 'entregado' ? '#10b981' : 
                                order.estado === 'en_ruta' ? '#3b82f6' : 
                                order.estado === 'recogido' ? '#f59e0b' : '#6b7280'
              }]}>
                <Text style={[styles.statusText, { color: '#ffffff' }]}>
                  {order.estado === 'entregado' ? '✓ Entregado' :
                   order.estado === 'en_ruta' ? '🚚 En ruta' :
                   order.estado === 'recogido' ? '📦 Recogido' : '⏳ Pendiente'}
                </Text>
              </View>
            </View>
            
            <View style={styles.summaryItem}>
              <Text style={[styles.orderTotal, { color: theme.primary }]}>
                Bs {order.total.toLocaleString()}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Detalles expandidos */}
        {isExpanded && (
          <View style={[styles.orderDetails, { borderTopColor: theme.border }]}>
            <Text style={[styles.detailsTitle, { color: theme.text }]}>
              Productos:
            </Text>
            {order.items.map((item, index) => (
              <View
                key={`${order.id_venta}-${item.id_producto}-${index}`}
                style={styles.detailItem}
              >
                <View style={styles.detailItemLeft}>
                  <Text style={[styles.detailQuantity, { color: theme.textSecondary }]}>
                    {item.cantidad}x
                  </Text>
                  <Text style={[styles.detailName, { color: theme.text }]}>
                    {item.nombre}
                  </Text>
                </View>
                <Text style={[styles.detailPrice, { color: theme.text }]}>
                  Bs {item.subtotal.toLocaleString()}
                </Text>
              </View>
            ))}
            <View style={[styles.detailTotal, { borderTopColor: theme.border }]}>
              <Text style={[styles.detailTotalLabel, { color: theme.text }]}>
                Total:
              </Text>
              <Text style={[styles.detailTotalAmount, { color: theme.primary }]}>
                Bs {order.total.toLocaleString()}
              </Text>
            </View>

            {/* Información de entrega */}
            <View style={[styles.deliveryInfo, { borderTopColor: theme.border, marginTop: spacing.md, paddingTop: spacing.md }]}>
              <Text style={[styles.detailsTitle, { color: theme.text }]}>
                Información de Entrega:
              </Text>
              
              <View style={styles.deliveryItem}>
                <Ionicons name="cube-outline" size={16} color={theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.deliveryLabel, { color: theme.textSecondary }]}>
                    Tipo de entrega:
                  </Text>
                  <Text style={[styles.deliveryValue, { color: theme.text }]}>
                    {order.tipo_entrega}
                  </Text>
                </View>
              </View>

              {order.direccion_envio && (
                <View style={styles.deliveryItem}>
                  <Ionicons name="location-outline" size={16} color={theme.textSecondary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.deliveryLabel, { color: theme.textSecondary }]}>
                      Dirección:
                    </Text>
                    <Text style={[styles.deliveryValue, { color: theme.text }]}>
                      {order.direccion_envio}
                    </Text>
                  </View>
                </View>
              )}

              {order.repartidor_nombre && (
                <View style={styles.deliveryItem}>
                  <Ionicons name="person-outline" size={16} color={theme.textSecondary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.deliveryLabel, { color: theme.textSecondary }]}>
                      Repartidor:
                    </Text>
                    <Text style={[styles.deliveryValue, { color: theme.text }]}>
                      {order.repartidor_nombre}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}
      </Card>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.primary }]}>
          <Text style={styles.headerTitle}>Mis Pedidos</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Cargando pedidos...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <Text style={styles.headerTitle}>Mis Pedidos</Text>
        <Text style={styles.headerSubtitle}>
          {orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}
        </Text>
      </View>

      {/* Lista de pedidos */}
      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={80} color={theme.textSecondary} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            No tienes pedidos
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Tus pedidos aparecerán aquí
          </Text>
          <TouchableOpacity
            style={[styles.shopButton, { backgroundColor: theme.primary }]}
            onPress={() => navigation.navigate('Home')}
          >
            <Ionicons name="cart-outline" size={20} color="#ffffff" />
            <Text style={styles.shopButtonText}>Ir a comprar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item.id_venta.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[theme.primary]}
            />
          }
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
    padding: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: fontSize.xxl,
    fontWeight: '500',
  },
  headerSubtitle: {
    color: '#ffffff',
    fontSize: fontSize.md,
    opacity: 0.9,
    marginTop: spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: fontSize.md,
  },
  listContent: {
    padding: spacing.lg,
  },
  orderCard: {
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  orderBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  orderNumber: {
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  orderDate: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  orderSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryText: {
    fontSize: fontSize.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  orderTotal: {
    fontSize: fontSize.lg,
    fontWeight: '500',
  },
  orderDetails: {
    borderTopWidth: 1,
    padding: spacing.md,
  },
  detailsTitle: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  detailItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailQuantity: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginRight: spacing.sm,
    minWidth: 30,
  },
  detailName: {
    fontSize: fontSize.sm,
    flex: 1,
  },
  detailPrice: {
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  detailTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    marginTop: spacing.sm,
    borderTopWidth: 1,
  },
  detailTotalLabel: {
    fontSize: fontSize.lg,
    fontWeight: '500',
  },
  detailTotalAmount: {
    fontSize: fontSize.xl,
    fontWeight: '500',
  },
  deliveryInfo: {
    borderTopWidth: 1,
  },
  deliveryItem: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  deliveryLabel: {
    fontSize: fontSize.xs,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  deliveryValue: {
    fontSize: fontSize.sm,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyTitle: {
    fontSize: fontSize.xl,
    fontWeight: '500',
    marginTop: spacing.lg,
  },
  emptySubtitle: {
    fontSize: fontSize.md,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  shopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  shopButtonText: {
    color: '#ffffff',
    fontSize: fontSize.md,
    fontWeight: '500',
  },
});
