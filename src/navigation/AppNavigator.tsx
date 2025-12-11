import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { useCartStore } from '../store/cartStore';
import { lightTheme, darkTheme, spacing, fontSize } from '../constants/theme';
import { Loading } from '../components/Loading';
import { HouseIcon, BackpackIcon, PersonIcon, PeopleIcon, PlusIcon, SendIcon, BicycleIcon, ClockIcon, CartIcon, ChecklistIcon } from '../components/BootstrapIcons';

// Ventana de autenticación
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';

// Pantalla de empleados
import { EmployeeHomeScreen } from '../screens/employee/EmployeeHomeScreen';
import { OrdersScreen } from '../screens/employee/OrdersScreen';
import { AttendanceScreen } from '../screens/employee/AttendanceScreen';

// Pantalla de administradores
import { AdminHomeScreen } from '../screens/admin/AdminHomeScreen';
import { InventoryScreen } from '../screens/admin/InventoryScreen';
import { AllAttendanceScreen } from '../screens/admin/AllAttendanceScreen';
import { UsersManagementScreen } from '../screens/admin/UsersManagementScreen';
import { AssignDeliveriesScreen } from '../screens/admin/AssignDeliveriesScreen';

// Pantalla de clientes
import { ClientHomeScreen } from '../screens/client/ClientHomeScreen';
import { CartScreen } from '../screens/client/CartScreen';
import { ProductDetailScreen } from '../screens/client/ProductDetailScreen';
import { MyOrdersScreen } from '../screens/client/MyOrdersScreen';
import OrderCheckoutScreen from '../screens/OrderCheckoutScreen';

