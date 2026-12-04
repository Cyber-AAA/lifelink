import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Platform,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '../constants/Colors';
import { authService, supabase } from '../services/api';

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function LoginScreen() {
  const router = useRouter();

  // Mode: 'phone' or 'email'
  const [authMode, setAuthMode] = useState<'phone' | 'email'>('phone');
  const [isRegister, setIsRegister] = useState(false);

  // Phone OTP Flow
  const [phone, setPhone] = useState('+92 300 1234567');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Email Flow
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedBlood, setSelectedBlood] = useState('O+');

  const [loading, setLoading] = useState(false);

  // 1. Phone OTP Handler
  const handleSendOtp = async () => {
    const formatted = phone.replace(/\s+/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(formatted)) {
      Alert.alert('Invalid Phone', 'Please enter a valid international phone number in E.164 format (e.g. +923001234567).');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.sendOtp(formatted);
      setOtpSent(true);
      const debugCode = res?.data?.debugOtpCode;
      Alert.alert(
        'Code Dispatched 📲',
        debugCode
          ? `A 6-digit verification code was sent to ${formatted}.\n(Dev code: ${debugCode})`
          : `A 6-digit verification code was sent to ${formatted}.`
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Unable to send verification code.';
      Alert.alert('OTP Dispatch Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length < 4) {
      Alert.alert('Enter Code', 'Please enter the verification code sent to your phone.');
      return;
    }

    setLoading(true);
    try {
      await authService.verifyOtp(phone.replace(/\s+/g, ''), otpCode.trim());
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Invalid code. Please try again.';
      Alert.alert('Verification Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  // 2. Email / Supabase Handler
  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required Fields', 'Please enter your email and password.');
      return;
    }

    if (!supabase) {
      Alert.alert(
        'Supabase Not Configured',
        'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, or sign in with Phone SMS.'
      );
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;
        if (data.session?.access_token) {
          await authService.supabaseSync(data.session.access_token, {
            name: fullName.trim() || email.trim().split('@')[0] || 'LifeLink Donor',
            bloodGroup: selectedBlood,
          });
          router.replace('/(tabs)');
        } else {
          Alert.alert('Verify Your Email', 'Check your inbox to confirm your email before signing in.');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;
        if (data.session?.access_token) {
          const fallbackName =
            data.user?.user_metadata?.full_name ||
            data.user?.email?.split('@')[0] ||
            'LifeLink Member';
          await authService.supabaseSync(data.session.access_token, {
            name: fallbackName,
          });
          router.replace('/(tabs)');
        } else {
          throw new Error('No active session returned from Supabase.');
        }
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Unable to authenticate. Please try again.';
      Alert.alert('Sign-In Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Brand Banner */}
          <View style={styles.brandHeader}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoEmoji}>🩸</Text>
            </View>
            <Text style={styles.brandTitle}>LifeLink</Text>
            <Text style={styles.brandSubtitle}>Emergency Blood Delivery & P2P Network</Text>
          </View>

          {/* Mode Switcher Pills */}
          <View style={styles.modeContainer}>
            <TouchableOpacity
              style={[styles.modePill, authMode === 'phone' && styles.modePillActive]}
              onPress={() => setAuthMode('phone')}
            >
              <Text style={[styles.modeText, authMode === 'phone' && styles.modeTextActive]}>
                📱 Phone SMS (Instant)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modePill, authMode === 'email' && styles.modePillActive]}
              onPress={() => setAuthMode('email')}
            >
              <Text style={[styles.modeText, authMode === 'email' && styles.modeTextActive]}>
                ✉️ Supabase Email
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Form Card */}
          <View style={styles.card}>
            {authMode === 'phone' ? (
              // Phone OTP Mode
              <View style={styles.formGroup}>
                <Text style={styles.formTitle}>Instant Phone Verification</Text>
                <Text style={styles.formSub}>
                  Receive an emergency login token via SMS to protect donor records.
                </Text>

                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>Mobile Phone Number (E.164)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="+92 300 1234567"
                    placeholderTextColor="#94A3B8"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    editable={!otpSent}
                  />
                </View>

                {otpSent && (
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>Enter 6-Digit OTP Code</Text>
                    <TextInput
                      style={[styles.input, styles.otpInput]}
                      placeholder="123456"
                      placeholderTextColor="#94A3B8"
                      value={otpCode}
                      onChangeText={setOtpCode}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  disabled={loading}
                  onPress={otpSent ? handleVerifyOtp : handleSendOtp}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {otpSent ? 'Verify Code & Enter' : 'Send SMS Verification Code'}
                    </Text>
                  )}
                </TouchableOpacity>

                {otpSent && (
                  <TouchableOpacity
                    style={styles.resendBtn}
                    onPress={() => setOtpSent(false)}
                  >
                    <Text style={styles.resendText}>Change Phone Number</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              // Email / Supabase Mode
              <View style={styles.formGroup}>
                <Text style={styles.formTitle}>
                  {isRegister ? 'Register Donor Account' : 'Sign In with Supabase'}
                </Text>
                <Text style={styles.formSub}>
                  {isRegister
                    ? 'Join verified emergency response network.'
                    : 'Access your donation history and active beacons.'}
                </Text>

                {isRegister && (
                  <>
                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>Full Legal Name</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Dr. Sana Akhtar"
                        placeholderTextColor="#94A3B8"
                        value={fullName}
                        onChangeText={setFullName}
                      />
                    </View>

                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>Your Blood Type</Text>
                      <View style={styles.bloodRow}>
                        {BLOOD_GROUPS.map((bg) => (
                          <TouchableOpacity
                            key={bg}
                            style={[
                              styles.bloodChip,
                              selectedBlood === bg && styles.bloodChipActive,
                            ]}
                            onPress={() => setSelectedBlood(bg)}
                          >
                            <Text
                              style={[
                                styles.bloodChipText,
                                selectedBlood === bg && styles.bloodChipTextActive,
                              ]}
                            >
                              {bg}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </>
                )}

                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>Email Address</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="doctor@hospital.org"
                    placeholderTextColor="#94A3B8"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••••••"
                    placeholderTextColor="#94A3B8"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, loading && styles.btnDisabled]}
                  disabled={loading}
                  onPress={handleEmailAuth}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {isRegister ? 'Create LifeSaver Profile' : 'Sign In Securely'}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.toggleAuthModeBtn}
                  onPress={() => setIsRegister(!isRegister)}
                >
                  <Text style={styles.toggleAuthText}>
                    {isRegister
                      ? 'Already have an account? Sign In'
                      : "Don't have an account? Register as Donor"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Privacy & Compliance Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              🛡️ HIPAA & ISO-27001 Ready • End-to-End Encrypted Coordination
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  brandHeader: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 8,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#7A0010',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7A0010',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 12,
  },
  logoEmoji: {
    fontSize: 32,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  modeContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    padding: 3,
  },
  modePill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  modePillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  modeTextActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  formGroup: {
    gap: 14,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  formSub: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  inputWrap: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  otpInput: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 6,
    textAlign: 'center',
  },
  bloodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  bloodChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bloodChipActive: {
    backgroundColor: '#7A0010',
    borderColor: '#7A0010',
  },
  bloodChipText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
  },
  bloodChipTextActive: {
    color: '#FFFFFF',
  },
  primaryBtn: {
    backgroundColor: '#7A0010',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: '#7A0010',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  btnDisabled: {
    backgroundColor: '#94A3B8',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  resendBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7A0010',
  },
  toggleAuthModeBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  toggleAuthText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  footerText: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
  },
});
