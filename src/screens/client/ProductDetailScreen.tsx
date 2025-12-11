import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../../store/themeStore';
import { useCartStore } from '../../store/cartStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { PlusIcon, MinusIcon, CloseIcon } from '../../components/BootstrapIcons';
import { supabase } from '../../lib/supabase';

interface Product {
  id_producto: number;
  codigo: string;
  nombre: string;
  precio: number;
  stock: number;
  imagen_url: string | null;
  categoria: string | null;
  fecha_vencimiento: string | null;
}

interface ProductDetailScreenProps {
  route: any;
  navigation: any;
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({ route, navigation }) => {
  const { productId } = route.params;
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { addItem, getItemCount } = useCartStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    loadProduct();
  }, [productId]);

  const loadProduct = async () => {
    try {
      const { data, error } = await supabase
        .from('producto')
        .select('*')
        .eq('id_producto', productId)
        .single();

      if (error) throw error;
      setProduct(data);
    } catch (error) {
      console.error('Error loading product:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (product) {
      addItem({
        id_producto: product.id_producto,
        nombre: product.nombre,
        precio: product.precio,
        imagen_url: product.imagen_url,
        stock: product.stock,
      }, quantity);
      navigation.goBack();
    }
  };

  const incrementQuantity = () => {
    if (product && quantity < product.stock) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: theme.text }}>Producto no encontrado</Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary, marginTop: spacing.lg }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <CloseIcon size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detalle del Producto</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')} style={styles.cartButton}>
          <Ionicons name="cart-outline" size={24} color="#ffffff" />
          {getItemCount() > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{getItemCount()}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Imagen del producto */}
        <Card style={styles.imageCard}>
          {product.imagen_url ? (
            <Image
              source={{ uri: product.imagen_url }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.imagePlaceholder, { backgroundColor: theme.surface }]}>
              <Ionicons name="image-outline" size={80} color={theme.textSecondary} />
            </View>
          )}
        </Card>

        {/* Información del producto */}
        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.productName, { color: theme.text }]}>{product.nombre}</Text>
              {product.categoria && (
                <View style={[styles.categoryBadge, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.categoryText, { color: theme.textSecondary }]}>
                    {product.categoria}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.price, { color: theme.primary }]}>
              Bs {product.precio.toLocaleString()}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* Información adicional */}
          <View style={styles.infoRow}>
            <Ionicons name="cube-outline" size={20} color={theme.textSecondary} />
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Stock disponible:</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{product.stock} unidades</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="barcode-outline" size={20} color={theme.textSecondary} />
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Código:</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{product.codigo}</Text>
          </View>

          {product.fecha_vencimiento && (
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color={theme.textSecondary} />
              <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Vencimiento:</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>
                {new Date(product.fecha_vencimiento).toLocaleDateString()}
              </Text>
            </View>
          )}
        </Card>

        {/* Selector de cantidad */}
        <Card style={styles.quantityCard}>
          <Text style={[styles.quantityLabel, { color: theme.text }]}>Cantidad</Text>
          <View style={styles.quantitySelector}>
            <TouchableOpacity
              style={[styles.quantityButton, { backgroundColor: theme.surface }]}
              onPress={decrementQuantity}
              disabled={quantity <= 1}
            >
              <MinusIcon 
                size={24} 
                color={quantity <= 1 ? theme.textSecondary : theme.text} 
              />
            </TouchableOpacity>
            <Text style={[styles.quantityText, { color: theme.text }]}>{quantity}</Text>
            <TouchableOpacity
              style={[styles.quantityButton, { backgroundColor: theme.surface }]}
              onPress={incrementQuantity}
              disabled={quantity >= product.stock}
            >
              <PlusIcon 
                size={24} 
                color={quantity >= product.stock ? theme.textSecondary : theme.text} 
              />
            </TouchableOpacity>
          </View>
        </Card>

        {/* Total */}
        <Card style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>Total:</Text>
            <Text style={[styles.totalPrice, { color: theme.primary }]}>
              Bs {(product.precio * quantity).toLocaleString()}
            </Text>
          </View>
        </Card>
      </ScrollView>

      {/* Botón agregar al carrito */}
      <View style={[styles.footer, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          onPress={handleAddToCart}
          disabled={product.stock === 0}
        >
          <Ionicons name="cart" size={24} color="#ffffff" />
          <Text style={styles.addButtonText}>
            {product.stock === 0 ? 'Sin Stock' : 'Agregar al Carrito'}
          </Text>
        </TouchableOpacity>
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
  backButton: {
    padding: spacing.sm,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: fontSize.lg,
    fontWeight: '500',
    flex: 1,
    textAlign: 'center',
  },
  cartButton: {
    padding: spacing.sm,
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: '#ffffff',
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  scrollContent: {
    padding: spacing.lg,
  },
  imageCard: {
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 300,
    borderRadius: borderRadius.md,
  },
  imagePlaceholder: {
    width: '100%',
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: borderRadius.md,
  },
  infoCard: {
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  productName: {
    fontSize: fontSize.xl,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  categoryText: {
    fontSize: fontSize.sm,
  },
  price: {
    fontSize: fontSize.xxl,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginVertical: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  infoLabel: {
    fontSize: fontSize.md,
    marginLeft: spacing.sm,
    flex: 1,
  },
  infoValue: {
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  quantityCard: {
    marginBottom: spacing.lg,
    padding: spacing.lg,
  },
  quantityLabel: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: fontSize.xxl,
    fontWeight: '500',
    marginHorizontal: spacing.xl,
    minWidth: 40,
    textAlign: 'center',
  },
  totalCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: fontSize.lg,
  },
  totalPrice: {
    fontSize: fontSize.xxl,
    fontWeight: '500',
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.md,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginLeft: spacing.sm,
  },
  button: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: fontSize.md,
    fontWeight: '500',
  },
});
