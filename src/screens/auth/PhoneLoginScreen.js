import React, { useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Modal, FlatList,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { supabase } from '../../lib/supabase';
import GradientHeader from '../../components/GradientHeader';
import { COUNTRIES, DEFAULT_COUNTRY, findCountryByNumber } from '../../lib/countries';

const BENEFITS = [
  { icon: 'logo-whatsapp', text: 'Le code arrive directement dans ta conversation WhatsApp' },
  { icon: 'key-outline', text: 'Pas de mot de passe à retenir : un simple code à 6 chiffres' },
  { icon: 'shield-checkmark-outline', text: 'Ton numéro reste privé : il sert uniquement à te connecter' },
];

export default function PhoneLoginScreen({ navigation }) {
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, '');
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.dial.replace('+', '').startsWith(q));
  }, [query]);

  // Si la personne tape ou colle un numéro international (+33…, 00227…), on détecte le pays.
  const onChangePhone = (t) => {
    const raw = t.trim();
    if (raw.startsWith('+') || raw.startsWith('00')) {
      const norm = raw.startsWith('00') ? '+' + raw.slice(2) : raw;
      const found = findCountryByNumber(norm);
      if (found) {
        setCountry(found.country);
        setPhone(found.rest);
        return;
      }
    }
    setPhone(t);
  };

  const buildFullNumber = () => {
    let digits = phone.replace(/\D/g, '');
    // Le 0 de tête (ex. 06 12 34 56 78 en France) ne fait pas partie du numéro international,
    // sauf dans les pays qui le gardent (ex. Côte d'Ivoire).
    if (!country.keepZero) digits = digits.replace(/^0+/, '');
    return { digits, full: country.dial + digits };
  };

  const handleSend = async () => {
    if (sending) return;
    const { digits, full } = buildFullNumber();
    if (digits.length < 6 || digits.length > 13) {
      Alert.alert('Numéro invalide', 'Vérifie ton numéro de téléphone et le pays choisi.');
      return;
    }
    const fullPhone = full;
    setSending(true);
    // Si la personne utilise déjà Zuno avec une identité anonyme, on rattache le
    // numéro à CETTE identité (elle garde ses annonces, commandes, messages).
    // Si le numéro appartient déjà à un compte, on se connecte à ce compte.
    let mode = 'sms';
    let error = null;
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.is_anonymous) {
      const res = await supabase.auth.updateUser({ phone: fullPhone });
      if (!res.error) {
        mode = 'phone_change';
      } else if (/already|registered|exists|taken|duplicate/i.test(res.error.message || '')) {
        const r2 = await supabase.auth.signInWithOtp({ phone: fullPhone });
        error = r2.error;
      } else {
        error = res.error;
      }
    } else {
      const r3 = await supabase.auth.signInWithOtp({ phone: fullPhone });
      error = r3.error;
    }
    setSending(false);

    if (error) {
      Alert.alert('Envoi impossible', "On n'a pas pu t'envoyer le code. Vérifie ton numéro (WhatsApp) et ta connexion, puis réessaie.");
      return;
    }
    navigation.navigate('OtpVerify', { phone: fullPhone, mode });
  };

  const pick = (c) => {
    setCountry(c);
    setPickerOpen(false);
    setQuery('');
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
          <Text style={s.subtitle}>Entre ton numéro WhatsApp : on t'envoie un code de vérification sur WhatsApp.</Text>
        </GradientHeader>

        <View style={s.card}>
          <Text style={s.label}>Ton numéro WhatsApp</Text>
          <View style={s.row}>
            <TouchableOpacity
              style={s.countryBtn}
              onPress={() => setPickerOpen(true)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Pays : ${country.name}, indicatif ${country.dial}. Changer de pays`}
            >
              <Text style={s.flag}>{country.flag}</Text>
              <Text style={s.dial}>{country.dial}</Text>
              <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
            <View style={[s.inputWrap, focused && s.inputWrapFocus]}>
              <TextInput
                placeholder="Ton numéro"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                autoComplete="tel"
                value={phone}
                onChangeText={onChangePhone}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSubmitEditing={handleSend}
                returnKeyType="send"
                style={s.input}
              />
            </View>
          </View>
          <Text style={s.hint}>{country.name} · le numéro doit être joignable sur WhatsApp.</Text>

          <TouchableOpacity style={[s.button, sending && { opacity: 0.8 }]} onPress={handleSend} disabled={sending} activeOpacity={0.85}>
            {sending
              ? <ActivityIndicator color="#fff" />
              : <>
                  <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                  <Text style={s.buttonText}>Recevoir le code sur WhatsApp</Text>
                </>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('EmailLogin')} style={s.altLink} hitSlop={8}>
            <Text style={s.altText}>Utiliser mon e-mail à la place</Text>
          </TouchableOpacity>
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

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <View style={s.modalBackdrop}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setPickerOpen(false)} />
          <View style={s.sheet}>
            <View style={s.sheetHandle} />
            <View style={s.sheetHeader}>
              <Text style={s.sheetTitle}>Choisis ton pays</Text>
              <TouchableOpacity onPress={() => setPickerOpen(false)} hitSlop={12} accessibilityLabel="Fermer">
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={s.searchWrap}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                placeholder="Rechercher un pays ou un indicatif"
                placeholderTextColor={colors.textMuted}
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                style={s.searchInput}
              />
            </View>
            <FlatList
              data={filtered}
              keyExtractor={(c) => c.code}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={s.empty}>Aucun pays trouvé.</Text>}
              renderItem={({ item }) => {
                const selected = item.code === country.code;
                return (
                  <TouchableOpacity style={[s.item, selected && s.itemSelected]} onPress={() => pick(item)} activeOpacity={0.7}>
                    <Text style={s.itemFlag}>{item.flag}</Text>
                    <Text style={s.itemName}>{item.name}</Text>
                    <Text style={s.itemDial}>{item.dial}</Text>
                    {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.purple} /> : null}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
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
  row: { flexDirection: 'row', gap: 10 },
  countryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, height: 54, paddingHorizontal: 12,
    borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.background,
  },
  flag: { fontSize: 22 },
  dial: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  inputWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', height: 54, paddingHorizontal: 14,
    borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.background,
  },
  inputWrapFocus: { borderColor: colors.purple, backgroundColor: colors.surface },
  input: { flex: 1, fontSize: 16, color: colors.textPrimary, paddingVertical: 0 },
  hint: { fontSize: 12.5, color: colors.textSecondary, marginTop: 8 },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 54, borderRadius: 16, backgroundColor: colors.orange, marginTop: 18,
  },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  altLink: { alignItems: 'center', marginTop: 16 },
  altText: { color: colors.purple, fontSize: 14, fontWeight: '700' },
  benefits: { marginTop: 24, marginHorizontal: 20, gap: 14 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  benefitIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.tintPurple, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20,10,50,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%', paddingBottom: 16 },
  sheetHandle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: colors.border, marginTop: 10 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 10 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 8, height: 46, paddingHorizontal: 12,
    borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.background,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.textPrimary, paddingVertical: 0 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12 },
  itemSelected: { backgroundColor: colors.tintPurple },
  itemFlag: { fontSize: 24 },
  itemName: { flex: 1, fontSize: 15.5, color: colors.textPrimary, fontWeight: '600' },
  itemDial: { fontSize: 14.5, color: colors.textSecondary, fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.textSecondary, paddingVertical: 24 },
});
