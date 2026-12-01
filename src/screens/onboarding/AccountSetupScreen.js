import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { supabase } from '../../lib/supabase';
import { getDeviceUserId } from '../../lib/deviceUser';
import PhoneInput from '../../components/PhoneInput';
import GradientHeader from '../../components/GradientHeader';
import { DEFAULT_COUNTRY } from '../../data/countries';

export default function AccountSetupScreen({ onDone, navigation }) {
  // Utilisé à deux endroits : pendant l'accueil initial (onDone fourni
  // directement en prop), ou ouvert depuis une action de l'appli (achat,
  // publication, favori...) via la navigation classique, avec un simple
  // retour en arrière une fois terminé.
  const finish = onDone || (() => navigation?.goBack());
  const [telephone, setTelephone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);

  const handleContinue = async () => {
    const finalWhatsapp = sameAsPhone ? telephone.trim() : whatsapp.trim();

    if (telephone.replace(/\D/g, '').length < 7) {
      Alert.alert('Numéro invalide', 'Indique un numéro de téléphone valide.');
      return;
    }
    if (finalWhatsapp.replace(/\D/g, '').length < 7) {
      Alert.alert('Numéro WhatsApp invalide', 'Indique un numéro WhatsApp valide.');
      return;
    }
    if (email.trim() && !email.includes('@')) {
      Alert.alert('Email invalide', "L'adresse email ne semble pas valide.");
      return;
    }

    setSaving(true);
    const myId = await getDeviceUserId();
    const { error } = await supabase
      .from('users')
      .update({
        telephone: telephone.trim(),
        whatsapp: finalWhatsapp,
        email: email.trim() || null,
      })
      .eq('id', myId);
    setSaving(false);

    if (error) {
      Alert.alert('Erreur', `Détail technique : ${error.message}`);
      return;
    }

    finish();
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GradientHeader style={styles.hero}>
          {navigation ? (
            <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="Retour">
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
          ) : null}
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}><Text style={styles.logoLetter}>Z</Text></View>
            <Text style={styles.brand}>zuno</Text>
          </View>
          <Text style={styles.title}>Crée ton compte</Text>
          <Text style={styles.subtitle}>
            Ton numéro de téléphone et ton numéro WhatsApp sont nécessaires pour que les autres
            utilisateurs puissent te contacter facilement.
          </Text>
        </GradientHeader>

        <View style={styles.card}>
          <View style={styles.labelRow}>
            <Ionicons name="call-outline" size={16} color={colors.purple} />
            <Text style={styles.label}>Numéro de téléphone</Text>
          </View>
          <PhoneInput value={telephone} onChangeValue={setTelephone} />

          <TouchableOpacity
            style={[styles.sameRow, sameAsPhone && styles.sameRowOn]}
            onPress={() => setSameAsPhone((v) => !v)}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-whatsapp" size={20} color={sameAsPhone ? '#1FA855' : colors.textMuted} />
            <Text style={styles.sameText}>Mon numéro WhatsApp est le même</Text>
            <Ionicons
              name={sameAsPhone ? 'checkmark-circle' : 'ellipse-outline'}
              size={22}
              color={sameAsPhone ? colors.orange : colors.textMuted}
            />
          </TouchableOpacity>

          {!sameAsPhone && (
            <>
              <View style={styles.labelRow}>
                <Ionicons name="logo-whatsapp" size={16} color={colors.purple} />
                <Text style={styles.label}>Numéro WhatsApp</Text>
              </View>
              <PhoneInput value={whatsapp} onChangeValue={setWhatsapp} />
            </>
          )}

          <View style={[styles.labelRow, { marginTop: 18 }]}>
            <Ionicons name="mail-outline" size={16} color={colors.purple} />
            <Text style={styles.label}>Adresse e-mail</Text>
            <Text style={styles.optional}>facultatif</Text>
          </View>
          <View style={[styles.inputWrap, emailFocused && styles.inputWrapFocus]}>
            <TextInput
              placeholder="toi@exemple.com"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>

          <TouchableOpacity
            style={[styles.continueButton, saving && { opacity: 0.8 }]}
            onPress={handleContinue}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <>
                  <Text style={styles.continueButtonText}>Continuer</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  hero: { paddingTop: 52, paddingBottom: 60, paddingHorizontal: 24 },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
  logoIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { color: '#fff', fontWeight: '800', fontSize: 18 },
  brand: { color: '#fff', fontWeight: '800', fontSize: 24, letterSpacing: 0.3 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 20, marginTop: 6 },
  card: {
    marginTop: -32, marginHorizontal: 16, backgroundColor: colors.surface, borderRadius: 20, padding: 20,
    elevation: 3, shadowColor: '#2E0B8C', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 },
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, marginTop: 4 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  optional: { fontSize: 11.5, color: colors.textMuted, marginLeft: 2 },
  sameRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.background,
  },
  sameRowOn: { borderColor: colors.orange, backgroundColor: colors.tintOrange },
  sameText: { flex: 1, fontSize: 13.5, fontWeight: '600', color: colors.textPrimary },
  inputWrap: {
    height: 52, paddingHorizontal: 14, justifyContent: 'center',
    borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.background,
  },
  inputWrapFocus: { borderColor: colors.purple, backgroundColor: colors.surface },
  input: { fontSize: 15, color: colors.textPrimary, paddingVertical: 0 },
  continueButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 54, borderRadius: 16, backgroundColor: colors.orange, marginTop: 24,
  },
  continueButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
