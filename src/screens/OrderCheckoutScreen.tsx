import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeStore } from '../store/themeStore';
import { useCartStore, CartItem } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import PaymentScreenImproved from '../components/PaymentScreenImproved';
import { LocationPickerWithPayment } from '../components/LocationPickerWithPayment';

export default function OrderCheckoutScreen() {
  const { isDark } = useThemeStore();
  const { items, clearCart } = useCartStore();
  const { user } = useAuthStore();
  const [showPayment, setShowPayment] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [orderCompleted, setOrderCompleted] = useState(false);

  const subtotal = items.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
  const delivery = 10.00; // En bolivianos
  const total = subtotal + delivery;

  const handleLocationSelected = (address: string, latitude: number, longitude: number) => {
    setSelectedAddress(address);
    setShowLocation(false);
  };

  const handleCheckout = () => {
    if (!selectedAddress) {
      Alert.alert(
        'Dirección requerida',
        'Por favor selecciona una dirección de entrega antes de continuar',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Seleccionar dirección', onPress: () => setShowLocation(true) }
        ]
      );
      return;
    }
    
    // Mostrar métodos de pago
    setShowPayment(true);
  };

  const handlePaymentComplete = (paymentData: any) => {
    setShowPayment(false);
    setOrderCompleted(true);
    
    // Limpiar el carrito después del pago exitoso
    clearCart();
    
    Alert.alert(
      '¡Pedido Exitoso!',
      `Tu pedido ha sido confirmado.\n\nMétodo de pago: ${paymentData.method}\nMonto: Bs. ${paymentData.amount.toFixed(2)}\nDirección: ${selectedAddress}\n\nTiempo estimado de entrega: 30-45 minutos`,
      [{ text: 'OK', onPress: () => console.log('Pedido completado') }]
    );
  };

  const renderCartItem = (item: any) => (
    <View key={item.id_producto} style={[styles.cartItem, isDark && styles.cartItemDark]}>
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, isDark && styles.textDark]}>
          {item.nombre}
        </Text>
        <Text style={[styles.itemPrice, isDark && styles.textDark]}>
          Bs. {item.precio.toFixed(2)} x {item.cantidad}
        </Text>
      </View>
      <View style={styles.itemActions}>
        <Text style={[styles.itemTotal, isDark && styles.textDark]}>
          Bs. {(item.precio * item.cantidad).toFixed(2)}
        </Text>
        <TouchableOpacity style={styles.removeButton}>
          <MaterialCommunityIcons name="delete" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>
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
            Tu pedido está siendo preparado
          </Text>
          <View style={[styles.completedDetails, isDark && styles.completedDetailsDark]}>
            <Text style={[styles.completedLabel, isDark && styles.textDark]}>
              Dirección de entrega:
            </Text>
            <Text style={[styles.completedValue, isDark && styles.textDark]}>
              {selectedAddress}
            </Text>
          </View>
          <Text style={[styles.completedTime, isDark && styles.textDark]}>
            Tiempo estimado: 30-45 minutos
          </Text>
          <TouchableOpacity style={styles.trackOrderButton}>
            <Text style={styles.trackOrderButtonText}>Seguir Pedido</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <View style={styles.header}>
        <Text style={[styles.title, isDark && styles.textDark]}>
          Mi Pedido
        </Text>
        <TouchableOpacity style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Limpiar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Dirección de entrega */}
        <View style={[styles.section, isDark && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>
            Dirección de Entrega
          </Text>
          <TouchableOpacity 
            style={[styles.addressCard, isDark && styles.addressCardDark]}
            onPress={() => setShowLocation(true)}
          >
            <MaterialCommunityIcons 
              name="map-marker" 
              size={20} 
              color="#4285F4" 
            />
            <View style={styles.addressInfo}>
              {selectedAddress ? (
                <>
                  <Text style={[styles.addressText, isDark && styles.textDark]}>
                    {selectedAddress}
                  </Text>
                  <Text style={[styles.addressChange, isDark && styles.textDark]}>
                    Cambiar dirección
                  </Text>
                </>
              ) : (
                <Text style={[styles.addressPlaceholder, isDark && styles.textDark]}>
                  Seleccionar dirección de entrega
                </Text>
              )}
            </View>
            <MaterialCommunityIcons 
              name="chevron-right" 
              size={20} 
              color={isDark ? '#fff' : '#000'} 
            />
          </TouchableOpacity>
        </View>

        {/* Productos */}
        <View style={[styles.section, isDark && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>
            Productos ({items.length})
          </Text>
          {items.map(renderCartItem)}
        </View>

        {/* Detalles del pago */}
        <View style={[styles.section, isDark && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>
            Detalles del Pago
          </Text>
          
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, isDark && styles.textDark]}>
              Subtotal:
            </Text>
            <Text style={[styles.detailValue, isDark && styles.textDark]}>
              Bs. {subtotal.toFixed(2)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, isDark && styles.textDark]}>
              Delivery:
            </Text>
            <Text style={[styles.detailValue, isDark && styles.textDark]}>
              Bs. {delivery.toFixed(2)}
            </Text>
          </View>

          <View style={[styles.totalRow, isDark && styles.totalRowDark]}>
            <Text style={[styles.totalLabel, isDark && styles.textDark]}>
              Total:
            </Text>
            <Text style={[styles.totalValue, isDark && styles.textDark]}>
              Bs. {total.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Botón de realizar pedido */}
        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={handleCheckout}
        >
          <Text style={styles.checkoutButtonText}>
            Realizar Pedido
          </Text>
          <Text style={styles.checkoutAmount}>
            Bs. {total.toFixed(2)}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de selección de ubicación */}
      <Modal
        visible={showLocation}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowLocation(false)}
      >
        <View style={[styles.modalContainer, isDark && styles.modalContainerDark]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowLocation(false)}>
              <MaterialCommunityIcons name="close" size={24} color={isDark ? '#fff' : '#000'} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, isDark && styles.textDark]}>
              Seleccionar Dirección
            </Text>
            <View style={styles.placeholder} />
          </View>
          
          <LocationPickerWithPayment
            value={selectedAddress}
            onLocationSelected={handleLocationSelected}
            googleMapsApiKey="AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk"
            placeholder="Selecciona una ubicación"
            cartItems={items}
          />
        </View>
      </Modal>

      {/* Modal de pago */}
      {showPayment && (
        <PaymentScreenImproved
          amount={total}
          onPaymentComplete={handlePaymentComplete}
          onCancel={() => setShowPayment(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  containerDark: {
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  textDark: {
    color: '#fff',
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  },
  clearButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  sectionDark: {
    backgroundColor: '#2a2a2a',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  addressCardDark: {
    backgroundColor: '#1f2937',
    borderColor: '#444',
  },
  addressInfo: {
    flex: 1,
    marginLeft: 12,
  },
  addressText: {
    fontSize: 16,
    fontWeight: '500',
  },
  addressChange: {
    fontSize: 14,
    color: '#4285F4',
    marginTop: 2,
  },
  addressPlaceholder: {
    fontSize: 16,
    color: '#666',
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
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
    fontSize: 16,
    fontWeight: '500',
  },
  itemPrice: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  itemActions: {
    alignItems: 'flex-end',
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  removeButton: {
    padding: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
  },
  detailValue: {
    fontSize: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 2,
    borderTopColor: '#e0e0e0',
    marginTop: 10,
  },
  totalRowDark: {
    borderTopColor: '#444',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4285F4',
  },
  checkoutButton: {
    backgroundColor: '#4285F4',
    padding: 20,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  checkoutButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  checkoutAmount: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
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
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 24,
  },
  completedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  completedTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  completedMessage: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  completedDetails: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    width: '100%',
    marginBottom: 20,
  },
  completedDetailsDark: {
    backgroundColor: '#2a2a2a',
  },
  completedLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  completedValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  completedTime: {
    fontSize: 16,
    color: '#4285F4',
    fontWeight: '600',
    marginBottom: 30,
  },
  trackOrderButton: {
    backgroundColor: '#4285F4',
    padding: 15,
    borderRadius: 10,
    width: '100%',
  },
  trackOrderButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
