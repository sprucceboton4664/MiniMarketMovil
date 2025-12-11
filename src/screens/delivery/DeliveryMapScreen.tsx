import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useThemeStore } from '../../store/themeStore';
import { useDeliveryStore, DeliveryOrder } from '../../store/deliveryStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Button } from '../../components/Button';
import { supabase } from '../../lib/supabase';

const GOOGLE_MAPS_API_KEY = 'AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk';

interface DeliveryMapScreenProps {
  navigation: any;
  route: any;
}

export const DeliveryMapScreen: React.FC<DeliveryMapScreenProps> = ({ navigation, route }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { order } = route.params as { order: DeliveryOrder };
  const { updateOrderStatus } = useDeliveryStore();

  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [loading, setLoading] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [eta, setEta] = useState<string>('Calculando...');

  useEffect(() => {
    const getLocation = async () => {
      try {
        const currentLocation = await Location.getCurrentPositionAsync({});
        setLocation(currentLocation);
        // Aquí podrías calcular la distancia real usando una API de mapas
        // Por ahora usamos una estimación simple
        calculateDistance(currentLocation);
      } catch (error) {
        console.error('Error getting location:', error);
      }
    };
    getLocation();
  }, []);

  const calculateDistance = (currentLocation: Location.LocationObject) => {
    // Estimación simple: asumimos que la dirección está a unos 5-15 km
    // En una app real, usarías Google Maps API o similar
    const estimatedDistance = Math.random() * 10 + 5;
    setDistance(estimatedDistance);
    
    // Calcular ETA: aproximadamente 1 km cada 3 minutos
    const minutes = Math.round((estimatedDistance / 1) * 3);
    setEta(`${minutes} min`);
  };

  const handleCompleteDelivery = async () => {
    Alert.alert(
      'Confirmar entrega',
      `¿Marcar como entregado a ${order.cliente_nombre}?`,
      [
        { text: 'Cancelar', onPress: () => {} },
        {
          text: 'Confirmar',
          onPress: async () => {
            setLoading(true);
            try {
              const { error } = await supabase
                .from('venta')
                .update({ estado: 'entregado' })
                .eq('id_venta', order.id_venta);

              if (error) throw error;

              updateOrderStatus(order.id_venta, 'entregado');
              Alert.alert('Éxito', '¡Pedido entregado correctamente!', [
                {
                  text: 'OK',
                  onPress: () => navigation.goBack(),
                },
              ]);
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Error al completar la entrega');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleStartNavigation = async () => {
    try {
      // Obtener coordenadas de la dirección usando Google Geocoding API
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        order.direccion_envio
      )}&key=${GOOGLE_MAPS_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.results && data.results.length > 0) {
        const { lat, lng } = data.results[0].geometry.location;
        
        // Abrir Google Maps con la ubicación
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
        await Linking.openURL(mapsUrl);
      } else {
        Alert.alert('Error', 'No se pudo encontrar la dirección en el mapa');
      }
    } catch (error) {
      console.error('Error opening maps:', error);
      Alert.alert('Error', 'Error al abrir Google Maps');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ruta de Entrega</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Simulación de mapa */}
      <View style={[styles.mapContainer, { backgroundColor: theme.surface }]}>
        <View style={styles.mapPlaceholder}>
          <Ionicons name="map" size={80} color={theme.textSecondary} />
          <Text style={[styles.mapText, { color: theme.textSecondary }]}>
            Mapa de ruta
          </Text>
          <Text style={[styles.mapSubtext, { color: theme.textSecondary }]}>
            {order.direccion_envio}
          </Text>
        </View>
      </View>

      {/* Información de la entrega */}
      <View style={[styles.infoContainer, { backgroundColor: theme.card }]}>
        <View style={styles.infoRow}>
          <View style={styles.infoLabel}>
            <Ionicons name="person" size={20} color={theme.primary} />
            <Text style={[styles.infoLabelText, { color: theme.textSecondary }]}>
              Cliente
            </Text>
          </View>
          <Text style={[styles.infoValue, { color: theme.text }]}>
            {order.cliente_nombre}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLabel}>
            <Ionicons name="location" size={20} color={theme.primary} />
            <Text style={[styles.infoLabelText, { color: theme.textSecondary }]}>
              Dirección
            </Text>
          </View>
          <Text style={[styles.infoValue, { color: theme.text }]}>
            {order.direccion_envio}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLabel}>
            <Ionicons name="navigate" size={20} color={theme.primary} />
            <Text style={[styles.infoLabelText, { color: theme.textSecondary }]}>
              Distancia
            </Text>
          </View>
          <Text style={[styles.infoValue, { color: theme.text }]}>
            {distance ? `${distance.toFixed(1)} km` : 'Calculando...'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLabel}>
            <Ionicons name="time" size={20} color={theme.primary} />
            <Text style={[styles.infoLabelText, { color: theme.textSecondary }]}>
              ETA
            </Text>
          </View>
          <Text style={[styles.infoValue, { color: theme.text }]}>
            {eta}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLabel}>
            <Ionicons name="cash" size={20} color={theme.primary} />
            <Text style={[styles.infoLabelText, { color: theme.textSecondary }]}>
              Monto
            </Text>
          </View>
          <Text style={[styles.infoValue, { color: theme.primary, fontWeight: '500' }]}>
            Bs {order.total.toLocaleString()}
          </Text>
        </View>
      </View>

      {/* Botones de acción */}
      <View style={styles.actionContainer}>
        <Button
          title="Abrir Navegación"
          onPress={handleStartNavigation}
          style={styles.navigationButton}
        />

        <Button
          title={loading ? 'Procesando...' : 'Marcar como Entregado'}
          onPress={handleCompleteDelivery}
          loading={loading}
          style={styles.completeButton}
        />

        {order.telefono_cliente && (
          <TouchableOpacity
            style={[styles.callButton, { backgroundColor: theme.success }]}
            onPress={() => {
              Alert.alert('Llamar', `¿Llamar a ${order.cliente_nombre}?`, [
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
              ]);
            }}
          >
            <Ionicons name="call" size={24} color="#ffffff" />
            <Text style={styles.callButtonText}>Llamar al cliente</Text>
          </TouchableOpacity>
        )}
      </View>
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
  mapContainer: {
    height: 250,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  mapPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapText: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginTop: spacing.md,
  },
  mapSubtext: {
    fontSize: fontSize.sm,
    marginTop: spacing.sm,
  },
  infoContainer: {
    padding: spacing.lg,
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  infoLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoLabelText: {
    fontSize: fontSize.sm,
  },
  infoValue: {
    fontSize: fontSize.md,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  actionContainer: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  navigationButton: {
    backgroundColor: '#3b82f6',
  },
  completeButton: {
    backgroundColor: '#10b981',
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  callButtonText: {
    color: '#ffffff',
    fontSize: fontSize.md,
    fontWeight: '500',
  },
});
