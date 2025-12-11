import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  TextInput,
  ScrollView,
  Image,
  GestureResponderEvent,
  Dimensions,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useThemeStore } from '../store/themeStore';
import { CartItem } from '../store/cartStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../constants/theme';
import Svg, { Circle, Path, G } from 'react-native-svg';
import Constants from 'expo-constants';
import PaymentScreen from './PaymentScreen';

// Bootstrap Icons profesionales con SVG
const CrosshairIcon = ({ size = 24, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="8" />
    <Path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    <Circle cx="12" cy="12" r="2" fill={color} />
  </Svg>
);

const MapFillIcon = ({ size = 24, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 6l6-3 6 3 6-3v12l-6 3-6-3-6 3V6z" strokeWidth="1.5" stroke={color} fill="none" />
    <Path d="M9 9v6M15 9v6" strokeWidth="1.5" stroke={color} strokeLinecap="round" />
  </Svg>
);

interface LocationPickerWithPaymentProps {
  value: string;
  onLocationSelected: (address: string, latitude: number, longitude: number) => void;
  googleMapsApiKey: string;
  placeholder?: string;
  cartItems?: CartItem[];
}

const SUCRE_CENTER = { lat: -19.04787, lng: -65.25966 };
const MAP_WIDTH = 400;
const MAP_HEIGHT = 300;

export const LocationPickerWithPayment: React.FC<LocationPickerWithPaymentProps> = ({
  value,
  onLocationSelected,
  googleMapsApiKey,
  placeholder = 'Selecciona una ubicación',
  cartItems = [],
}) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  const [displayText, setDisplayText] = useState(value);
  const [showModal, setShowModal] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapZoom, setMapZoom] = useState(15);
  const [confirmedAddress, setConfirmedAddress] = useState('');
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Calcular total del pedido
  const subtotal = cartItems.reduce((acc: number, item: CartItem) => acc + (item.precio * item.cantidad), 0);
  const delivery = 10.00; // En bolivianos
  const total = subtotal + delivery;

  const handleOpenMap = () => {
    setShowModal(true);
    setSelectedLocation({ latitude: SUCRE_CENTER.lat, longitude: SUCRE_CENTER.lng });
  };

  const handleUseCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        const lat = location.coords.latitude;
        const lng = location.coords.longitude;
        const address = lat.toFixed(4) + ', ' + lng.toFixed(4);
        setSelectedLocation({ latitude: lat, longitude: lng });
        setConfirmedAddress(address);
        setDisplayText(address);
        setShowModal(false);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo obtener tu ubicación');
    }
  };

  const handleConfirmLocation = () => {
    if (!selectedLocation) {
      Alert.alert('Error', 'Por favor selecciona una ubicación');
      return;
    }
    const address = selectedLocation.latitude.toFixed(4) + ', ' + selectedLocation.longitude.toFixed(4);
    setConfirmedAddress(address);
    onLocationSelected(address, selectedLocation.latitude, selectedLocation.longitude);
    setDisplayText(address);
    setShowModal(false);
    
    // Mostrar métodos de pago después de confirmar la ubicación
    setTimeout(() => {
      setShowPayment(true);
    }, 500);
  };

  const handleMapPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    
    const percentX = locationX / MAP_WIDTH;
    const percentY = locationY / MAP_HEIGHT;
    
    const latDelta = 0.1;
    const lngDelta = 0.1;
    
    const newLat = SUCRE_CENTER.lat + (percentY - 0.5) * latDelta;
    const newLng = SUCRE_CENTER.lng + (percentX - 0.5) * lngDelta;
    
    setSelectedLocation({ latitude: newLat, longitude: newLng });
  };

  const handleZoomIn = () => {
    if (mapZoom < 18) setMapZoom(mapZoom + 1);
  };

  const handleZoomOut = () => {
    if (mapZoom > 1) setMapZoom(mapZoom - 1);
  };

  const handlePaymentComplete = (paymentData: any) => {
    setIsProcessing(true);
    
    // Simular procesamiento del pedido
    setTimeout(() => {
      setIsProcessing(false);
      setOrderCompleted(true);
      setShowPayment(false);
      
      Alert.alert(
        '¡Pedido Confirmado!',
        `Tu pedido ha sido procesado exitosamente.\n\nMétodo de pago: ${paymentData.method}\nMonto: $${paymentData.amount.toFixed(2)}\nDirección de entrega: ${confirmedAddress}\n\nTiempo estimado de entrega: 30-45 minutos`,
        [{ text: 'OK', onPress: () => console.log('Pedido completado') }]
      );
    }, 2000);
  };

  const getMapImageUrl = () => {
    const lat = selectedLocation?.latitude || SUCRE_CENTER.lat;
    const lng = selectedLocation?.longitude || SUCRE_CENTER.lng;
    const googleMapsApiKey = Constants.expoConfig?.extra?.googleMapsApiKey || 'AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk';
    return `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=${mapZoom}&size=${MAP_WIDTH}x${MAP_HEIGHT}&maptype=roadmap&markers=color:red%7C${lat},${lng}&key=${googleMapsApiKey}`;
  };

  const renderCartItem = (item: CartItem) => (
    <View key={item.id_producto} style={[styles.cartItem, isDark && styles.cartItemDark]}>
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, isDark && styles.textDark]}>
          {item.nombre}
        </Text>
        <Text style={[styles.itemPrice, isDark && styles.textDark]}>
          Bs. {item.precio.toFixed(2)} x {item.cantidad}
        </Text>
      </View>
      <Text style={[styles.itemTotal, isDark && styles.textDark]}>
        Bs. {(item.precio * item.cantidad).toFixed(2)}
      </Text>
    </View>
  );

  if (orderCompleted) {
    return (
      <View style={[styles.container, isDark && styles.containerDark]}>
        <View style={styles.completedContainer}>
          <MaterialCommunityIcons name="check-circle" size={80} color="#34A853" />
          <Text style={[styles.completedTitle, isDark && styles.textDark]}>
            ¡Pedido Confirmado!
          </Text>
          <Text style={[styles.completedMessage, isDark && styles.textDark]}>
            Tu pedido está siendo preparado y será entregado en:
          </Text>
          <Text style={[styles.completedAddress, isDark && styles.textDark]}>
            {confirmedAddress}
          </Text>
          <Text style={[styles.completedTime, isDark && styles.textDark]}>
            Tiempo estimado: 30-45 minutos
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <TouchableOpacity style={[styles.inputContainer, isDark && styles.inputContainerDark]} onPress={handleOpenMap}>
        <MapFillIcon size={24} color={theme.primary} />
        <Text style={[styles.input, isDark && styles.textDark]} numberOfLines={1}>
          {displayText || placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={20} color={theme.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.currentLocationButton, { backgroundColor: theme.primary }]}
        onPress={handleUseCurrentLocation}
      >
        <CrosshairIcon size={20} color="#fff" />
        <Text style={styles.currentLocationText}>Usar mi ubicación actual</Text>
      </TouchableOpacity>

      {/* Mostrar resumen del pedido si hay items */}
      {cartItems.length > 0 && (
        <View style={[styles.orderSummary, isDark && styles.orderSummaryDark]}>
          <Text style={[styles.summaryTitle, isDark && styles.textDark]}>
            Resumen del Pedido
          </Text>
          {cartItems.map(renderCartItem)}
          <View style={styles.summaryDetails}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, isDark && styles.textDark]}>Subtotal:</Text>
              <Text style={[styles.detailValue, isDark && styles.textDark]}>Bs. {subtotal.toFixed(2)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, isDark && styles.textDark]}>Delivery:</Text>
              <Text style={[styles.detailValue, isDark && styles.textDark]}>Bs. {delivery.toFixed(2)}</Text>
            </View>
            <View style={[styles.totalRow, isDark && styles.totalRowDark]}>
              <Text style={[styles.totalLabel, isDark && styles.textDark]}>Total:</Text>
              <Text style={[styles.totalValue, isDark && styles.textDark]}>Bs. {total.toFixed(2)}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Modal de selección de ubicación */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={[styles.modalContainer, isDark && styles.modalContainerDark]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <MaterialCommunityIcons name="close" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, isDark && styles.textDark]}>Seleccionar Ubicación</Text>
            <TouchableOpacity onPress={handleConfirmLocation}>
              <Text style={[styles.confirmButton, { color: theme.primary }]}>Confirmar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.mapContainer}>
            <Image
              source={{ uri: getMapImageUrl() }}
              style={styles.mapImage}
              resizeMode="cover"
              onError={(error) => console.log('Error loading map:', error.nativeEvent.error)}
            />
            <TouchableOpacity style={styles.mapOverlay} onPress={handleMapPress} />
            
            <View style={styles.zoomControls}>
              <TouchableOpacity style={[styles.zoomButton, isDark && styles.zoomButtonDark]} onPress={handleZoomIn}>
                <MaterialCommunityIcons name="plus" size={20} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.zoomButton, isDark && styles.zoomButtonDark]} onPress={handleZoomOut}>
                <MaterialCommunityIcons name="minus" size={20} color={theme.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.mapInfo, isDark && styles.mapInfoDark]}>
            <Text style={[styles.mapInfoText, isDark && styles.textDark]}>
              Toca en el mapa para seleccionar la ubicación de entrega
            </Text>
            {selectedLocation && (
              <Text style={[styles.coordinatesText, isDark && styles.textDark]}>
                Lat: {selectedLocation.latitude.toFixed(4)}, Lng: {selectedLocation.longitude.toFixed(4)}
              </Text>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal de pago */}
      {showPayment && (
        <PaymentScreen
          amount={total}
          onPaymentComplete={handlePaymentComplete}
          onCancel={() => setShowPayment(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.md,
  },
  containerDark: {
    backgroundColor: '#1a1a1a',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: '#fff',
  },
  inputContainerDark: {
    borderColor: '#444',
    backgroundColor: '#2a2a2a',
  },
  input: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fontSize.md,
    color: '#333',
  },
  textDark: {
    color: '#fff',
  },
  currentLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  currentLocationText: {
    color: '#fff',
    marginLeft: spacing.sm,
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  orderSummary: {
    backgroundColor: '#f8f9fa',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  orderSummaryDark: {
    backgroundColor: '#2a2a2a',
  },
  summaryTitle: {
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    marginBottom: spacing.md,
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  cartItemDark: {
    borderBottomColor: '#444',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  itemPrice: {
    fontSize: fontSize.sm,
    color: '#666',
    marginTop: 2,
  },
  itemTotal: {
    fontSize: fontSize.md,
    fontWeight: 'bold',
  },
  summaryDetails: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  detailLabel: {
    fontSize: fontSize.sm,
    color: '#666',
  },
  detailValue: {
    fontSize: fontSize.sm,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 2,
    borderTopColor: '#e0e0e0',
    marginTop: spacing.sm,
  },
  totalRowDark: {
    borderTopColor: '#444',
  },
  totalLabel: {
    fontSize: fontSize.md,
    fontWeight: 'bold',
  },
  totalValue: {
    fontSize: fontSize.md,
    fontWeight: 'bold',
    color: '#4285F4',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalContainerDark: {
    backgroundColor: '#1a1a1a',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
  confirmButton: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
  mapContainer: {
    position: 'relative',
    height: MAP_HEIGHT,
    margin: spacing.md,
  },
  mapImage: {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    borderRadius: borderRadius.md,
  },
  mapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  zoomControls: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  zoomButtonDark: {
    backgroundColor: '#2a2a2a',
  },
  mapInfo: {
    padding: spacing.md,
    backgroundColor: '#f8f9fa',
  },
  mapInfoDark: {
    backgroundColor: '#2a2a2a',
  },
  mapInfoText: {
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  coordinatesText: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    color: '#666',
  },
  completedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  completedTitle: {
    fontSize: fontSize.xl,
    fontWeight: 'bold',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  completedMessage: {
    fontSize: fontSize.md,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  completedAddress: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  completedTime: {
    fontSize: fontSize.md,
    color: '#4285F4',
    fontWeight: '600',
  },
});
