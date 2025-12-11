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

export default function PaymentScreenImproved({ amount, onPaymentComplete, onCancel }: PaymentScreenProps) {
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

  const handleMethodSelect = (method: PaymentMethod) => {
    setSelectedMethod(method);
  };

  const handlePaymentSubmit = async () => {
    if (!selectedMethod) {
      Alert.alert('Error', 'Por favor selecciona un método de pago');
      return;
    }

    setIsProcessing(true);

    // Simular procesamiento de pago
    setTimeout(() => {
      let paymentData: any = {
        method: selectedMethod,
        amount: amount,
        timestamp: new Date().toISOString(),
      };

      // Validar datos según método
      if (selectedMethod === 'cash') {
        if (!cashAmount || parseFloat(cashAmount) < amount) {
          Alert.alert('Error', 'Monto insuficiente');
          setIsProcessing(false);
          return;
        }
        paymentData.cashAmount = parseFloat(cashAmount);
        paymentData.change = parseFloat(cashAmount) - amount;
      } else if (selectedMethod === 'credit' || selectedMethod === 'debit') {
        if (!cardNumber || !cardName || !expiryDate || !cvv) {
          Alert.alert('Error', 'Por favor completa todos los datos de la tarjeta');
          setIsProcessing(false);
          return;
        }
        paymentData.cardNumber = cardNumber;
        paymentData.cardName = cardName;
        paymentData.expiryDate = expiryDate;
        paymentData.cvv = cvv;
      } else if (selectedMethod === 'qr') {
        paymentData.qrCode = 'QR_SIMULADO_' + Date.now();
      }

      setIsProcessing(false);
      setShowConfirmation(true);
    }, 2000);
  };

  const handleConfirmPayment = () => {
    const paymentData = {
      method: selectedMethod,
      amount: amount,
      timestamp: new Date().toISOString(),
    };

    if (selectedMethod === 'cash') {
      paymentData.cashAmount = parseFloat(cashAmount);
      paymentData.change = parseFloat(cashAmount) - amount;
    } else if (selectedMethod === 'credit' || selectedMethod === 'debit') {
      paymentData.cardNumber = cardNumber;
      paymentData.cardName = cardName;
      paymentData.expiryDate = expiryDate;
      paymentData.cvv = cvv;
    } else if (selectedMethod === 'qr') {
      paymentData.qrCode = 'QR_SIMULADO_' + Date.now();
    }

    onPaymentComplete(paymentData);
  };

  const renderPaymentForm = () => {
    if (!selectedMethod) return null;

    switch (selectedMethod) {
      case 'cash':
        return (
          <View style={[styles.paymentForm, isDark && styles.paymentFormDark]}>
            <Text style={[styles.formTitle, isDark && styles.textDark]}>
              Pago en Efectivo
            </Text>
            <Text style={[styles.formLabel, isDark && styles.textDark]}>
              Monto a pagar: Bs. {amount.toFixed(2)}
            </Text>
            <TextInput
              style={[styles.textInput, isDark && styles.textInputDark]}
              placeholder="Cantidad con la que pagas"
              value={cashAmount}
              onChangeText={setCashAmount}
              keyboardType="numeric"
              placeholderTextColor={isDark ? '#999' : '#666'}
            />
            {cashAmount && parseFloat(cashAmount) > amount && (
              <Text style={[styles.changeText, isDark && styles.textDark]}>
                Cambio: Bs. {(parseFloat(cashAmount) - amount).toFixed(2)}
              </Text>
            )}
          </View>
        );

      case 'credit':
      case 'debit':
        return (
          <View style={[styles.paymentForm, isDark && styles.paymentFormDark]}>
            <Text style={[styles.formTitle, isDark && styles.textDark]}>
              Pago con {selectedMethod === 'credit' ? 'Tarjeta de Crédito' : 'Tarjeta de Débito'}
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
                  Bs. {amount.toFixed(2)}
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

  if (showConfirmation) {
    return (
      <View style={[styles.container, isDark && styles.containerDark]}>
        <View style={[styles.confirmationContainer, isDark && styles.confirmationContainerDark]}>
          <MaterialCommunityIcons name="check-circle" size={80} color="#34A853" />
          <Text style={[styles.confirmationTitle, isDark && styles.textDark]}>
            ¡Pago Autorizado!
          </Text>
          <Text style={[styles.confirmationMessage, isDark && styles.textDark]}>
            El pago de Bs. {amount.toFixed(2)} ha sido procesado exitosamente
          </Text>
          <TouchableOpacity
            style={[styles.confirmButton, { backgroundColor: '#34A853' }]}
            onPress={handleConfirmPayment}
          >
            <Text style={styles.confirmButtonText}>Confirmar Pedido</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Modal
      visible={true}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onCancel}
    >
      <View style={[styles.container, isDark && styles.containerDark]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel}>
            <MaterialCommunityIcons name="close" size={24} color={isDark ? '#fff' : '#000'} />
          </TouchableOpacity>
          <Text style={[styles.title, isDark && styles.textDark]}>Métodos de Pago</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content}>
          <View style={[styles.methodsContainer, isDark && styles.methodsContainerDark]}>
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.methodCard,
                  isDark && styles.methodCardDark,
                  selectedMethod === method.id && styles.selectedMethod
                ]}
                onPress={() => handleMethodSelect(method.id)}
              >
                <MaterialCommunityIcons name={method.icon} size={30} color={method.color} />
                <Text style={[styles.methodName, isDark && styles.textDark]}>
                  {method.name}
                </Text>
                <Text style={[styles.methodDescription, isDark && styles.textDark]}>
                  {method.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {renderPaymentForm()}

          {selectedMethod && (
            <TouchableOpacity
              style={[styles.payButton, isDark && styles.payButtonDark]}
              onPress={handlePaymentSubmit}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <Text style={styles.payButtonText}>Procesando...</Text>
              ) : (
                <Text style={styles.payButtonText}>
                  {selectedMethod === 'cash' ? 'Calcular Pago' : 'Pagar Ahora'}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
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
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  textDark: {
    color: '#fff',
  },
  placeholder: {
    width: 24,
  },
  content: {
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
  methodDescription: {
    fontSize: 14,
    color: '#666',
    marginLeft: 15,
    flex: 1,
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
  confirmationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  confirmationContainerDark: {
    backgroundColor: '#1a1a1a',
  },
  confirmationTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#333',
  },
  confirmationMessage: {
    fontSize: 16,
    textAlign: 'center',
    color: '#666',
    marginBottom: 30,
  },
  confirmButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