// Pantalla de repartidores
import { DeliveryHomeScreen } from '../screens/delivery/DeliveryHomeScreen';
import { DeliveryMapScreen } from '../screens/delivery/DeliveryMapScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Navegación para administradores
const AdminTabNavigator = () => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          height: 80,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          marginBottom: 5,
        },
        headerStyle: {
          backgroundColor: theme.primary,
        },
        headerTintColor: '#ffffff',
      }}
    >
      <Tab.Screen
        name="Home"
        component={AdminHomeScreen}
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color }) => <HouseIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Inventory"
        component={InventoryScreen}
        options={{
          title: 'Inventario',
          tabBarIcon: ({ color }) => <BackpackIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="AllAttendance"
        component={AllAttendanceScreen}
        options={{
          title: 'Asistencia',
          tabBarIcon: ({ color }) => <PeopleIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Users"
        component={UsersManagementScreen}
        options={{
          title: 'Usuarios',
          tabBarIcon: ({ color }) => <PlusIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="AssignDeliveries"
        component={AssignDeliveriesScreen}
        options={{
          title: 'Asignar Repartos',
          tabBarIcon: ({ color }) => <SendIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          title: 'Repartos',
          tabBarIcon: ({ color }) => <BicycleIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          title: 'Mi Asistencia',
          tabBarIcon: ({ color }) => <ClockIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <PersonIcon size={24} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

// Navegación para empleados
const EmployeeTabNavigator = () => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
        headerStyle: {
          backgroundColor: theme.primary,
        },
        headerTintColor: '#ffffff',
      }}
    >
      <Tab.Screen
        name="Home"
        component={EmployeeHomeScreen}
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color }) => <HouseIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          title: 'Repartos',
          tabBarIcon: ({ color }) => <BicycleIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          title: 'Asistencia',
          tabBarIcon: ({ color }) => <ClockIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <PersonIcon size={24} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

// Stack Navigator para Delivery Home (incluye mapa)
const DeliveryHomeStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DeliveryHomeMain" component={DeliveryHomeScreen} />
      <Stack.Screen name="DeliveryMap" component={DeliveryMapScreen} />
    </Stack.Navigator>
  );
};

// Navegación para repartidores
const DeliveryTabNavigator = () => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          height: 80,
          padding: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          marginBottom: 5,
        },
        headerStyle: {
          backgroundColor: theme.primary,
        },
        headerTintColor: '#ffffff',
        tabBarShowLabel: true,
      }}
    >
      <Tab.Screen
        name="DeliveryHome"
        component={DeliveryHomeStackNavigator}
        options={{
          title: 'Repartos',
          tabBarIcon: ({ color }) => <BicycleIcon size={24} color={color} />,
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          title: 'Mi Asistencia',
          tabBarIcon: ({ color }) => <ClockIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <PersonIcon size={24} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

// Stack Navigator para Home (incluye detalle de producto y checkout)
const HomeStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={ClientHomeScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="OrderCheckout" component={OrderCheckoutScreen} />
    </Stack.Navigator>
  );
};

// Navegación para clientes
const ClientTabNavigator = () => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackNavigator}
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color }) => <HouseIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: 'Carrito',
          tabBarIcon: ({ color }) => <CartIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="MyOrders"
        component={ClientOrdersScreen}
        options={{
          title: 'Mis Pedidos',
          tabBarIcon: ({ color }) => <ChecklistIcon size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <PersonIcon size={24} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

// Pantalla de perfil compartida
const ProfileScreen = ({ navigation }: any) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user, signOut } = useAuthStore();
  const { setTheme, mode } = useThemeStore();
  const [showPaymentMethods, setShowPaymentMethods] = useState(false);

  const paymentMethods = [
    { id: 'cash', name: 'Efectivo', icon: 'cash-outline', color: '#34A853' },
    { id: 'qr', name: 'QR', icon: 'qr-code-outline', color: '#4285F4' },
    { id: 'credit', name: 'Tarjeta de Crédito', icon: 'card-outline', color: '#EA4335' },
    { id: 'debit', name: 'Tarjeta de Débito', icon: 'card-outline', color: '#FBBC04' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ backgroundColor: theme.primary, paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl }}>
        <Text style={{ color: '#ffffff', fontSize: fontSize.xxl, fontWeight: '500' }}>
          Perfil
        </Text>
      </View>
      <View style={{ padding: 20 }}>
      <Text style={{ color: theme.text, marginBottom: 10 }}>Nombre: {user?.nombre}</Text>
      <Text style={{ color: theme.text, marginBottom: 10 }}>Usuario: {user?.usuario}</Text>
      <Text style={{ color: theme.text, marginBottom: 20 }}>Rol: {user?.rol}</Text>
      
      {/* Métodos de Pago - Solo para clientes */}
      {user?.rol === 'cliente' && (
        <View style={{ marginBottom: 20 }}>
          <TouchableOpacity
            style={{ 
              backgroundColor: theme.surface, 
              padding: 15, 
              borderRadius: 8, 
              marginBottom: 10,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
            onPress={() => setShowPaymentMethods(!showPaymentMethods)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="card" size={20} color={theme.primary} />
              <Text style={{ color: theme.text, marginLeft: 10, fontSize: 16, fontWeight: '500' }}>
                Métodos de Pago
              </Text>
            </View>
            <Ionicons 
              name={showPaymentMethods ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={theme.textSecondary} 
            />
          </TouchableOpacity>

          {showPaymentMethods && (
            <View style={{ backgroundColor: theme.surface, borderRadius: 8, padding: 10 }}>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 12,
                    borderRadius: 6,
                    marginBottom: 5,
                    backgroundColor: isDark ? '#2a2a2a' : '#f8f9fa'
                  }}
                  onPress={() => {
                    // Aquí puedes agregar lógica para configurar el método de pago
                    console.log('Método de pago seleccionado:', method.name);
                  }}
                >
                  <Ionicons name={method.icon as any} size={20} color={method.color} />
                  <Text style={{ color: theme.text, marginLeft: 12, fontSize: 16 }}>
                    {method.name}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}
      
      <TouchableOpacity
        style={{ backgroundColor: theme.primary, padding: 15, borderRadius: 8, marginBottom: 10 }}
        onPress={() => {
          let nextMode: 'light' | 'dark' | 'auto';
          if (mode === 'light') {
            nextMode = 'dark';
          } else if (mode === 'dark') {
            nextMode = 'auto';
          } else {
            nextMode = 'light';
          }
          setTheme(nextMode);
        }}
      >
        <Text style={{ color: '#ffffff', textAlign: 'center' }}>
          Tema: {mode === 'light' ? 'Claro' : mode === 'dark' ? 'Oscuro' : 'Automático'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={{ backgroundColor: theme.error, padding: 15, borderRadius: 8 }}
        onPress={signOut}
      >
        <Text style={{ color: '#ffffff', textAlign: 'center' }}>Cerrar Sesión</Text>
      </TouchableOpacity>
      </View>
    </View>
  );
};

// Usar la pantalla completa de pedidos
const ClientOrdersScreen = MyOrdersScreen;

export const AppNavigator = () => {
  const { user, isLoading, loadUser, isAuthenticated } = useAuthStore();
  const { loadTheme } = useThemeStore();
  const { loadCart } = useCartStore();

  useEffect(() => {
    const initialize = async () => {
      await loadTheme();
      await loadUser();
      await loadCart();
    };
    initialize();
  }, []);

  if (isLoading) {
    return <Loading />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : user?.rol === 'admin' ? (
          <Stack.Screen name="AdminApp" component={AdminTabNavigator} />
        ) : user?.rol === 'repartidor' ? (
          <Stack.Screen name="DeliveryApp" component={DeliveryTabNavigator} />
        ) : user?.rol === 'empleado' && user?.tipo_cargo === 'repartidor' ? (
          <Stack.Screen name="DeliveryApp" component={DeliveryTabNavigator} />
        ) : user?.rol === 'empleado' ? (
          <Stack.Screen name="EmployeeApp" component={EmployeeTabNavigator} />
        ) : (
          <Stack.Screen name="ClientApp" component={ClientTabNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
