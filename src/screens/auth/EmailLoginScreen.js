import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../theme/colors';
import { supabase } from '../../lib/supabase';
import GradientHeader from '../../components/GradientHeader';

const BENEFITS = [
  { icon: 'albums-outline', text: 'Retrouve tes annonces et tes commandes sur tous tes téléphones' },
  { icon: 'key-outline', text: 'Pas de mot de passe à retenir : un simple code à 6 chiffres' },
  { icon: 'shield-checkmark-outline', text: 'Ton adresse e-mail reste privée' },
];

export default function EmailLoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [focused, setFocused] = useState(false);

  const handleSend = async () => {
    if (sending) return;
    const addr = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(addr)) {
      Alert.alert('E-mail invalide', 'Vérifie ton adresse e-mail.');
      return;
    }
    setSending(true);
    // Si la personne utilise déjà Zuno avec une identité anonyme, on rattache l'e-mail à
    // CETTE identité (elle garde ses annonces, commandes, messages). Si l'e-mail appartient
    // déjà à un compte, on se connecte à ce compte.
    let mode = 'email';
    let error = null;
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user && !session.user.email && !session.user.phone) {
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
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GradientHeader style={s.hero}>
          {navigation.canGoBack() ? (
            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} style={s.back} accessibilityLabel="Retour">
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
          ) : null}
          <View style={s.logoRow}>
            <View style={s.logoIcon}><Text style={s.logoLetter}>Z</Text></View>
            <Text style={s.brand}>zuno</Text>
          </View>
          <Text style={s.title}>Connexion</Text>
          <Text style={s.subtitle}>Entre ton adresse e-mail pour retrouver ton compte ou en créer un.</Text>
        </GradientHeader>

        <View style={s.card}>
          <Text style={s.label}>Ton adresse e-mail</Text>
          <View style={[s.inputWrap, focused && s.inputWrapFocus]}>
            <Ionicons name="mail-outline" size={20} color={focused ? colors.purple : colors.textMuted} />
            <TextInput
              placeholder="nom@exemple.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onSubmitEditing={handleSend}
              returnKeyType="send"
              style={s.input}
            />
          </View>

          <TouchableOpacity style={[s.button, sending && { opacity: 0.8 }]} onPress={handleSend} disabled={sending} activeOpacity={0.85}>
            {sending
              ? <ActivityIndicator color="#fff" />
              : <>
                  <Text style={s.buttonText}>Recevoir mon code</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </>}
          </TouchableOpacity>

          <View style={s.tip}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
            <Text style={s.tipText}>Rien reçu au bout d'une minute ? Regarde dans tes courriers indésirables (spam).</Text>
          </View>
        </View>

        <View style={s.benefits}>
          {BENEFITS.map((b) => (
            <View key={b.icon} style={s.benefitRow}>
              <View style={s.benefitIcon}><Ionicons name={b.icon} size={18} color={colors.purple} /></View>
              <Text style={s.benefitText}>{b.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  hero: { paddingTop: 52, paddingBottom: 60, paddingHorizontal: 24 },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 22 },
  logoIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { color: '#fff', fontWeight: '800', fontSize: 18 },
  brand: { color: '#fff', fontWeight: '800', fontSize: 24, letterSpacing: 0.3 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 14.5, lineHeight: 21, marginTop: 6 },
  card: {
    marginTop: -32, marginHorizontal: 16, backgroundColor: colors.surface, borderRadius: 20, padding: 20,
    elevation: 3, shadowColor: '#2E0B8C', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 },
  },
  label: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, paddingHorizontal: 14,
    borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.background,
  },
  inputWrapFocus: { borderColor: colors.purple, backgroundColor: colors.surface },
  input: { flex: 1, fontSize: 16, color: colors.textPrimary, paddingVertical: 0 },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 54, borderRadius: 16, backgroundColor: colors.orange, marginTop: 18,
  },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 14 },
  tipText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: colors.textSecondary },
  benefits: { marginTop: 24, marginHorizontal: 20, gap: 14 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  benefitIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.tintPurple, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
});
