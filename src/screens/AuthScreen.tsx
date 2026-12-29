import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { ColorScheme, darkTheme, lightTheme } from '../theme';
import { useTaskStore } from '../store/useTaskStore';
import { signInWithEmail, signUpWithEmail } from '../services/authService';

type Mode = 'login' | 'register';

export default function AuthScreen() {
  const darkMode = useTaskStore(state => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const s = styles(theme, darkMode);

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;

    const trimmedEmail = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Saisis une adresse e-mail valide.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        await signInWithEmail(trimmedEmail, password);
      } else {
        await signUpWithEmail(trimmedEmail, password);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (caught) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(caught instanceof Error ? caught.message : 'Connexion impossible.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(current => (current === 'login' ? 'register' : 'login'));
    setError(null);
  };

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <View style={s.logoWrap}>
            <Ionicons name="checkbox" size={44} color="#fff" />
          </View>

          <Text style={s.title}>Todo Pro</Text>
          <Text style={s.subtitle}>
            {mode === 'login'
              ? 'Connecte-toi pour retrouver tes tâches.'
              : 'Crée un compte pour synchroniser tes tâches.'}
          </Text>

          <View style={s.panel}>
            <Text style={s.label}>E-mail</Text>
            <TextInput
              style={s.input}
              value={email}
              onChangeText={value => {
                setEmail(value);
                setError(null);
              }}
              placeholder="toi@exemple.com"
              placeholderTextColor={theme.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              editable={!loading}
              accessibilityLabel="Adresse e-mail"
            />

            <Text style={s.label}>Mot de passe</Text>
            <TextInput
              style={s.input}
              value={password}
              onChangeText={value => {
                setPassword(value);
                setError(null);
              }}
              placeholder="6 caractères minimum"
              placeholderTextColor={theme.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              textContentType={mode === 'login' ? 'password' : 'newPassword'}
              editable={!loading}
              accessibilityLabel="Mot de passe"
              onSubmitEditing={submit}
            />

            {error ? (
              <View style={s.errorRow}>
                <Ionicons name="alert-circle-outline" size={16} color={theme.danger} />
                <Text style={s.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[s.submit, loading && s.submitDisabled]}
              onPress={submit}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel={mode === 'login' ? 'Se connecter' : 'Créer le compte'}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={s.submitText}>
                  {mode === 'login' ? 'Se connecter' : 'Créer le compte'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={s.switch}
              onPress={switchMode}
              disabled={loading}
              accessibilityRole="button"
            >
              <Text style={s.switchText}>
                {mode === 'login'
                  ? 'Pas encore de compte ? Créer un compte'
                  : 'Déjà un compte ? Se connecter'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={s.note}>
            Les tâches sont synchronisées entre tes appareils une fois connecté.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (t: ColorScheme, dark: boolean) => {
  const bg = dark ? '#050910' : '#F5F7FB';
  const panel = dark ? '#0D141E' : '#FFFFFF';
  const input = dark ? '#151E2B' : '#F3F4F6';
  const border = dark ? '#1D2A3A' : '#E5E7EB';

  return StyleSheet.create({
    root: { flex: 1, backgroundColor: bg },
    content: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 32,
    },
    logoWrap: {
      alignSelf: 'center',
      width: 84,
      height: 84,
      borderRadius: 26,
      backgroundColor: t.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 18,
      shadowColor: t.primary,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.35,
      shadowRadius: 18,
      elevation: 10,
    },
    title: { color: t.text, fontSize: 28, fontWeight: '900', textAlign: 'center' },
    subtitle: {
      color: t.textMuted,
      fontSize: 15,
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 26,
      lineHeight: 22,
    },
    panel: {
      borderRadius: 20,
      padding: 18,
      backgroundColor: panel,
      borderWidth: 1,
      borderColor: border,
    },
    label: { color: t.textMuted, fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 12 },
    input: {
      minHeight: 54,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: border,
      backgroundColor: input,
      paddingHorizontal: 16,
      color: t.text,
      fontSize: 16,
    },
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
    errorText: { color: t.danger, fontSize: 13, fontWeight: '600', flex: 1 },
    submit: {
      minHeight: 56,
      borderRadius: 14,
      backgroundColor: t.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 22,
    },
    submitDisabled: { opacity: 0.7 },
    submitText: { color: '#fff', fontSize: 16, fontWeight: '800' },
    switch: { alignItems: 'center', paddingVertical: 16 },
    switchText: { color: t.primary, fontSize: 14, fontWeight: '700' },
    note: {
      color: t.textMuted,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 20,
      lineHeight: 18,
    },
  });
};
