import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { supabase } from '../../lib/supabase';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Sale {
  id_venta: number;
  id_cliente: number;
  total: number;
  fecha: string;
  tipo_entrega: string;
  direccion_envio: string;
  estado: string;
  id_repartidor: number | null;
  cliente: {
    nombre: string;
    telefono: string | null;
  };
}

interface Delivery {
  id_empleado: number;
  nombre: string;
  tipo_cargo: string;
  telefono: string | null;
}

interface AssignDeliveriesScreenProps {
  navigation: any;
}

export const AssignDeliveriesScreen: React.FC<AssignDeliveriesScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();

  const [sales, setSales] = useState<Sale[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const loadData = async () => {
    try {
      // Cargar ventas sin asignar o con estado pendiente
      const { data: salesData, error: salesError } = await supabase
        .from('venta')
        .select(`
          id_venta,
          id_cliente,
          total,
          fecha,
          tipo_entrega,
          direccion_envio,
          estado,
          id_repartidor,
          cliente:id_cliente (
            nombre,
            telefono
          )
        `)
        .in('estado', ['pendiente', 'recogido'])
        .order('fecha', { ascending: false });

      if (salesError) throw salesError;

      // Primero, obtener TODOS los empleados para debuggear
      const { data: allEmpleados, error: allEmpleadosError } = await supabase
        .from('empleado')
        .select('id_empleado, nombre, tipo_cargo, telefono, rol');

      console.log('TODOS los empleados:', allEmpleados);
      console.log('Total empleados:', allEmpleados?.length);
      if (allEmpleados && allEmpleados.length > 0) {
        console.log('Primer empleado:', allEmpleados[0]);
        allEmpleados.forEach((emp: any) => {
          console.log(`- ${emp.nombre}: tipo_cargo="${emp.tipo_cargo}"`);
        });
      }

      // Cargar repartidores (empleados que tienen tipo_cargo = 'repartidor')
      const { data: deliveriesData, error: deliveriesError } = await supabase
        .from('empleado')
        .select(`
          id_empleado,
          nombre,
          tipo_cargo,
          telefono
        `)
        .eq('tipo_cargo', 'repartidor')
        .order('nombre', { ascending: true });

      if (deliveriesError) throw deliveriesError;

      console.log('Repartidores encontrados (por rol usuario):', deliveriesData);
      console.log('Total repartidores:', deliveriesData?.length);
      if (deliveriesData && deliveriesData.length > 0) {
        console.log('Primer repartidor:', deliveriesData[0]);
      }

      setSales(salesData || []);
      setDeliveries(deliveriesData || []);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'No se pudieron cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAssignDelivery = async (delivery: Delivery) => {
    if (!selectedSale) return;

    setAssigning(true);
    try {
      // @ts-ignore
      const { error } = await supabase
        .from('venta')
        .update({ id_repartidor: delivery.id_empleado })
        .eq('id_venta', selectedSale.id_venta);

      if (error) throw error;

      Alert.alert(
        'Éxito',
        `Pedido asignado a ${delivery.nombre}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowModal(false);
              setSelectedSale(null);
              loadData();
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al asignar el pedido');
    } finally {
      setAssigning(false);
    }
  };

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

  const renderSaleItem = ({ item }: { item: Sale }) => (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => {
        setSelectedSale(item);
        setShowModal(true);
      }}
    >
      <Card style={styles.saleCard}>
        <View style={styles.saleHeader}>
          <View style={styles.saleInfo}>
            <Text style={[styles.saleId, { color: theme.text }]}>
              Venta #{item.id_venta}
            </Text>
            <Text style={[styles.saleDate, { color: theme.textSecondary }]}>
              {format(new Date(item.fecha), "d 'de' MMMM, HH:mm", { locale: es })}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.estado) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(item.estado) }]}>
              {getStatusLabel(item.estado)}
            </Text>
          </View>
        </View>

        <View style={styles.saleDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.text }]}>
              {item.cliente?.nombre || 'Cliente no disponible'}
            </Text>
          </View>

          {item.cliente?.telefono && (
            <View style={styles.detailRow}>
              <Ionicons name="call-outline" size={16} color={theme.textSecondary} />
              <Text style={[styles.detailText, { color: theme.text }]}>
                {item.cliente.telefono}
              </Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={16} color={theme.textSecondary} />
            <Text style={[styles.detailText, { color: theme.text }]} numberOfLines={1}>
              {item.direccion_envio || 'Recoger en tienda'}
            </Text>
          </View>

          {item.id_repartidor && (
            <View style={[styles.assignedBadge, { backgroundColor: theme.success + '20' }]}>
              <Ionicons name="checkmark-circle" size={14} color={theme.success} />
              <Text style={[styles.assignedText, { color: theme.success }]}>
                Asignado
              </Text>
            </View>
          )}
        </View>

        <View style={styles.saleFooter}>
          <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>
            Total:
          </Text>
          <Text style={[styles.totalAmount, { color: theme.primary }]}>
            Bs {(item.total || 0).toLocaleString()}
          </Text>
        </View>
      </Card>
    </TouchableOpacity>
  );

  const renderDeliveryOption = ({ item }: { item: Delivery }) => (
    <TouchableOpacity
      style={[
        styles.deliveryOption,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          ...theme.shadow,
        },
      ]}
      onPress={() => handleAssignDelivery(item)}
      disabled={assigning}
    >
      <View style={styles.deliveryInfo}>
        <Text style={[styles.deliveryName, { color: theme.text }]}>
          {item.nombre}
        </Text>
        <Text style={[styles.deliveryUsername, { color: theme.textSecondary }]}>
          {item.tipo_cargo}
        </Text>
        {item.telefono && (
          <Text style={[styles.deliveryPhone, { color: theme.textSecondary }]}>
            {item.telefono}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={24} color={theme.textSecondary} />
    </TouchableOpacity>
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
      <FlatList
        data={sales}
        renderItem={renderSaleItem}
        keyExtractor={(item) => item.id_venta.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-done-outline" size={64} color={theme.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Todos los pedidos están asignados
            </Text>
          </View>
        }
      />

      <Modal
        visible={showModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                Asignar Pedido
              </Text>
              <TouchableOpacity
                onPress={() => setShowModal(false)}
                disabled={assigning}
              >
                <Ionicons name="close" size={24} color={theme.text} />
              </TouchableOpacity>
            </View>

            {selectedSale && (
              <ScrollView style={styles.modalBody}>
                <Card style={styles.selectedSaleCard}>
                  <Text style={[styles.selectedSaleTitle, { color: theme.text }]}>
                    Detalles del Pedido
                  </Text>
                  <View style={styles.selectedSaleDetails}>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                        Venta:
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        #{selectedSale.id_venta}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                        Cliente:
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {selectedSale.cliente?.nombre}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                        Total:
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.primary }]}>
                        Bs {selectedSale.total.toLocaleString()}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={[styles.detailLabel, { color: theme.textSecondary }]}>
                        Dirección:
                      </Text>
                      <Text style={[styles.detailValue, { color: theme.text }]}>
                        {selectedSale.direccion_envio || 'Recoger en tienda'}
                      </Text>
                    </View>
                  </View>
                </Card>

                <Text style={[styles.selectDeliveryTitle, { color: theme.text }]}>
                  Seleccionar Repartidor
                </Text>

                {deliveries.length > 0 ? (
                  deliveries.map((delivery) => (
                    <View key={delivery.id_empleado}>
                      {renderDeliveryOption({ item: delivery })}
                    </View>
                  ))
                ) : (
                  <View style={styles.noDeliveriesContainer}>
                    <Ionicons name="warning-outline" size={48} color={theme.warning} />
                    <Text style={[styles.noDeliveriesText, { color: theme.textSecondary }]}>
                      No hay repartidores disponibles
                    </Text>
                  </View>
                )}
              </ScrollView>
            )}

            {assigning && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={theme.primary} />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    padding: spacing.md,
  },
  saleCard: {
    marginBottom: spacing.md,
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  saleInfo: {
    flex: 1,
  },
  saleId: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  saleDate: {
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
  saleDetails: {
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
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  assignedText: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  saleFooter: {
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: fontSize.xl,
    fontWeight: '500',
  },
  modalBody: {
    padding: spacing.lg,
  },
  selectedSaleCard: {
    marginBottom: spacing.lg,
  },
  selectedSaleTitle: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  selectedSaleDetails: {
    gap: spacing.md,
  },
  detailLabel: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    minWidth: 80,
  },
  detailValue: {
    fontSize: fontSize.sm,
    flex: 1,
  },
  selectDeliveryTitle: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  deliveryOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  deliveryInfo: {
    flex: 1,
  },
  deliveryName: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  deliveryUsername: {
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  deliveryPhone: {
    fontSize: fontSize.sm,
  },
  noDeliveriesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  noDeliveriesText: {
    fontSize: fontSize.md,
    marginTop: spacing.md,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
  },
});
