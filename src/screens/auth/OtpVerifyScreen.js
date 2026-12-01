import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { supabase } from '../../lib/supabase';
import { getDeviceUserId } from '../../lib/deviceUser';
import { PHONE_AUTH_ENABLED } from '../../config';
import GradientHeader from '../../components/GradientHeader';

const CODE_LENGTH = 6;

export default function OtpVerifyScreen({ route, navigation }) {
  const { phone, email, mode = 'sms' } = route.params;
  const isEmail = !!email;
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [wait, setWait] = useState(60);
  const timer = useRef(null);
  const inputRef = useRef(null);
  const busy = useRef(false);

  useEffect(() => {
    timer.current = setInterval(() => setWait((w) => (w > 0 ? w - 1 : 0)), 1000);
    return () => clearInterval(timer.current);
  }, []);

  const handleResend = async () => {
    if (wait > 0) return;
    setWait(60);
    let res;
    if (isEmail) {
      res = mode === 'email_change'
        ? await supabase.auth.updateUser({ email })
        : await supabase.auth.signInWithOtp({ email });
    } else {
      res = mode === 'phone_change'
        ? await supabase.auth.updateUser({ phone })
        : await supabase.auth.signInWithOtp({ phone });
    }
    const { error } = res;
    if (error) Alert.alert('Envoi impossible', "On n'a pas pu renvoyer le code. Réessaie dans un instant.");
    else Alert.alert('Code renvoyé', isEmail ? 'Un nouveau code vient d\'être envoyé par e-mail. Utilise le dernier reçu.' : 'Un nouveau code vient d\'être envoyé sur WhatsApp.');
  };

  const handleVerify = async (value) => {
    const token = value || code;
    if (busy.current) return;
    if (token.length < CODE_LENGTH) {
      Alert.alert('Code invalide', isEmail ? 'Entre les 6 chiffres reçus par e-mail.' : 'Entre les 6 chiffres reçus sur WhatsApp.');
      return;
    }
    busy.current = true;
    setVerifying(true);
    const { error } = await supabase.auth.verifyOtp(
      isEmail
        ? { email, token, type: mode === 'email_change' ? 'email_change' : 'email' }
        : { phone, token, type: mode === 'phone_change' ? 'phone_change' : 'sms' }
    );
    if (error) {
      busy.current = false;
      setVerifying(false);
      setCode('');
      Alert.alert('Code incorrect', 'Code incorrect ou expiré. Vérifie-le ou demande un nouveau code (utilise toujours le dernier reçu).');
      return;
    }
    try {
      if (!isEmail) {
        // Renseigne le téléphone et le WhatsApp du profil (sans écraser un vrai numéro déjà saisi).
        const id = await getDeviceUserId();
        const { data: row } = await supabase.from('users').select('telephone').eq('id', id).maybeSingle();
        if (!row || !row.telephone || row.telephone.startsWith('local-')) {
          await supabase.from('users').update({ telephone: phone, whatsapp: phone }).eq('id', id);
        }
      }
    } catch (e) { /* sans conséquence : le profil pourra être complété plus tard */ }
    busy.current = false;
    setVerifying(false);
    if (!PHONE_AUTH_ENABLED) navigation.navigate('Account');
    // La session est maintenant active : AppNavigator bascule automatiquement
    // vers l'application principale grâce à onAuthStateChange.
  };

  const onChange = (t) => {
    const digits = t.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) handleVerify(digits); // validation automatique
  };

  const target = isEmail ? email : phone;

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GradientHeader style={s.hero}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} style={s.back} accessibilityLabel="Retour">
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={s.iconCircle}>
            <Ionicons name={isEmail ? 'mail-open-outline' : 'logo-whatsapp'} size={30} color="#fff" />
          </View>
          <Text style={s.title}>Vérification</Text>
          <Text style={s.subtitle}>
            {isEmail ? 'Entre le code à 6 chiffres envoyé à' : 'Entre le code à 6 chiffres envoyé sur WhatsApp au'}
          </Text>
          <Text style={s.target} numberOfLines={1}>{target}</Text>
        </GradientHeader>

        <View style={s.card}>
          <TouchableOpacity activeOpacity={1} onPress={() => inputRef.current?.focus()} style={s.boxesRow}>
            {Array.from({ length: CODE_LENGTH }).map((_, i) => (
              <View
                key={i}
                style={[s.box, code.length === i && !verifying && s.boxActive, !!code[i] && s.boxFilled]}
              >
                <Text style={s.boxText}>{code[i] || ''}</Text>
              </View>
            ))}
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={onChange}
              keyboardType="number-pad"
              maxLength={CODE_LENGTH}
              autoFocus
              caretHidden
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              editable={!verifying}
              style={s.hiddenInput}
            />
          </TouchableOpacity>

          <TouchableOpacity style={[s.button, verifying && { opacity: 0.8 }]} onPress={() => handleVerify()} disabled={verifying} activeOpacity={0.85}>
            {verifying
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.buttonText}>Valider</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleResend} disabled={wait > 0} style={s.linkWrap}>
            <Text style={[s.link, wait > 0 && { color: colors.textMuted }]}>
              {wait > 0 ? `Renvoyer le code dans ${wait} s` : 'Renvoyer le code'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.goBack()} style={s.linkWrap}>
            <Text style={s.linkSecondary}>{isEmail ? "Changer d'adresse e-mail" : 'Changer de numéro'}</Text>
          </TouchableOpacity>
        </View>

        {isEmail ? (
          <View style={s.tip}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
            <Text style={s.tipText}>Plusieurs e-mails reçus ? Utilise toujours le dernier code arrivé.</Text>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  hero: { paddingTop: 52, paddingBottom: 60, paddingHorizontal: 24 },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 14.5, lineHeight: 21, marginTop: 6 },
  target: { color: '#fff', fontSize: 15.5, fontWeight: '800', marginTop: 2 },
  card: {
    marginTop: -32, marginHorizontal: 16, backgroundColor: colors.surface, borderRadius: 20, padding: 20,
    elevation: 3, shadowColor: '#2E0B8C', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 },
  },
  boxesRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 20 },
  box: {
    flex: 1, height: 58, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center',
  },
  boxActive: { borderColor: colors.purple, backgroundColor: colors.surface },
  boxFilled: { borderColor: colors.purple, backgroundColor: colors.tintPurple },
  boxText: { fontSize: 24, fontWeight: '800', color: colors.purple },
  hiddenInput: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.02, color: 'transparent' },
  button: { height: 54, borderRadius: 16, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  linkWrap: { alignItems: 'center', marginTop: 16 },
  link: { color: colors.purple, fontSize: 14, fontWeight: '700' },
  linkSecondary: { color: colors.textSecondary, fontSize: 13.5 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 18, marginHorizontal: 24 },
  tipText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: colors.textSecondary },
});
