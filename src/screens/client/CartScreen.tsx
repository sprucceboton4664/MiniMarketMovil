import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/themeStore';
import { useCartStore } from '../../store/cartStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { PlusIcon, MinusIcon } from '../../components/BootstrapIcons';
import { useAuthStore } from '../../store/authStore';
import { LocationPickerWithPayment } from '../../components/LocationPickerWithPayment';

interface CartScreenProps {
  navigation: any;
}

export const CartScreen: React.FC<CartScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { items, removeItem, updateQuantity, clearCart, total: storeTotal } = useCartStore();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState('');

  // Estados para formularios de pago
  const [cashAmount, setCashAmount] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');

  const paymentMethods = [
    { id: 'cash', name: 'Efectivo', icon: 'cash', color: '#34A853' },
    { id: 'qr', name: 'QR', icon: 'qrcode', color: '#4285F4' },
    { id: 'credit', name: 'Tarjeta de Crédito', icon: 'credit-card', color: '#EA4335' },
    { id: 'debit', name: 'Tarjeta de Débito', icon: 'credit-card', color: '#FBBC04' },
  ];

  const handleCheckout = async () => {
    if (items.length === 0) {
      Alert.alert('Carrito vacío', 'Agrega productos antes de continuar');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Debes iniciar sesión para continuar');
      return;
    }

    if (user.rol !== 'cliente') {
      Alert.alert('Error', 'Esta función está disponible solo para clientes');
      return;
    }

    // Primero mostrar el modal de ubicación
    setShowLocationModal(true);
  };

  const handleLocationSelected = (address: string, latitude: number, longitude: number) => {
    setSelectedAddress(address);
    setShowLocationModal(false);
    // Después de seleccionar dirección, mostrar métodos de pago
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async () => {
    if (!selectedPaymentMethod) {
      Alert.alert('Error', 'Por favor selecciona un método de pago');
      return;
    }

    setLoading(true);

    // Simular procesamiento de pago
    setTimeout(() => {
      setLoading(false);
      setShowPaymentModal(false);
      setOrderCompleted(true);
      
      // Limpiar carrito
      clearCart();
      
      Alert.alert(
        '¡Pedido Exitoso!',
        `Tu pedido ha sido confirmado.\n\nMétodo de pago: ${paymentMethods.find(m => m.id === selectedPaymentMethod)?.name}\nMonto: Bs. ${storeTotal.toFixed(2)}\n\nTiempo estimado de entrega: 30-45 minutos`,
        [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
      );
    }, 2000);
  };

  const renderPaymentForm = () => {
    if (!selectedPaymentMethod) return null;

    switch (selectedPaymentMethod) {
      case 'cash':
        return (
          <View style={[styles.paymentForm, isDark && styles.paymentFormDark]}>
            <Text style={[styles.formTitle, isDark && styles.textDark]}>
              Pago en Efectivo
            </Text>
            <Text style={[styles.formLabel, isDark && styles.textDark]}>
              Monto a pagar: Bs. {storeTotal.toFixed(2)}
            </Text>
            <TextInput
              style={[styles.textInput, isDark && styles.textInputDark]}
              placeholder="Cantidad con la que pagas"
              value={cashAmount}
              onChangeText={setCashAmount}
              keyboardType="numeric"
              placeholderTextColor={isDark ? '#999' : '#666'}
            />
            {cashAmount && parseFloat(cashAmount) > storeTotal && (
              <Text style={[styles.changeText, isDark && styles.textDark]}>
                Cambio: Bs. {(parseFloat(cashAmount) - storeTotal).toFixed(2)}
              </Text>
            )}
          </View>
        );

      case 'credit':
      case 'debit':
        return (
          <View style={[styles.paymentForm, isDark && styles.paymentFormDark]}>
            <Text style={[styles.formTitle, isDark && styles.textDark]}>
              Pago con {selectedPaymentMethod === 'credit' ? 'Tarjeta de Crédito' : 'Tarjeta de Débito'}
            </Text>
            
            <TextInput
              style={[styles.textInput, isDark && styles.textInputDark]}
              placeholder="Nombre del titular"
              value={cardName}
              onChangeText={setCardName}
              placeholderTextColor={isDark ? '#999' : '#666'}
            />
            
            <TextInput
              style={[styles.textInput, isDark && styles.textInputDark]}
              placeholder="Número de tarjeta"
              value={cardNumber}
              onChangeText={setCardNumber}
              keyboardType="numeric"
              maxLength={16}
              placeholderTextColor={isDark ? '#999' : '#666'}
            />
            
            <View style={styles.cardRow}>
              <TextInput
                style={[styles.textInput, styles.halfInput, isDark && styles.textInputDark]}
                placeholder="MM/AA"
                value={expiryDate}
                onChangeText={setExpiryDate}
                placeholderTextColor={isDark ? '#999' : '#666'}
              />
              <TextInput
                style={[styles.textInput, styles.halfInput, isDark && styles.textInputDark]}
                placeholder="CVV"
                value={cvv}
                onChangeText={setCvv}
                keyboardType="numeric"
                maxLength={4}
                placeholderTextColor={isDark ? '#999' : '#666'}
              />
            </View>
          </View>
        );

      case 'qr':
        return (
          <View style={[styles.paymentForm, isDark && styles.paymentFormDark]}>
            <Text style={[styles.formTitle, isDark && styles.textDark]}>
              Pago con QR
            </Text>
            <View style={styles.qrContainer}>
              <View style={[styles.qrPlaceholder, isDark && styles.qrPlaceholderDark]}>
                <MaterialCommunityIcons name="qrcode" size={80} color="#4285F4" />
                <Text style={[styles.qrText, isDark && styles.textDark]}>
                  Código QR de pago
                </Text>
                <Text style={[styles.qrAmount, isDark && styles.textDark]}>
                  Bs. {storeTotal.toFixed(2)}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.qrButton, { backgroundColor: '#4285F4' }]}
                onPress={() => Alert.alert('QR', 'Escanea el código QR para completar el pago')}
              >
                <Text style={styles.qrButtonText}>Escanear QR</Text>
              </TouchableOpacity>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  const renderCartItem = ({ item }: { item: any }) => (
    <Card style={styles.cartItem}>
      <View style={styles.itemContent}>
        {item.imagen_url ? (
          <Image source={{ uri: item.imagen_url }} style={styles.itemImage} />
        ) : (
          <View style={[styles.itemImagePlaceholder, isDark && styles.itemImagePlaceholderDark]}>
            <Ionicons name="image-outline" size={40} color={theme.textSecondary} />
          </View>
        )}
        
        <View style={styles.itemDetails}>
          <Text style={[styles.itemName, isDark && styles.textDark]}>{item.nombre}</Text>
          <Text style={[styles.itemPrice, isDark && styles.textDark]}>
            Bs. {item.precio.toFixed(2)}
          </Text>
          <View style={styles.quantityControls}>
            <TouchableOpacity
              style={[styles.quantityButton, isDark && styles.quantityButtonDark]}
              onPress={() => updateQuantity(item.id_producto, item.cantidad - 1)}
            >
              <MinusIcon size={16} color={theme.text} />
            </TouchableOpacity>
            
            <Text style={[styles.quantity, isDark && styles.textDark]}>
              {item.cantidad}
            </Text>
            
            <TouchableOpacity
              style={[styles.quantityButton, isDark && styles.quantityButtonDark]}
              onPress={() => updateQuantity(item.id_producto, item.cantidad + 1)}
            >
              <PlusIcon size={16} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>
        
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeItem(item.id_producto)}
        >
          <Ionicons name="trash-outline" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </Card>
  );

  const subtotal = items.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
  const delivery = 10.00; // En bolivianos
  const total = subtotal + delivery;

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <View style={styles.header}>
        <Text style={[styles.title, isDark && styles.textDark]}>Mi Carrito</Text>
        <TouchableOpacity onPress={clearCart}>
          <Text style={styles.clearText}>Limpiar</Text>
        </TouchableOpacity>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={80} color={theme.textSecondary} />
          <Text style={[styles.emptyText, isDark && styles.textDark]}>
            Tu carrito está vacío
          </Text>
          <TouchableOpacity
            style={[styles.continueShoppingButton, { backgroundColor: theme.primary }]}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.continueShoppingText}>Seguir Comprando</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.id_producto.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />

          <View style={[styles.summaryContainer, isDark && styles.summaryContainerDark]}>
            <Text style={[styles.summaryTitle, isDark && styles.textDark]}>Resumen del Pedido</Text>
            
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, isDark && styles.textDark]}>Subtotal:</Text>
              <Text style={[styles.summaryValue, isDark && styles.textDark]}>
                Bs. {subtotal.toFixed(2)}
              </Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, isDark && styles.textDark]}>Delivery:</Text>
              <Text style={[styles.summaryValue, isDark && styles.textDark]}>
                Bs. {delivery.toFixed(2)}
              </Text>
            </View>
            
            <View style={[styles.totalRow, isDark && styles.totalRowDark]}>
              <Text style={[styles.totalLabel, isDark && styles.textDark]}>Total:</Text>
              <Text style={[styles.totalValue, isDark && styles.textDark]}>
                Bs. {total.toFixed(2)}
              </Text>
            </View>

            <Button
              title="Realizar Pedido"
              onPress={handleCheckout}
              loading={loading}
              style={styles.checkoutButton}
            />
          </View>
        </>
      )}

      {/* Modal de ubicación */}
      <Modal
        visible={showLocationModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowLocationModal(false)}
      >
        <View style={[styles.modalContainer, isDark && styles.modalContainerDark]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowLocationModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, isDark && styles.textDark]}>Seleccionar Dirección</Text>
            <View style={styles.placeholder} />
          </View>
          
          <LocationPickerWithPayment
            value={selectedAddress}
            onLocationSelected={handleLocationSelected}
            googleMapsApiKey="AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk"
            placeholder="Selecciona una ubicación de entrega"
            cartItems={items}
          />
        </View>
      </Modal>

      {/* Modal de métodos de pago */}
      <Modal
        visible={showPaymentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={[styles.modalContainer, isDark && styles.modalContainerDark]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowPaymentModal(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#000'} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, isDark && styles.textDark]}>Métodos de Pago</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={[styles.methodsContainer, isDark && styles.methodsContainerDark]}>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.methodCard,
                    isDark && styles.methodCardDark,
                    selectedPaymentMethod === method.id && styles.selectedMethod
                  ]}
                  onPress={() => setSelectedPaymentMethod(method.id)}
                >
                  <MaterialCommunityIcons name={method.icon as any} size={30} color={method.color} />
                  <Text style={[styles.methodName, isDark && styles.textDark]}>
                    {method.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {renderPaymentForm()}

            {selectedPaymentMethod && (
              <TouchableOpacity
                style={[styles.payButton, isDark && styles.payButtonDark]}
                onPress={handlePaymentSubmit}
                disabled={loading}
              >
                {loading ? (
                  <Text style={styles.payButtonText}>Procesando...</Text>
                ) : (
                  <Text style={styles.payButtonText}>
                    {selectedPaymentMethod === 'cash' ? 'Calcular Pago' : 'Pagar Ahora'}
                  </Text>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: 'bold',
  },
  textDark: {
    color: '#fff',
  },
  clearText: {
    color: '#ef4444',
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  list: {
    padding: spacing.md,
  },
  cartItem: {
    marginBottom: spacing.md,
  },
  itemContent: {
    flexDirection: 'row',
    padding: spacing.md,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    marginRight: spacing.md,
  },
  itemImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    marginRight: spacing.md,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemImagePlaceholderDark: {
    backgroundColor: '#2a2a2a',
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: fontSize.md,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  itemPrice: {
    fontSize: fontSize.md,
    color: '#4285F4',
    fontWeight: 'bold',
    marginBottom: spacing.sm,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonDark: {
    backgroundColor: '#2a2a2a',
  },
  quantity: {
    marginHorizontal: spacing.md,
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  removeButton: {
    padding: spacing.sm,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.lg,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  continueShoppingButton: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  continueShoppingText: {
    color: '#fff',
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  summaryContainer: {
    backgroundColor: '#f8f9fa',
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  summaryContainerDark: {
    backgroundColor: '#2a2a2a',
  },
  summaryTitle: {
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  summaryLabel: {
    fontSize: fontSize.md,
    color: '#666',
  },
  summaryValue: {
    fontSize: fontSize.md,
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
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
  totalValue: {
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    color: '#4285F4',
  },
  checkoutButton: {
    marginTop: spacing.md,
  },
  // Estilos del modal de pago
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
  modalContent: {
    flex: 1,
    padding: 20,
  },
  methodsContainer: {
    marginBottom: 20,
  },
  methodsContainerDark: {
    backgroundColor: '#2a2a2a',
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  methodCardDark: {
    backgroundColor: '#333',
  },
  selectedMethod: {
    borderColor: '#4285F4',
    backgroundColor: '#e8f0fe',
  },
  methodName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 15,
    color: '#333',
  },
  paymentForm: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  paymentFormDark: {
    backgroundColor: '#2a2a2a',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  formLabel: {
    fontSize: 16,
    marginBottom: 10,
    color: '#666',
  },
  textInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
  },
  textInputDark: {
    backgroundColor: '#333',
    borderColor: '#555',
    color: '#fff',
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  changeText: {
    fontSize: 16,
    color: '#34A853',
    fontWeight: 'bold',
    marginTop: 10,
  },
  qrContainer: {
    alignItems: 'center',
    padding: 20,
  },
  qrPlaceholder: {
    width: 200,
    height: 200,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4285F4',
    marginBottom: 20,
  },
  qrPlaceholderDark: {
    backgroundColor: '#333',
  },
  qrText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4285F4',
    marginTop: 10,
  },
  qrAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 5,
  },
  qrButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  qrButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  payButton: {
    backgroundColor: '#4285F4',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  payButtonDark: {
    backgroundColor: '#4285F4',
  },
  payButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
