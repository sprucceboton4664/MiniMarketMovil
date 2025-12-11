import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeStore } from '../store/themeStore';
import PaymentScreen from '../components/PaymentScreen';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export default function CheckoutScreen() {
  const { isDark } = useThemeStore();
  const [showPayment, setShowPayment] = useState(false);
  
  // Datos de ejemplo del carrito
  const cartItems: CartItem[] = [
    { id: '1', name: 'Leche 1L', price: 5.50, quantity: 2 },
    { id: '2', name: 'Pan de molde', price: 8.00, quantity: 1 },
    { id: '3', name: 'Huevos (docena)', price: 12.00, quantity: 1 },
    { id: '4', name: 'Arroz 1kg', price: 10.00, quantity: 1 },
  ];

  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const delivery = 10.00; // En bolivianos
  const total = subtotal + delivery;

  const handlePaymentComplete = (paymentData: any) => {
    Alert.alert(
      '¡Pago Exitoso!',
      `Método: ${paymentData.method}\nMonto: Bs. ${paymentData.amount.toFixed(2)}\n\n¡Gracias por tu compra!`,
      [{ text: 'OK', onPress: () => console.log('Compra completada') }]
    );
  };

  const renderCartItem = (item: CartItem) => (
    <View key={item.id} style={[styles.cartItem, isDark && styles.cartItemDark]}>
      <View style={styles.itemInfo}>
        <Text style={[styles.itemName, isDark && styles.textDark]}>
          {item.name}
        </Text>
        <Text style={[styles.itemPrice, isDark && styles.textDark]}>
          Bs. {item.price.toFixed(2)} x {item.quantity}
        </Text>
      </View>
      <Text style={[styles.itemTotal, isDark && styles.textDark]}>
        Bs. {(item.price * item.quantity).toFixed(2)}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <View style={styles.header}>
        <Text style={[styles.title, isDark && styles.textDark]}>
          Resumen de Compra
        </Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.section, isDark && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>
            Productos
          </Text>
          {cartItems.map(renderCartItem)}
        </View>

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

        <View style={[styles.section, isDark && styles.sectionDark]}>
          <Text style={[styles.sectionTitle, isDark && styles.textDark]}>
            Dirección de Entrega
          </Text>
          <View style={styles.addressCard}>
            <MaterialCommunityIcons 
              name="map-marker" 
              size={20} 
              color="#4285F4" 
            />
            <View style={styles.addressInfo}>
              <Text style={[styles.addressText, isDark && styles.textDark]}>
                Calle Bolívar #123
              </Text>
              <Text style={[styles.addressDetail, isDark && styles.textDark]}>
                Zona Central, Sucre - Bolivia
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={() => setShowPayment(true)}
        >
          <Text style={styles.checkoutButtonText}>
            Procesar Pago
          </Text>
          <Text style={styles.checkoutAmount}>
            Bs. {total.toFixed(2)}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {showPayment && (
        <PaymentScreen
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
  itemTotal: {
    fontSize: 16,
    fontWeight: 'bold',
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
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  addressInfo: {
    marginLeft: 10,
  },
  addressText: {
    fontSize: 16,
    fontWeight: '500',
  },
  addressDetail: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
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
});
