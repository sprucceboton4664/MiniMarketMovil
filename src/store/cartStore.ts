import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CartItem {
  id_producto: number;
  nombre: string;
  precio: number;
  cantidad: number;
  imagen_url: string | null;
  stock: number;
}

interface CartState {
  items: CartItem[];
  total: number;
  deliveryType: 'Recoger en tienda' | 'Entrega a domicilio';
  deliveryAddress: string;
  
  // Actions
  addItem: (product: Omit<CartItem, 'cantidad'>, cantidad?: number) => void;
  removeItem: (id_producto: number) => void;
  updateQuantity: (id_producto: number, cantidad: number) => void;
  clearCart: () => void;
  loadCart: () => Promise<void>;
  getItemCount: () => number;
  setDeliveryType: (type: 'Recoger en tienda' | 'Entrega a domicilio') => void;
  setDeliveryAddress: (address: string) => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  total: 0,
  deliveryType: 'Recoger en tienda',
  deliveryAddress: '',

  addItem: (product, cantidad = 1) => {
    const items = get().items;
    const existingItem = items.find(item => item.id_producto === product.id_producto);

    let newItems: CartItem[];
    
    if (existingItem) {
      const newCantidad = existingItem.cantidad + cantidad;
      if (newCantidad > product.stock) {
        return; // No agregar si excede el stock
      }
      newItems = items.map(item =>
        item.id_producto === product.id_producto
          ? { ...item, cantidad: newCantidad }
          : item
      );
    } else {
      if (cantidad > product.stock) {
        return; // No agregar si excede el stock
      }
      newItems = [...items, { ...product, cantidad }];
    }

    const total = newItems.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    
    set({ items: newItems, total });
    AsyncStorage.setItem('cart', JSON.stringify(newItems));
  },

  removeItem: (id_producto) => {
    const newItems = get().items.filter(item => item.id_producto !== id_producto);
    const total = newItems.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    
    set({ items: newItems, total });
    AsyncStorage.setItem('cart', JSON.stringify(newItems));
  },

  updateQuantity: (id_producto, cantidad) => {
    if (cantidad <= 0) {
      get().removeItem(id_producto);
      return;
    }

    const newItems = get().items.map(item => {
      if (item.id_producto === id_producto) {
        if (cantidad > item.stock) {
          return item; // No actualizar si excede el stock
        }
        return { ...item, cantidad };
      }
      return item;
    });

    const total = newItems.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    
    set({ items: newItems, total });
    AsyncStorage.setItem('cart', JSON.stringify(newItems));
  },

  clearCart: () => {
    set({ items: [], total: 0 });
    AsyncStorage.removeItem('cart');
  },

  loadCart: async () => {
    try {
      const cartData = await AsyncStorage.getItem('cart');
      if (cartData) {
        const items = JSON.parse(cartData);
        const total = items.reduce((sum: number, item: CartItem) => sum + (item.precio * item.cantidad), 0);
        set({ items, total });
      }
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  },

  getItemCount: () => {
    return get().items.reduce((sum, item) => sum + item.cantidad, 0);
  },

  setDeliveryType: (type) => {
    set({ deliveryType: type });
  },

  setDeliveryAddress: (address) => {
    set({ deliveryAddress: address });
  },
}));
