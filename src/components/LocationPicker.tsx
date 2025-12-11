import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Alert, TextInput, ScrollView, Image, GestureResponderEvent, Dimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useThemeStore } from '../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize, borderRadius } from '../constants/theme';
import Svg, { Circle, Path, G } from 'react-native-svg';
import Constants from 'expo-constants';

// Bootstrap Icons profesionales con SVG
const CrosshairIcon = ({ size = 24, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="8" />
    <Path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    <Circle cx="12" cy="12" r="2" fill={color} />
  </Svg>
);

const MapFillIcon = ({ size = 24, color = '#000' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M3 6l6-3 6 3 6-3v12l-6 3-6-3-6 3V6z" strokeWidth="1.5" stroke={color} fill="none" />
    <Path d="M9 9v6M15 9v6" strokeWidth="1.5" stroke={color} strokeLinecap="round" />
  </Svg>
);

// Checkmark SVG profesional (bi-check2)
const CheckmarkIcon = ({ size = 24, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 12l6 6 10-10" />
  </Svg>
);

interface LocationPickerProps {
  value: string;
  onLocationSelected: (address: string, latitude: number, longitude: number) => void;
  googleMapsApiKey: string;
  placeholder?: string;
}

const SUCRE_CENTER = { lat: -19.04787, lng: -65.25966 };
const MAP_WIDTH = 400;
const MAP_HEIGHT = 300;

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onLocationSelected,
  googleMapsApiKey,
  placeholder = 'Selecciona una ubicación',
}) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;

  const [displayText, setDisplayText] = useState(value);
  const [showModal, setShowModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapZoom, setMapZoom] = useState(15);

  const handleOpenMap = () => {
    setShowModal(true);
    setSelectedLocation({ latitude: SUCRE_CENTER.lat, longitude: SUCRE_CENTER.lng });
  };

  const handleUseCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        const lat = location.coords.latitude;
        const lng = location.coords.longitude;
        const address = lat.toFixed(4) + ', ' + lng.toFixed(4);
        Alert.alert('Confirmar ubicación', 'Usar tu ubicación actual?\nLatitud: ' + lat.toFixed(4) + '\nLongitud: ' + lng.toFixed(4), [
          { text: 'Cancelar', onPress: () => {}, style: 'cancel' },
          { text: 'Confirmar', onPress: () => { onLocationSelected(address, lat, lng); setDisplayText(address); } },
        ]);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo obtener tu ubicación');
    }
  };

  const handleConfirmLocation = () => {
    if (!selectedLocation) {
      Alert.alert('Error', 'Por favor selecciona una ubicación');
      return;
    }
    Alert.alert('Confirmar ubicación', 'Confirmar esta ubicación?\nLatitud: ' + selectedLocation.latitude.toFixed(4) + '\nLongitud: ' + selectedLocation.longitude.toFixed(4), [
      { text: 'Cancelar', onPress: () => {}, style: 'cancel' },
      { text: 'Confirmar', onPress: () => {
        const address = selectedLocation.latitude.toFixed(4) + ', ' + selectedLocation.longitude.toFixed(4);
        onLocationSelected(address, selectedLocation.latitude, selectedLocation.longitude);
        setDisplayText(address);
        setShowModal(false);
      } },
    ]);
  };

  const getMapImageUrl = () => {
    const lat = selectedLocation?.latitude || SUCRE_CENTER.lat;
    const lng = selectedLocation?.longitude || SUCRE_CENTER.lng;
    const googleMapsApiKey = Constants.expoConfig?.extra?.googleMapsApiKey || 'AIzaSyCyQ8v_j2uPV5lkHqezvdhQbkTgMEkrYJk';
    // Usar API de Google Maps Static con la API key
    return `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=${mapZoom}&size=${MAP_WIDTH}x${MAP_HEIGHT}&maptype=roadmap&markers=color:red%7C${lat},${lng}&key=${googleMapsApiKey}`;
  };

  const handleMapPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    
    const percentX = locationX / MAP_WIDTH;
    const percentY = locationY / MAP_HEIGHT;
    
    const latDelta = 0.1;
    const lngDelta = 0.1;
    
    const newLat = SUCRE_CENTER.lat + (percentY - 0.5) * latDelta;
    const newLng = SUCRE_CENTER.lng + (percentX - 0.5) * lngDelta;
    
    setSelectedLocation({ latitude: newLat, longitude: newLng });
  };

  const handleZoomIn = () => {
    if (mapZoom < 18) setMapZoom(mapZoom + 1);
  };

  const handleZoomOut = () => {
    if (mapZoom > 10) setMapZoom(mapZoom - 1);
  };

  return (
    <>
      <View style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <TextInput 
          style={[styles.input, { color: theme.text, flex: 1 }]} 
          placeholder={placeholder} 
          placeholderTextColor={theme.textSecondary} 
          value={displayText} 
          editable={false} 
        />
        <TouchableOpacity onPress={handleOpenMap} style={[styles.button, { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }]}>
          <MapFillIcon size={24} color={theme.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleUseCurrentLocation} style={[styles.button, { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }]}>
          <CrosshairIcon size={24} color={theme.primary} />
        </TouchableOpacity>
      </View>

      <Modal visible={showModal} animationType='slide' onRequestClose={() => setShowModal(false)}>
        <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.primary }]}>
            <TouchableOpacity onPress={() => setShowModal(false)} style={{ padding: spacing.md, justifyContent: 'center', alignItems: 'center', minWidth: 56, minHeight: 56 }}>
              <Text style={{ fontSize: 36, color: '#ffffff' }}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Seleccionar Ubicación</Text>
            <View style={{ width: 48 }} />
          </View>

          <ScrollView style={styles.mapContainer} showsVerticalScrollIndicator={false}>
            <Text style={[styles.mapLabel, { color: theme.text }]}>Toca el mapa para seleccionar ubicación:</Text>
            
            <View style={styles.zoomControls}>
              <TouchableOpacity 
                style={[styles.zoomButton, { backgroundColor: theme.primary }]}
                onPress={handleZoomIn}
              >
                <MaterialCommunityIcons name='plus' size={20} color='#ffffff' />
              </TouchableOpacity>
              <Text style={[styles.zoomLevel, { color: theme.text }]}>Zoom: {mapZoom}</Text>
              <TouchableOpacity 
                style={[styles.zoomButton, { backgroundColor: theme.primary }]}
                onPress={handleZoomOut}
              >
                <MaterialCommunityIcons name='minus' size={20} color='#ffffff' />
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[styles.mapWrapper, { borderColor: theme.border }]}
              onPress={handleMapPress}
              activeOpacity={0.9}
            >
              <Image
                source={{ 
                  uri: getMapImageUrl(),
                  cache: 'reload' 
                }}
                style={styles.mapImage}
                resizeMode='cover'
                onError={(error) => console.log('Error loading map:', error.nativeEvent.error)}
              />
              <View style={styles.mapCrosshair}>
                <View style={[styles.crosshairLine, { backgroundColor: theme.primary }]} />
                <View style={[styles.crosshairLine, { backgroundColor: theme.primary }]} />
              </View>
            </TouchableOpacity>

            {selectedLocation && (
              <View style={[styles.infoBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.infoLabel, { color: theme.text }]}>Ubicación Seleccionada:</Text>
                <Text style={[styles.infoValue, { color: theme.primary }]}>
                  Lat: {selectedLocation.latitude.toFixed(4)}
                </Text>
                <Text style={[styles.infoValue, { color: theme.primary }]}>
                  Lng: {selectedLocation.longitude.toFixed(4)}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={[styles.buttonContainer, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
            <TouchableOpacity style={[styles.confirmButton, { backgroundColor: theme.success }]} onPress={handleConfirmLocation}>
              <CheckmarkIcon size={32} color='#ffffff' />
              <Text style={styles.buttonText}>Confirmar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderWidth: 1, 
    borderRadius: borderRadius.md, 
    paddingHorizontal: spacing.md, 
    paddingVertical: spacing.md, 
    gap: spacing.sm 
  },
  input: { fontSize: fontSize.md },
  button: { padding: spacing.md, minWidth: 44, minHeight: 44 },
  modalContainer: { flex: 1 },
  modalHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: spacing.lg, 
    paddingTop: spacing.xl + 10, 
    paddingBottom: spacing.lg 
  },
  modalTitle: { color: '#ffffff', fontSize: fontSize.lg, fontWeight: 'bold' },
  mapContainer: { flex: 1, padding: spacing.lg },
  mapLabel: { fontSize: fontSize.md, fontWeight: '600', marginBottom: spacing.md },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoomLevel: { fontSize: fontSize.md, fontWeight: '600' },
  mapWrapper: {
    width: '100%',
    height: MAP_HEIGHT,
    borderWidth: 2,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginBottom: spacing.lg,
    position: 'relative',
  },
  mapImage: {
    width: '100%',
    height: '100%',
  },
  mapCrosshair: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 30,
    height: 30,
    marginTop: -15,
    marginLeft: -15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crosshairLine: {
    position: 'absolute',
    width: 20,
  },
  infoBox: { 
    borderWidth: 1, 
    borderRadius: borderRadius.md, 
    padding: spacing.md, 
    marginBottom: spacing.lg 
  },
  infoLabel: { fontSize: fontSize.md, fontWeight: '600', marginBottom: spacing.sm },
  infoValue: { fontSize: fontSize.md, marginVertical: spacing.xs },
  buttonContainer: { 
    flexDirection: 'row', 
    gap: spacing.md, 
    padding: spacing.lg, 
    borderTopWidth: 1 
  },
  confirmButton: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: spacing.sm, 
    paddingVertical: spacing.md, 
    borderRadius: borderRadius.md 
  },
  buttonText: { color: '#ffffff', fontSize: fontSize.md, fontWeight: '600' },
});
