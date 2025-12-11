import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Switch,
  Alert,
  Platform,
  Dimensions,
  Linking
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, LatLng, Region, MapViewProps } from 'react-native-maps';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import Constants from 'expo-constants';

// Definir tipos para los marcadores
type MarkerType = {
  id: string;
  coordinate: LatLng;
  name: string;
  description: string;
  isCustom?: boolean;
  color?: string;
};

type RouteColor = {
  name: string;
  color: string;
};

const GOOGLE_MAPS_APIKEY = Constants.expoConfig?.extra?.googleMapsApiKey || 'AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk';

// Log para verificar que la API key se está cargando correctamente
console.log('Google Maps API Key:', GOOGLE_MAPS_APIKEY ? 'Cargada correctamente' : 'No se pudo cargar');

// Configuración inicial del mapa centrada en Sucre, Bolivia
const INITIAL_REGION: Region = {
  latitude: -19.04787,
  longitude: -65.25966,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const ARRIVAL_THRESHOLD = 50;

export default function MapScreen() {
  // Estados principales
  const mapRef = useRef<MapView>(null);
  const [currentLocation, setCurrentLocation] = useState<LatLng | null>(null);
  const [destination, setDestination] = useState<LatLng | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [hasArrived, setHasArrived] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<LatLng[]>([]);
  const [customMarkers, setCustomMarkers] = useState<MarkerType[]>([]);
  const [markerIdCounter, setMarkerIdCounter] = useState(1);
  
  // Estados de personalización
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [routeColor, setRouteColor] = useState('#4285F4');
  const [showCustomization, setShowCustomization] = useState(false);
  const [markerColors, setMarkerColors] = useState({
    origin: '#34A853',
    destination: '#EA4335'
  });
  
  // Lugares predefinidos de Sucre
  const predefinedPlaces = [
    {
      id: 1,
      name: 'Plaza 25 de Mayo',
      coordinate: { latitude: -19.04787, longitude: -65.25966 },
      description: 'Plaza principal de Sucre'
    },
    {
      id: 2,
      name: 'Univalle',
      coordinate: { latitude: -19.02756, longitude: -65.25964 },
      description: 'Universidad del Valle'
    },
    {
      id: 3,
      name: 'Mirador de La Recoleta',
      coordinate: { latitude: -19.05473, longitude: -65.25350 },
      description: 'Mirador con vista panorámica de Sucre'
    },
    {
      id: 4,
      name: 'Cementerio General',
      coordinate: { latitude: -19.05243, longitude: -65.26861 },
      description: 'Cementerio histórico de Sucre'
    },
    {
      id: 5,
      name: 'La Gobernación',
      coordinate: { latitude: -19.04815, longitude: -65.26010 },
      description: 'Sede del gobierno departamental'
    }
  ];
  
  // Monitorear cambios en el color de ruta
  useEffect(() => {
    if (routeCoordinates.length > 0) {
      console.log('🎨 Color de ruta actual:', routeColor);
      console.log('📍 Puntos de ruta:', routeCoordinates.length);
    }
  }, [routeColor, routeCoordinates]);
  
  // Solicitar permisos y obtener ubicación
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permiso denegado', 'Se necesita acceso a la ubicación');
        return;
      }
      
      // Obtener ubicación inicial
      let location = await Location.getCurrentPositionAsync({});
      setCurrentLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });
      
      // Observar cambios de ubicación
      Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10
        },
        (location) => {
          const newLocation = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          };
          setCurrentLocation(newLocation);
          
          // Verificar si llegó al destino
          if (destination && !hasArrived) {
            const dist = calculateDistance(newLocation, destination);
            if (dist < ARRIVAL_THRESHOLD) {
              handleArrival();
            }
          }
        }
      );
    })();
  }, [destination, hasArrived]);
  
  // Calcular distancia entre dos puntos (fórmula de Haversine)
  const calculateDistance = (point1, point2) => {
    const R = 6371e3;
    const φ1 = point1.latitude * Math.PI / 180;
    const φ2 = point2.latitude * Math.PI / 180;
    const Δφ = (point2.latitude - point1.latitude) * Math.PI / 180;
    const Δλ = (point2.longitude - point1.longitude) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c;
  };
  
  // Manejar llegada al destino
  const handleArrival = async () => {
    setHasArrived(true);
    setShowSuccessModal(true);
  };
  
  // Decodificar polyline de Google
  const decodePolyline = (encoded) => {
    const poly = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;

    while (index < len) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      poly.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5
      });
    }
    return poly;
  };

  // Obtener ruta desde OSRM (Open Source Routing Machine)
  const getDirections = async (origin, destination) => {
    try {
      console.log('🚀 Iniciando cálculo de ruta...');
      console.log('📍 Origen:', origin);
      console.log('📍 Destino:', destination);
      
      const originStr = `${origin.longitude},${origin.latitude}`;
      const destStr = `${destination.longitude},${destination.latitude}`;
      
      const url = `https://router.project-osrm.org/route/v1/driving/${originStr};${destStr}?overview=full&geometries=polyline`;
      console.log('🌐 URL OSRM:', url);
      
      const response = await fetch(url);
      const data = await response.json();
      console.log('📦 Respuesta OSRM:', data.code);
      
      if (data.code === 'Ok' && data.routes.length > 0) {
        const route = data.routes[0];
        
        const points = decodePolyline(route.geometry);
        console.log('🔄 Polyline decodificado:', points.length, 'puntos');
        
        setRouteCoordinates(points);
        console.log('✅ routeCoordinates actualizado');
        
        setDistance(route.distance / 1000);
        setDuration(route.duration / 60);
        
        console.log('✅ Ruta calculada con OSRM:', {
          distancia: `${(route.distance / 1000).toFixed(2)} km`,
          duracion: `${Math.round(route.duration / 60)} min`,
          puntos: points.length
        });
      } else {
        console.log('❌ Error en OSRM:', data.code);
        console.log('📦 Respuesta completa:', JSON.stringify(data, null, 2));
        Alert.alert(
          'Error al calcular ruta',
          `No se pudo calcular la ruta.\nCódigo: ${data.code}\n\nVerifica tu conexión a internet.`
        );
      }
    } catch (error) {
      console.error('❌ Error al obtener direcciones desde OSRM:', error);
      Alert.alert(
        'Error de conexión',
        'No se pudo conectar con el servicio de rutas OSRM.\n\nVerifica tu conexión a internet.'
      );
    }
  };

  // Seleccionar destino
  const selectDestination = (place) => {
    console.log('📍 Destino seleccionado:', place.name);
    console.log('📍 Coordenadas destino:', place.coordinate);
    console.log('📍 Ubicación actual:', currentLocation);
    
    setDestination(place.coordinate);
    setHasArrived(false);
    
    if (currentLocation) {
      console.log('🗺️ Calculando ruta con OSRM...');
      getDirections(currentLocation, place.coordinate);
      
      if (mapRef.current) {
        mapRef.current.fitToCoordinates(
          [currentLocation, place.coordinate],
          {
            edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
            animated: true
          }
        );
      }
    } else {
      console.log('⚠️ No hay ubicación actual disponible');
      Alert.alert(
        'Ubicación no disponible',
        'Esperando tu ubicación GPS. Intenta de nuevo en unos segundos.'
      );
    }
  };
  
  // Limpiar navegación
  const clearNavigation = () => {
    setDestination(null);
    setHasArrived(false);
    setDistance(null);
    setDuration(null);
    setRouteCoordinates([]);
  };
  
  // Cerrar modal de éxito
  const closeSuccessModal = () => {
    setShowSuccessModal(false);
  };
  
  // Manejar toque en el mapa para crear marcador personalizado
  const handleMapPress = (event) => {
    const { coordinate } = event.nativeEvent;
    
    const newMarker = {
      id: `custom-${markerIdCounter}`,
      coordinate: coordinate,
      name: `Marcador ${markerIdCounter}`,
      description: `Lat: ${coordinate.latitude.toFixed(5)}, Lng: ${coordinate.longitude.toFixed(5)}`,
      isCustom: true,
      color: '#FF6B6B'
    };
    
    setCustomMarkers([...customMarkers, newMarker]);
    setMarkerIdCounter(markerIdCounter + 1);
  };
  
  // Eliminar marcador personalizado
  const removeCustomMarker = (markerId) => {
    setCustomMarkers(customMarkers.filter(marker => marker.id !== markerId));
  };
  
  // Limpiar todos los marcadores personalizados
  const clearCustomMarkers = () => {
    setCustomMarkers([]);
    setMarkerIdCounter(1);
  };
  
  // Usar marcador personalizado como destino
  const selectCustomMarker = (marker) => {
    console.log('📍 Marcador personalizado seleccionado:', marker.name);
    console.log('📍 Coordenadas destino:', marker.coordinate);
    console.log('📍 Ubicación actual:', currentLocation);
    
    setDestination(marker.coordinate);
    setHasArrived(false);
    
    if (currentLocation) {
      console.log('🗺️ Calculando ruta con OSRM...');
      getDirections(currentLocation, marker.coordinate);
      
      if (mapRef.current) {
        mapRef.current.fitToCoordinates(
          [currentLocation, marker.coordinate],
          {
            edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
            animated: true
          }
        );
      }
    } else {
      console.log('⚠️ No hay ubicación actual disponible');
      Alert.alert(
        'Ubicación no disponible',
        'Esperando tu ubicación GPS. Intenta de nuevo en unos segundos.'
      );
    }
  };
  
  // Colores de ruta disponibles
  const routeColors = [
    { name: 'Azul', color: '#4285F4' },
    { name: 'Rojo', color: '#EA4335' },
    { name: 'Verde', color: '#34A853' },
    { name: 'Naranja', color: '#FBBC04' },
    { name: 'Morado', color: '#9C27B0' },
    { name: 'Rosa', color: '#E91E63' }
  ];

  // Verificar si la API key está disponible
  if (!GOOGLE_MAPS_APIKEY) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          Error: No se pudo cargar la API key de Google Maps. Por favor, verifica tu configuración.
        </Text>
      </View>
    );
  }

  // Manejador de cuando el mapa está listo
  const handleMapReady = () => {
    console.log('Mapa listo');
    setMapReady(true);
    if (!mapRef.current) {
      console.error('MapView reference is not available');
      return;
    }
    // Aquí puedes agregar lógica adicional cuando el mapa esté listo
  };

  return (
    <View style={styles.container}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <View style={styles.mapContainer}>
        {Constants.appOwnership === 'expo' ? (
          <View style={styles.expoFallback}>
            <Text style={styles.fallbackText}>
              Estás usando Expo Go. Google Maps nativo no está disponible aquí.
            </Text>
            <TouchableOpacity
              style={styles.openButton}
              onPress={() => {
                const target = destination || currentLocation || INITIAL_REGION;
                const lat = target.latitude;
                const lng = target.longitude;
                const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
                Linking.openURL(url).catch(err => console.error('Error abriendo URL', err));
              }}
            >
              <Text style={styles.openButtonText}>Abrir en Google Maps</Text>
            </TouchableOpacity>
            <Text style={styles.noteText}>
              Si necesitas el mapa integrado en la app, crea un dev client o una build nativa.
            </Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={INITIAL_REGION}
            showsUserLocation={true}
            showsMyLocationButton={true}
            onMapReady={handleMapReady}
            onMapLoaded={() => console.log('Mapa completamente cargado')}
            customMapStyle={isDarkMode ? [] : undefined}
            loadingEnabled={true}
            loadingIndicatorColor="#666666"
            loadingBackgroundColor="#f8f8f8"
          >
          {/* Marcador de ubicación actual */}
          {currentLocation && (
            <Marker
              coordinate={currentLocation}
              title="Mi Ubicación"
              pinColor={markerColors.origin}
            />
          )}
          
          {/* Marcador de destino */}
          {destination && (
            <Marker
              coordinate={destination}
              title="Destino"
              pinColor={markerColors.destination}
            />
          )}
          
          {/* Marcadores de lugares predefinidos */}
          {!destination && predefinedPlaces.map((place) => (
            <Marker
              key={place.id}
              coordinate={place.coordinate}
              title={place.name}
              description={place.description}
              onPress={() => selectDestination(place)}
            />
          ))}
          
          {/* Marcadores personalizados creados por el usuario */}
          {customMarkers.map((marker) => (
            <Marker
              key={marker.id}
              coordinate={marker.coordinate}
              title={marker.name}
              description={marker.description}
              pinColor={marker.color}
              onPress={() => selectCustomMarker(marker)}
              onCalloutPress={() => {
                Alert.alert(
                  marker.name,
                  '¿Qué deseas hacer?',
                  [
                    {
                      text: 'Ir a este lugar',
                      onPress: () => selectCustomMarker(marker)
                    },
                    {
                      text: 'Eliminar marcador',
                      onPress: () => removeCustomMarker(marker.id),
                      style: 'destructive'
                    },
                    {
                      text: 'Cancelar',
                      style: 'cancel'
                    }
                  ]
                );
              }}
            />
          ))}
          
          {/* Ruta entre origen y destino usando Polyline */}
          {routeCoordinates.length > 0 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeWidth={5}
              strokeColor={routeColor}
              lineCap="round"
              lineJoin="round"
            />
          )}
        </MapView>
      </View>
      
      {/* Botón de personalización */}
      <TouchableOpacity
        style={styles.customizeButton}
        onPress={() => setShowCustomization(true)}
      >
        <Text style={styles.customizeButtonText}>⚙️</Text>
      </TouchableOpacity>
      
      {/* Panel de información */}
      <View style={[styles.infoPanel, isDarkMode && styles.infoPanelDark]}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {destination ? (
            <View>
              <Text style={[styles.title, isDarkMode && styles.textDark]}>
                🧭 Navegación Activa
              </Text>
              
              {distance && (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && styles.textDark]}>Distancia:</Text>
                  <Text style={[styles.infoValue, isDarkMode && styles.textDark]}>
                    {distance.toFixed(2)} km
                  </Text>
                </View>
              )}
              
              {duration && (
                <View style={styles.infoRow}>
                  <Text style={[styles.infoLabel, isDarkMode && styles.textDark]}>Tiempo estimado:</Text>
                  <Text style={[styles.infoValue, isDarkMode && styles.textDark]}>
                    {Math.round(duration)} min
                  </Text>
                </View>
              )}
              
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={clearNavigation}
              >
                <Text style={styles.cancelButtonText}>❌ Cancelar Navegación</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <Text style={[styles.title, isDarkMode && styles.textDark]}>
                📍 Selecciona un Destino
              </Text>
              
              {/* Instrucción para crear marcadores */}
              <View style={styles.instructionBox}>
                <Text style={styles.instructionText}>
                  💡 Toca en cualquier lugar del mapa para crear un marcador personalizado
                </Text>
              </View>
              
              {/* Lugares predefinidos */}
              <Text style={[styles.sectionTitle, isDarkMode && styles.textDark]}>
                Lugares Predefinidos:
              </Text>
              {predefinedPlaces.map((place) => (
                <TouchableOpacity
                  key={place.id}
                  style={styles.placeButton}
                  onPress={() => selectDestination(place)}
                >
                  <Text style={styles.placeName}>{place.name}</Text>
                  <Text style={styles.placeDescription}>{place.description}</Text>
                </TouchableOpacity>
              ))}
              
              {/* Marcadores personalizados */}
              {customMarkers.length > 0 && (
                <View>
                  <View style={styles.customMarkersHeader}>
                    <Text style={[styles.sectionTitle, isDarkMode && styles.textDark]}>
                      Mis Marcadores ({customMarkers.length}):
                    </Text>
                    <TouchableOpacity
                      style={styles.clearMarkersButton}
                      onPress={clearCustomMarkers}
                    >
                      <Text style={styles.clearMarkersText}>🗑️ Limpiar</Text>
                    </TouchableOpacity>
                  </View>
                  
                  {customMarkers.map((marker) => (
                    <TouchableOpacity
                      key={marker.id}
                      style={[styles.placeButton, styles.customMarkerButton]}
                      onPress={() => selectCustomMarker(marker)}
                      onLongPress={() => removeCustomMarker(marker.id)}
                    >
                      <Text style={styles.placeName}>📍 {marker.name}</Text>
                      <Text style={styles.placeDescription}>{marker.description}</Text>
                      <Text style={styles.customMarkerHint}>
                        Mantén presionado para eliminar
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </View>
      
      {/* Modal de Éxito */}
      <Modal
        visible={showSuccessModal}
        transparent={true}
        animationType="fade"
        onRequestClose={closeSuccessModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <Text style={styles.successEmoji}>🎉</Text>
            <Text style={styles.successTitle}>¡Has Llegado!</Text>
            <Text style={styles.successMessage}>
              Has alcanzado tu destino exitosamente
            </Text>
            <TouchableOpacity
              style={styles.successButton}
              onPress={() => {
                closeSuccessModal();
                clearNavigation();
              }}
            >
              <Text style={styles.successButtonText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      {/* Modal de Personalización */}
      <Modal
        visible={showCustomization}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCustomization(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.customizationModal}>
            <Text style={styles.customizationTitle}>⚙️ Personalización</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Modo Oscuro */}
              <View style={styles.customizationRow}>
                <Text style={styles.customizationLabel}>🌙 Modo Oscuro</Text>
                <Switch
                  value={isDarkMode}
                  onValueChange={setIsDarkMode}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={isDarkMode ? '#4285F4' : '#f4f3f4'}
                />
              </View>
              
              {/* Color de Ruta */}
              <Text style={styles.customizationLabel}>🎨 Color de Ruta</Text>
              {!destination && (
                <Text style={styles.customizationHint}>
                  💡 Selecciona un destino para ver el cambio de color
                </Text>
              )}
              <View style={styles.colorGrid}>
                {routeColors.map((item) => (
                  <TouchableOpacity
                    key={item.color}
                    style={[
                      styles.colorOption,
                      { backgroundColor: item.color },
                      routeColor === item.color && styles.colorOptionSelected
                    ]}
                    onPress={() => {
                      setRouteColor(item.color);
                      console.log('🎨 Color de ruta cambiado a:', item.color);
                    }}
                  >
                    {routeColor === item.color && (
                      <Text style={styles.checkMark}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
              
              {/* Color de Marcadores */}
              <Text style={styles.customizationLabel}>📍 Colores de Marcadores</Text>
              <View style={styles.markerColorRow}>
                <Text style={styles.markerColorLabel}>Origen:</Text>
                <View style={styles.colorMini}>
                  {['#34A853', '#4285F4', '#EA4335', '#FBBC04'].map((color) => (
                    <TouchableOpacity
                      key={color}
                      style={[
                        styles.colorMiniOption,
                        { backgroundColor: color },
                        markerColors.origin === color && styles.colorMiniSelected
                      ]}
                      onPress={() => setMarkerColors({ ...markerColors, origin: color })}
                    />
                  ))}
                </View>
              </View>
              
              <View style={styles.markerColorRow}>
                <Text style={styles.markerColorLabel}>Destino:</Text>
                <View style={styles.colorMini}>
                  {['#EA4335', '#9C27B0', '#E91E63', '#FF5722'].map((color) => (
                    <TouchableOpacity
                      key={color}
                      style={[
                        styles.colorMiniOption,
                        { backgroundColor: color },
                        markerColors.destination === color && styles.colorMiniSelected
                      ]}
                      onPress={() => setMarkerColors({ ...markerColors, destination: color })}
                    />
                  ))}
                </View>
              </View>
            </ScrollView>
            
            <TouchableOpacity
              style={styles.closeCustomizationButton}
              onPress={() => setShowCustomization(false)}
            >
              <Text style={styles.closeCustomizationText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
  },
  mapContainer: {
    flex: 1,
    width: '100%',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
    padding: 20,
    fontSize: 16,
  },
  customizeButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  customizeButtonText: {
    fontSize: 24,
  },
  infoPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '45%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoPanelDark: {
    backgroundColor: '#1a1a1a',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  textDark: {
    color: '#fff',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4285F4',
  },
  cancelButton: {
    backgroundColor: '#EA4335',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  placeButton: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  placeName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  placeDescription: {
    fontSize: 14,
    color: '#666',
  },
  instructionBox: {
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  instructionText: {
    fontSize: 13,
    color: '#1976D2',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 10,
    marginBottom: 10,
  },
  customMarkersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 10,
  },
  clearMarkersButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  clearMarkersText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  customMarkerButton: {
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B6B',
  },
  customMarkerHint: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successModal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '80%',
    maxWidth: 400,
  },
  successEmoji: {
    fontSize: 80,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#34A853',
    marginBottom: 10,
  },
  successMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 25,
  },
  successButton: {
    backgroundColor: '#34A853',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 10,
  },
  successButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  customizationModal: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
  },
  customizationTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  customizationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  customizationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  customizationHint: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 10,
    paddingHorizontal: 5,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  colorOption: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: '#000',
  },
  checkMark: {
    color: '#fff',
    fontSize: 30,
    fontWeight: 'bold',
  },
  markerColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  markerColorLabel: {
    fontSize: 14,
    color: '#666',
  },
  colorMini: {
    flexDirection: 'row',
  },
  colorMiniOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginLeft: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorMiniSelected: {
    borderColor: '#000',
  },
  closeCustomizationButton: {
    backgroundColor: '#4285F4',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
  },
  closeCustomizationText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
