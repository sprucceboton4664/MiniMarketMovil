import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useAuthStore, UserRole } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { lightTheme, darkTheme, spacing, fontSize } from '../../constants/theme';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';

interface RegisterScreenProps {
  navigation: any;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ navigation }) => {
  const { isDark } = useThemeStore();
  const theme = isDark ? darkTheme : lightTheme;
  const { signUp } = useAuthStore();

  const [formData, setFormData] = useState({
    nombre: '',
    usuario: '',
    ci_ruc: '',
    telefono: '',
    direccion: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    nombre: '',
    usuario: '',
    ci_ruc: '',
    password: '',
    confirmPassword: '',
  });

  const validate = () => {
    let valid = true;
    const newErrors = {
      nombre: '',
      usuario: '',
      ci_ruc: '',
      password: '',
      confirmPassword: '',
    };

    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
      valid = false;
    }

    if (!formData.usuario.trim()) {
      newErrors.usuario = 'El usuario es requerido';
      valid = false;
    }

    if (!formData.ci_ruc.trim()) {
      newErrors.ci_ruc = 'El CI/RUC es requerido';
      valid = false;
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
      valid = false;
    } else if (formData.password.length < 4) {
      newErrors.password = 'La contraseña debe tener al menos 4 caracteres';
      valid = false;
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    const result = await signUp({
      nombre: formData.nombre,
      usuario: formData.usuario,
      password: formData.password,
      ci_ruc: formData.ci_ruc,
      telefono: formData.telefono || undefined,
      direccion: formData.direccion || undefined,
      tipo: 'Natural',
    });
    setLoading(false);

    if (!result.success) {
      Alert.alert('Error', result.error || 'Error al registrarse');
    }
  };

  const updateField = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    setErrors({ ...errors, [field]: '' });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>
            Crear Cuenta
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Completa tus datos para registrarte
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Nombre completo"
            placeholder="Juan Pérez"
            value={formData.nombre}
            onChangeText={(text) => updateField('nombre', text)}
            error={errors.nombre}
            icon="person"
          />

          <Input
            label="Usuario"
            placeholder="usuario123"
            value={formData.usuario}
            onChangeText={(text) => updateField('usuario', text)}
            error={errors.usuario}
            icon="person"
            autoCapitalize="none"
          />

          <Input
            label="CI/RUC"
            placeholder="1234567890"
            value={formData.ci_ruc}
            onChangeText={(text) => updateField('ci_ruc', text)}
            error={errors.ci_ruc}
            icon="card"
            keyboardType="numeric"
          />

          <Input
            label="Teléfono (opcional)"
            placeholder="+56 9 1234 5678"
            value={formData.telefono}
            onChangeText={(text) => updateField('telefono', text)}
            icon="call"
            keyboardType="phone-pad"
          />

          <Input
            label="Dirección (opcional)"
            placeholder="Calle 123, Ciudad"
            value={formData.direccion}
            onChangeText={(text) => updateField('direccion', text)}
            icon="location"
          />

          <Input
            label="Contraseña"
            placeholder="••••••••"
            value={formData.password}
            onChangeText={(text) => updateField('password', text)}
            error={errors.password}
            icon="lock-closed"
            isPassword
          />

          <Input
            label="Confirmar contraseña"
            placeholder="••••••••"
            value={formData.confirmPassword}
            onChangeText={(text) => updateField('confirmPassword', text)}
            error={errors.confirmPassword}
            icon="lock-closed"
            isPassword
          />

          <Button
            title="Registrarse"
            onPress={handleRegister}
            loading={loading}
            style={styles.registerButton}
          />

          <Button
            title="¿Ya tienes cuenta? Inicia sesión"
            onPress={() => navigation.goBack()}
            variant="outline"
            style={styles.loginButton}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  header: {
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSize.md,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  registerButton: {
    marginTop: spacing.md,
  },
  loginButton: {
    marginTop: spacing.sm,
  },
});
