import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { colors, spacing, radius } from '../../theme/colors';
import { supabase } from '../../lib/supabase';

export default function EmailLoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    const addr = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr)) {
      Alert.alert('E-mail invalide', 'Vérifie ton adresse e-mail.');
      return;
    }
    setSending(true);
    // Même logique que pour le téléphone : si la personne utilise déjà Zuno avec une
    // identité anonyme, on rattache l'e-mail à CETTE identité (elle garde ses annonces,
    // commandes, messages). Si l'e-mail appartient déjà à un compte, on s'y connecte.
    let mode = 'email';
    let error = null;
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.is_anonymous) {
      const res = await supabase.auth.updateUser({ email: addr });
      if (!res.error) {
        mode = 'email_change';
      } else if (/already|registered|exists|taken|duplicate/i.test(res.error.message || '')) {
        const r2 = await supabase.auth.signInWithOtp({ email: addr });
        error = r2.error;
      } else {
        error = res.error;
      }
    } else {
      const r3 = await supabase.auth.signInWithOtp({ email: addr });
      error = r3.error;
    }
    setSending(false);

    if (error) {
      Alert.alert('Envoi impossible', "On n'a pas pu t'envoyer le code. Vérifie ton adresse e-mail et ta connexion, puis réessaie dans une minute.");
      return;
    }
    navigation.navigate('OtpVerify', { email: addr, mode });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}><Text style={styles.logoLetter}>Z</Text></View>
          <Text style={styles.brand}>zuno</Text>
        </View>

        <Text style={styles.title}>Connexion</Text>
        <Text style={styles.subtitle}>
          Entre ton adresse e-mail, on t'envoie un code de vérification à 6 chiffres.
        </Text>

        <TextInput
          placeholder="nom@exemple.com"
          placeholderTextColor={colors.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
        />

        <TouchableOpacity style={styles.button} onPress={handleSend} disabled={sending}>
          <Text style={styles.buttonText}>{sending ? 'Envoi…' : 'Recevoir le code par e-mail'}</Text>
        </TouchableOpacity>

        <Text style={styles.note}>Pense à regarder dans les courriers indésirables (spam) si tu ne vois rien au bout d'une minute.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: 'center' },
  logoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  logoIcon: { width: 34, height: 34, borderRadius: 9, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { color: colors.white, fontWeight: '700', fontSize: 17 },
  brand: { color: colors.purple, fontWeight: '700', fontSize: 22 },
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    height: 48, paddingHorizontal: spacing.md, backgroundColor: colors.surface, fontSize: 15, marginBottom: spacing.lg,
  },
  button: { backgroundColor: colors.orange, borderRadius: radius.md, paddingVertical: spacing.md, alignItems: 'center' },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  note: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
});
