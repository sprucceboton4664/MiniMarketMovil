import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeStore } from '../store/themeStore';

type PaymentMethod = 'cash' | 'qr' | 'credit' | 'debit';

interface PaymentScreenProps {
  amount: number;
  onPaymentComplete: (paymentData: any) => void;
  onCancel: () => void;
}

export default function PaymentScreen({ amount, onPaymentComplete, onCancel }: PaymentScreenProps) {
  const { isDark } = useThemeStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [cashAmount, setCashAmount] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const paymentMethods = [
    {
      id: 'cash' as PaymentMethod,
      name: 'Efectivo',
      icon: 'cash' as const,
      description: 'Pagar con dinero en efectivo',
      color: '#34A853',
    },
    {
      id: 'qr' as PaymentMethod,
      name: 'QR',
      icon: 'qrcode' as const,
      description: 'Escanear código QR para pagar',
      color: '#4285F4',
    },
    {
      id: 'credit' as PaymentMethod,
      name: 'Tarjeta de Crédito',
      icon: 'credit-card' as const,
      description: 'Pagar con tarjeta de crédito',
      color: '#EA4335',
    },
    {
      id: 'debit' as PaymentMethod,
      name: 'Tarjeta de Débito',
      icon: 'credit-card' as const,
      description: 'Pagar con tarjeta de débito',
      color: '#FBBC04',
    },
  ];

  const handlePayment = async () => {
    setIsProcessing(true);
    
    // Simular procesamiento de pago
    setTimeout(() => {
      const paymentData = {
        method: selectedMethod,
        amount,
        timestamp: new Date(),
        details: getPaymentDetails(),
      };
      
      onPaymentComplete(paymentData);
      setIsProcessing(false);
      setShowConfirmation(false);
    }, 2000);
  };

  const getPaymentDetails = () => {
    switch (selectedMethod) {
      case 'cash':
        return {
          cashAmount: parseFloat(cashAmount) || amount,
          change: parseFloat(cashAmount) - amount,
        };
      case 'qr':
        return {
          qrGenerated: true,
          transactionId: `QR-${Date.now()}`,
        };
      case 'credit':
      case 'debit':
        return {
          cardNumber: cardNumber.slice(-4),
          cardName,
          cardType: selectedMethod,
        };
      default:
        return {};
    }
  };

  const renderPaymentForm = () => {
    switch (selectedMethod) {
      case 'cash':
        return (
          <View style={styles.paymentForm}>
            <Text style={[styles.label, isDark && styles.textDark]}>
              Monto recibido:
            </Text>
            <TextInput
              style={[
                styles.input,
                isDark && styles.inputDark,
                isDark && styles.textDark,
              ]}
              value={cashAmount}
              onChangeText={setCashAmount}
              placeholder="0.00"
              keyboardType="numeric"
              placeholderTextColor={isDark ? '#888' : '#999'}
            />
            {cashAmount && parseFloat(cashAmount) > amount && (
              <Text style={[styles.changeText, isDark && styles.textDark]}>
                Cambio: Bs. {(parseFloat(cashAmount) - amount).toFixed(2)}
              </Text>
            )}
          </View>
        );

      case 'qr':
        return (
          <View style={styles.paymentForm}>
            <View style={styles.qrContainer}>
              <View style={styles.qrPlaceholder}>
                <MaterialCommunityIcons name="qrcode" size={100} color="#4285F4" />
                <Text style={[styles.qrText, isDark && styles.textDark]}>
                  Escanea este código QR
                </Text>
                <Text style={[styles.qrAmount, isDark && styles.textDark]}>
                  Bs. {amount.toFixed(2)}
                </Text>
              </View>
            </View>
            <Text style={[styles.qrInstructions, isDark && styles.textDark]}>
              1. Abre tu aplicación de pago preferida
              {'\n'}
              2. Escanea el código QR
              {'\n'}
              3. Confirma el pago
            </Text>
          </View>
        );

      case 'credit':
      case 'debit':
        return (
          <View style={styles.paymentForm}>
            <Text style={[styles.label, isDark && styles.textDark]}>
              Número de tarjeta:
            </Text>
            <TextInput
              style={[
                styles.input,
                isDark && styles.inputDark,
                isDark && styles.textDark,
              ]}
              value={cardNumber}
              onChangeText={setCardNumber}
              placeholder="1234 5678 9012 3456"
              keyboardType="numeric"
              maxLength={16}
              placeholderTextColor={isDark ? '#888' : '#999'}
            />

            <Text style={[styles.label, isDark && styles.textDark]}>
              Nombre del titular:
            </Text>
            <TextInput
              style={[
                styles.input,
                isDark && styles.inputDark,
                isDark && styles.textDark,
              ]}
              value={cardName}
              onChangeText={setCardName}
              placeholder="JUAN PEREZ"
              placeholderTextColor={isDark ? '#888' : '#999'}
            />

            <View style={styles.cardRow}>
              <View style={styles.cardField}>
                <Text style={[styles.label, isDark && styles.textDark]}>
                  Vencimiento:
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.smallInput,
                    isDark && styles.inputDark,
                    isDark && styles.textDark,
                  ]}
                  value={expiryDate}
                  onChangeText={setExpiryDate}
                  placeholder="MM/AA"
                  maxLength={5}
                  placeholderTextColor={isDark ? '#888' : '#999'}
                />
              </View>
              <View style={styles.cardField}>
                <Text style={[styles.label, isDark && styles.textDark]}>
                  CVV:
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.smallInput,
                    isDark && styles.inputDark,
                    isDark && styles.textDark,
                  ]}
                  value={cvv}
                  onChangeText={setCvv}
                  placeholder="123"
                  keyboardType="numeric"
                  maxLength={3}
                  secureTextEntry
                  placeholderTextColor={isDark ? '#888' : '#999'}
                />
              </View>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  const isFormValid = () => {
    switch (selectedMethod) {
      case 'cash':
        return cashAmount && parseFloat(cashAmount) >= amount;
      case 'qr':
        return true; // QR no requiere validación adicional
      case 'credit':
      case 'debit':
        return (
          cardNumber.length === 16 &&
          cardName.trim() !== '' &&
          expiryDate.length === 5 &&
          cvv.length === 3
        );
      default:
        return false;
    }
  };

  return (
    <Modal
      visible={true}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onCancel}
    >
      <View style={[styles.container, isDark && styles.containerDark]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
            <MaterialCommunityIcons
              name="close"
              size={24}
              color={isDark ? '#fff' : '#000'}
            />
          </TouchableOpacity>
          <Text style={[styles.title, isDark && styles.textDark]}>
            Método de Pago
          </Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content}>
          <View style={[styles.amountCard, isDark && styles.amountCardDark]}>
            <Text style={[styles.amountLabel, isDark && styles.textDark]}>
              Total a pagar
            </Text>
            <Text style={[styles.amountValue, isDark && styles.textDark]}>
              Bs. {amount.toFixed(2)}
            </Text>
          </View>

          <View style={styles.methodsContainer}>
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.methodCard,
                  selectedMethod === method.id && styles.methodCardSelected,
                  { borderColor: method.color },
                ]}
                onPress={() => setSelectedMethod(method.id)}
              >
                <View style={styles.methodHeader}>
                  <MaterialCommunityIcons
                    name={method.icon}
                    size={24}
                    color={method.color}
                  />
                  <Text style={[styles.methodName, isDark && styles.textDark]}>
                    {method.name}
                  </Text>
                </View>
                <Text style={[styles.methodDescription, isDark && styles.textDark]}>
                  {method.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {selectedMethod && renderPaymentForm()}

          {selectedMethod && (
            <View style={styles.actions}>
              <TouchableOpacity
                style={[
                  styles.payButton,
                  !isFormValid() && styles.payButtonDisabled,
                  { backgroundColor: paymentMethods.find(m => m.id === selectedMethod)?.color },
                ]}
                onPress={() => setShowConfirmation(true)}
                disabled={!isFormValid() || isProcessing}
              >
                <Text style={styles.payButtonText}>
                  {isProcessing ? 'Procesando...' : `Pagar Bs. ${amount.toFixed(2)}`}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <Modal
          visible={showConfirmation}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowConfirmation(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.confirmationModal, isDark && styles.modalDark]}>
              <Text style={[styles.confirmationTitle, isDark && styles.textDark]}>
                Confirmar Pago
              </Text>
              <Text style={[styles.confirmationAmount, isDark && styles.textDark]}>
                Bs. {amount.toFixed(2)}
              </Text>
              <Text style={[styles.confirmationMethod, isDark && styles.textDark]}>
                Método: {paymentMethods.find(m => m.id === selectedMethod)?.name}
              </Text>
              <View style={styles.confirmationActions}>
                <TouchableOpacity
                  style={[styles.confirmButton, styles.cancelConfirmButton]}
                  onPress={() => setShowConfirmation(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmButton, styles.payConfirmButton]}
                  onPress={handlePayment}
                >
                  <Text style={styles.payButtonText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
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
  closeButton: {
    padding: 5,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 34,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  amountCard: {
    backgroundColor: '#f5f5f5',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  amountCardDark: {
    backgroundColor: '#2a2a2a',
  },
  amountLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  amountValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  methodsContainer: {
    marginBottom: 20,
  },
  methodCard: {
    borderWidth: 2,
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  methodCardSelected: {
    backgroundColor: '#f0f8ff',
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  methodName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  methodDescription: {
    fontSize: 14,
    color: '#666',
    marginLeft: 34,
  },
  paymentForm: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  inputDark: {
    borderColor: '#444',
    backgroundColor: '#2a2a2a',
  },
  textDark: {
    color: '#fff',
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardField: {
    flex: 1,
    marginRight: 10,
  },
  smallInput: {
    marginBottom: 0,
  },
  changeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#34A853',
    marginTop: 10,
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  qrPlaceholder: {
    width: 200,
    height: 200,
    borderWidth: 2,
    borderColor: '#4285F4',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9ff',
  },
  qrText: {
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
  },
  qrAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 5,
    color: '#4285F4',
  },
  qrInstructions: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    marginTop: 20,
  },
  payButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  payButtonDisabled: {
    opacity: 0.5,
  },
  payButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmationModal: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 15,
    width: '80%',
    maxWidth: 300,
  },
  modalDark: {
    backgroundColor: '#2a2a2a',
  },
  confirmationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  confirmationAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#4285F4',
  },
  confirmationMethod: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  confirmationActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  confirmButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelConfirmButton: {
    backgroundColor: '#f0f0f0',
  },
  payConfirmButton: {
    backgroundColor: '#4285F4',
  },
  cancelButtonText: {
    color: '#000',
    fontWeight: 'bold',
  },
});
