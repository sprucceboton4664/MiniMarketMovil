import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useCartStore } from '../../store/cartStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../../constants/theme';
import { Card } from '../../components/Card';
import { PlusIcon, CartIcon } from '../../components/BootstrapIcons';
import { supabase } from '../../lib/supabase';

interface Product {
  id_producto: number;
  nombre: string;
  precio: number;
  stock: number;
  imagen_url: string | null;
  categoria: string | null;
}

interface Promotion {
  id_promocion: number;
  id_producto: number;
  nombre_producto: string;
  precio_original: number;
  descuento_porcentaje: number;
  precio_con_descuento: number;
  fecha_fin: string;
}

interface ClientHomeScreenProps {
  navigation: any;
}

export const ClientHomeScreen: React.FC<ClientHomeScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { user } = useAuthStore();
  const { addItem, getItemCount } = useCartStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      // Cargar productos
      const { data: productsData, error: productsError } = await supabase
        .from('producto')
        .select('*')
        .gt('stock', 0)
        .order('nombre');

      if (productsError) throw productsError;
      setProducts(productsData || []);

      // Cargar promociones activas
      const { data: promocionesData, error: promocionesError } = await supabase
        .from('promocion')
        .select(`
          id_promocion,
          descuento,
          fecha_fin,
          producto:id_producto (
            id_producto,
            nombre,
            precio
          )
        `)
        .gte('fecha_fin', new Date().toISOString().split('T')[0]);

      if (!promocionesError && promocionesData) {
        const formattedPromotions = promocionesData
          .filter((p: any) => p.producto)
          .map((p: any) => ({
            id_promocion: p.id_promocion,
            id_producto: p.producto.id_producto,
            nombre_producto: p.producto.nombre,
            precio_original: p.producto.precio,
            descuento_porcentaje: p.descuento,
            precio_con_descuento: Math.round(p.producto.precio * (1 - p.descuento / 100)),
            fecha_fin: p.fecha_fin,
          }));
        setPromotions(formattedPromotions);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAddToCart = (product: Product) => {
    addItem({
      id_producto: product.id_producto,
      nombre: product.nombre,
      precio: product.precio,
      imagen_url: product.imagen_url,
      stock: product.stock,
    });
  };

  const filteredProducts = products.filter(product =>
    product.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (product.categoria && product.categoria.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const renderPromotion = (promo: Promotion) => (
    <Card key={promo.id_promocion} style={styles.promoCard}>
      <View style={styles.promoContent}>
        <View style={styles.promoInfo}>
          <Text style={[styles.promoName, { color: theme.text }]}>
            {promo.nombre_producto}
          </Text>
          <View style={styles.priceRow}>
            <Text style={[styles.originalPrice, { color: theme.textSecondary }]}>
              Bs {promo.precio_original}
            </Text>
            <Text style={[styles.discountPrice, { color: theme.error }]}>
              Bs {promo.precio_con_descuento}
            </Text>
          </View>
          <View style={[styles.discountBadge, { backgroundColor: theme.error }]}>
            <Text style={styles.discountText}>
              -{promo.descuento_porcentaje}%
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );

  const renderProduct = (product: Product) => (
    <Card key={product.id_producto} style={styles.productCard}>
      <TouchableOpacity
        onPress={() => navigation.navigate('ProductDetail', { productId: product.id_producto })}
        activeOpacity={0.7}
      >
        {product.imagen_url ? (
          <Image
            source={{ uri: product.imagen_url }}
            style={styles.productImage}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.productImagePlaceholder, { backgroundColor: theme.surface }]}>
            <Ionicons name="image-outline" size={48} color={theme.textSecondary} />
          </View>
        )}

        <View style={styles.productInfo}>
          <Text style={[styles.productName, { color: theme.text }]} numberOfLines={2}>
            {product.nombre}
          </Text>
          {product.categoria && (
            <Text style={[styles.productCategory, { color: theme.textSecondary }]}>
              {product.categoria}
            </Text>
          )}
          <View style={styles.productFooter}>
            <Text style={[styles.productPrice, { color: theme.primary }]}>
              Bs {product.precio.toLocaleString()}
            </Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.primary }]}
              onPress={() => handleAddToCart(product)}
            >
              <PlusIcon size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Card>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Hola,</Text>
            <Text style={styles.userName}>{user?.nombre}</Text>
          </View>
          <TouchableOpacity
            style={styles.cartButton}
            onPress={() => navigation.navigate('Cart')}
          >
            <CartIcon size={28} color="#ffffff" />
            {getItemCount() > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{getItemCount()}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={[styles.searchContainer, { backgroundColor: 'rgba(255, 255, 255, 0.95)' }]}>
          <Ionicons name="search" size={20} color="#666666" />
          <TextInput
            style={[styles.searchInput, { color: '#000000' }]}
            placeholder="Buscar productos..."
            placeholderTextColor="#999999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {promotions.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              🔥 Promociones Activas
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {promotions.map(renderPromotion)}
            </ScrollView>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Productos
          </Text>
          <View style={styles.productsGrid}>
            {filteredProducts.map(renderProduct)}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  greeting: {
    color: '#ffffff',
    fontSize: fontSize.md,
    opacity: 0.9,
  },
  userName: {
    color: '#ffffff',
    fontSize: fontSize.xl,
    fontWeight: '500',
  },
  cartButton: {
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fontSize.md,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.xl,
    fontWeight: '500',
    marginBottom: spacing.md,
  },
  promoCard: {
    width: 280,
    marginRight: spacing.md,
  },
  promoContent: {
    flexDirection: 'row',
  },
  promoInfo: {
    flex: 1,
  },
  promoName: {
    fontSize: fontSize.lg,
    fontWeight: '500',
    marginBottom: spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  originalPrice: {
    fontSize: fontSize.md,
    textDecorationLine: 'line-through',
  },
  discountPrice: {
    fontSize: fontSize.xl,
    fontWeight: '500',
  },
  discountBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  discountText: {
    color: '#ffffff',
    fontSize: fontSize.sm,
    fontWeight: '500',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  productCard: {
    width: '47%',
    padding: 0,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 120,
  },
  productImagePlaceholder: {
    width: '100%',
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
    padding: spacing.sm,
  },
  productName: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    marginBottom: spacing.xs,
    minHeight: 32,
  },
  productCategory: {
    fontSize: fontSize.xs,
    marginBottom: spacing.sm,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: fontSize.md,
    fontWeight: '500',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
