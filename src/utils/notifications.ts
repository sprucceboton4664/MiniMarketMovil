import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Cargar dinámicamente `expo-notifications` solo si NO estamos en Expo Go.
// Esto evita el warning que aparece en Expo Go a partir del SDK 53.
let Notifications: any = null;
if (Constants.appOwnership && Constants.appOwnership !== 'expo') {
  try {
    // usar require en tiempo de ejecución para evitar importar en Expo Go
    Notifications = require('expo-notifications');
  } catch (err) {
    Notifications = null;
    console.warn('expo-notifications no pudo cargarse:', err?.message || err);
  }
} else {
  // En Expo Go no cargamos el módulo nativo de notificaciones
  Notifications = null;
}

/**
 * Configuración y utilidades para notificaciones push
 */

// Configurar el comportamiento de las notificaciones
if (Notifications && typeof Notifications.setNotificationHandler === 'function') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (error) {
    console.warn('Notifications handler not available:', error?.message || error);
  }
} else {
  console.warn('Notifications not available in Expo Go - remote push is disabled in Expo Go (SDK >=53)');
}

/**
 * Solicitar permisos para notificaciones
 */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  try {
    if (!Notifications) {
      console.warn('requestNotificationPermissions: expo-notifications no disponible en Expo Go');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Permisos de notificación denegados');
      return false;
    }

    // Configurar canal de notificaciones para Android
    if (Platform.OS === 'android' && Notifications.setNotificationChannelAsync) {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance?.MAX ?? 5,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#2563eb',
      });
    }

    return true;
  } catch (error) {
    console.error('Error al solicitar permisos de notificación:', error);
    return false;
  }
};

/**
 * Obtener el token de notificaciones push
 */
export const getExpoPushToken = async (): Promise<string | null> => {
  try {
    if (!Notifications) {
      console.warn('getExpoPushToken: expo-notifications no disponible en Expo Go');
      return null;
    }

    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return null;

    const token = await Notifications.getExpoPushTokenAsync();
    return token.data;
  } catch (error) {
    console.error('Error al obtener token de notificación:', error);
    return null;
  }
};

/**
 * Enviar notificación local
 */
export const sendLocalNotification = async (
  title: string,
  body: string,
  data?: any
): Promise<void> => {
  try {
    if (!Notifications) {
      console.warn('sendLocalNotification: expo-notifications no disponible en Expo Go');
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null, // Enviar inmediatamente
    });
  } catch (error) {
    console.error('Error al enviar notificación local:', error);
  }
};

/**
 * Programar notificación para más tarde
 */
export const scheduleNotification = async (
  title: string,
  body: string,
  seconds: number,
  data?: any
): Promise<string | null> => {
  try {
    if (!Notifications) {
      console.warn('scheduleNotification: expo-notifications no disponible en Expo Go');
      return null;
    }

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: {
        seconds,
      },
    });
    return id;
  } catch (error) {
    console.error('Error al programar notificación:', error);
    return null;
  }
};

/**
 * Cancelar notificación programada
 */
export const cancelNotification = async (notificationId: string): Promise<void> => {
  try {
    if (!Notifications) {
      console.warn('cancelNotification: expo-notifications no disponible en Expo Go');
      return;
    }

    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Error al cancelar notificación:', error);
  }
};

/**
 * Cancelar todas las notificaciones programadas
 */
export const cancelAllNotifications = async (): Promise<void> => {
  try {
    if (!Notifications) {
      console.warn('cancelAllNotifications: expo-notifications no disponible en Expo Go');
      return;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error al cancelar todas las notificaciones:', error);
  }
};

/**
 * Obtener el número de notificaciones pendientes
 */
export const getBadgeCount = async (): Promise<number> => {
  try {
    if (!Notifications) {
      console.warn('getBadgeCount: expo-notifications no disponible en Expo Go');
      return 0;
    }

    return await Notifications.getBadgeCountAsync();
  } catch (error) {
    console.error('Error al obtener badge count:', error);
    return 0;
  }
};

/**
 * Establecer el número de badge
 */
export const setBadgeCount = async (count: number): Promise<void> => {
  try {
    if (!Notifications) {
      console.warn('setBadgeCount: expo-notifications no disponible en Expo Go');
      return;
    }

    await Notifications.setBadgeCountAsync(count);
  } catch (error) {
    console.error('Error al establecer badge count:', error);
  }
};
