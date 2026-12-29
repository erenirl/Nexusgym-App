import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Check, ScanFace, ShieldCheck } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeContext';
import { useTranslation } from '@/i18n';
import { RADII } from '@/theme/tokens';
import { GlassCard } from '@/components/ui/GlassCard';
import { hapticSuccess } from '@/utils/haptics';

export default function AuthScreen() {
  const { colors } = useTheme();
  const { t, language } = useTranslation();
  const login = useAppStore((s) => s.login);
  const signup = useAppStore((s) => s.signup);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const seededEmail = useAppStore((s) => s.user.email);

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState(seededEmail || 'alex.chen@nexusgym.io');
  const [password, setPassword] = useState('nexus2026');
  const [fullName, setFullName] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const handleSubmit = () => {
    if (!email.trim() || !password.trim()) {
      setErrorMsg(t.auth.validationError);
      return;
    }
    setErrorMsg(null);
    hapticSuccess();
    if (mode === 'login') {
      login(email.trim(), rememberMe);
    } else {
      signup(fullName, email, memberCode);
    }
  };

  const handleBiometric = () => {
    hapticSuccess();
    login(email.trim(), true);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Language Toggle Pill */}
          <View style={styles.langRow}>
            {(['en', 'tr'] as const).map((lng) => {
              const active = language === lng;
              return (
                <Pressable
                  key={lng}
                  onPress={() => updateSettings({ language: lng })}
                  style={[
                    styles.langPill,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.card,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.langText,
                      { color: active ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {lng.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Minimalist Brand Mark */}
          <View style={styles.brandBlock}>
            <View style={[styles.logoBox, { backgroundColor: colors.accent }]}>
              <Svg width={32} height={32} viewBox="0 0 24 24" pointerEvents="none">
                <Path
                  d="M4 18V6L12 14L20 6V18"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
            <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>Nexusgym</Text>
            <Text style={[styles.brandSub, { color: colors.textSecondary }]}>
              {t.auth.tagline}
            </Text>
          </View>

          {/* Segmented Login / Sign Up */}
          <View style={[styles.segment, { backgroundColor: colors.secondarySurface }]}>
            {(['login', 'signup'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setMode(tab)}
                  style={[
                    styles.segBtn,
                    active && { backgroundColor: colors.card },
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {tab === 'login' ? t.auth.signIn : t.auth.activatePass}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <GlassCard style={styles.formCard}>
            {mode === 'signup' && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Full Name</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Jordan Rivera"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.input,
                    { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                  ]}
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Email or Member ID
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="member@nexusgym.io"
                placeholderTextColor={colors.textTertiary}
                style={[
                  styles.input,
                  { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="••••••••"
                placeholderTextColor={colors.textTertiary}
                style={[
                  styles.input,
                  { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                ]}
              />
            </View>

            {mode === 'signup' && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Gym Desk Code (Optional)
                </Text>
                <TextInput
                  value={memberCode}
                  onChangeText={setMemberCode}
                  autoCapitalize="characters"
                  placeholder="NX-2026-XXXX"
                  placeholderTextColor={colors.textTertiary}
                  style={[
                    styles.input,
                    { backgroundColor: colors.tertiarySurface, color: colors.textPrimary },
                  ]}
                />
              </View>
            )}

            {mode === 'login' && (
              <View style={styles.rowBetween}>
                <Pressable
                  onPress={() => setRememberMe((v) => !v)}
                  style={styles.rememberRow}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: rememberMe
                          ? colors.accent
                          : colors.tertiarySurface,
                        borderColor: rememberMe ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    {rememberMe && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                  <Text style={[styles.rememberText, { color: colors.textSecondary }]}>
                    Remember me
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setForgotSent(false);
                    setForgotVisible(true);
                  }}
                >
                  <Text style={[styles.linkText, { color: colors.accent }]}>Forgot password?</Text>
                </Pressable>
              </View>
            )}

            {errorMsg ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.primaryBtnText}>
                {mode === 'login' ? t.auth.signIn : t.auth.activateMembership}
              </Text>
            </Pressable>

            {mode === 'login' && (
              <Pressable
                onPress={handleBiometric}
                style={[styles.bioBtn, { backgroundColor: colors.tertiarySurface }]}
              >
                <ScanFace size={18} color={colors.accent} />
                <Text style={[styles.bioText, { color: colors.textPrimary }]}>
                  {t.auth.faceId}
                </Text>
              </Pressable>
            )}
          </GlassCard>

          <Pressable
            onPress={handleBiometric}
            style={[styles.demoBtn, { borderColor: colors.border }]}
          >
            <Text style={[styles.demoBtnText, { color: colors.accent }]}>
              {t.auth.demoMember}
            </Text>
          </Pressable>

          <View style={styles.securityNote}>
            <ShieldCheck size={14} color={colors.success} />
            <Text style={[styles.securityText, { color: colors.textTertiary }]}>
              {t.auth.securityNote}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotVisible(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.overlayBg }]}
          onPress={() => setForgotVisible(false)}
        >
          <Pressable
            style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Reset Password
            </Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              {forgotSent
                ? `Demo reset link prepared for ${email || 'your account'}. You can sign in directly with the pre-filled demo pass.`
                : 'Enter your member email to receive a password reset link (simulated locally).'}
            </Text>
            {!forgotSent ? (
              <Pressable
                onPress={() => setForgotSent(true)}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.primaryBtnText}>Send Reset Link</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => setForgotVisible(false)}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.primaryBtnText}>Done</Text>
              </Pressable>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 6 },
  langPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADII.full, borderWidth: StyleSheet.hairlineWidth },
  langText: { fontSize: 11, fontWeight: '700' },
  errorText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
    gap: 18,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  brandSub: {
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 280,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: RADII.input,
    padding: 3,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segText: {
    fontSize: 14,
    fontWeight: '600',
  },
  formCard: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 2,
  },
  input: {
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rememberText: {
    fontSize: 13,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtn: {
    paddingVertical: 14,
    borderRadius: RADII.input,
    alignItems: 'center',
    marginTop: 2,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  bioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADII.input,
  },
  bioText: {
    fontSize: 14,
    fontWeight: '600',
  },
  demoBtn: {
    paddingVertical: 12,
    borderRadius: RADII.input,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  demoBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  securityText: {
    fontSize: 11,
    textAlign: 'center',
    flexShrink: 1,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: RADII.hero,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
