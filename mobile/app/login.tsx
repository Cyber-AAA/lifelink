import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import Colors from '../constants/Colors';
import { authService, supabase } from '../services/api';
import { showAlert } from '../utils/alert';

WebBrowser.maybeCompleteAuthSession();

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

function extractAuthParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const queryStart = url.indexOf('?');
  const hashStart = url.indexOf('#');

  const queryPart =
    queryStart !== -1
      ? url.slice(queryStart + 1, hashStart !== -1 && hashStart > queryStart ? hashStart : undefined)
      : '';
  const hashPart = hashStart !== -1 ? url.slice(hashStart + 1) : '';

  for (const part of [queryPart, hashPart]) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const key = decodeURIComponent(pair.slice(0, eqIdx));
      const val = decodeURIComponent(pair.slice(eqIdx + 1));
      if (key) params[key] = val;
    }
  }
  return params;
}

export default function LoginScreen() {
  const router = useRouter();

  // Mode: 'phone' or 'email'
  const [authMode, setAuthMode] = useState<'phone' | 'email'>('phone');
  const [emailMethod, setEmailMethod] = useState<'otp' | 'password'>('otp');
  const [isRegister, setIsRegister] = useState(false);

  // Phone OTP Flow
  const [phone, setPhone] = useState('+92 300 1234567');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Email Flow (OTP & Password)
  const [email, setEmail] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedBlood, setSelectedBlood] = useState('O+');

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const syncSupabaseSession = async (
    accessToken: string,
    userMeta?: { full_name?: string; name?: string } | null,
    userEmail?: string | null
  ) => {
    const resolvedName =
      fullName.trim() ||
      userMeta?.full_name ||
      userMeta?.name ||
      userEmail?.split('@')[0] ||
      'LifeLink Member';
    await authService.supabaseSync(accessToken, {
      name: resolvedName,
      bloodGroup: isRegister || emailMethod === 'otp' ? selectedBlood : undefined,
    });
    router.replace('/(tabs)');
  };

  // On web, complete Google OAuth redirect if returning to /login with tokens or auth code in URL
  useEffect(() => {
    if (Platform.OS !== 'web' || !supabase || typeof window === 'undefined') return;
    const href = window.location.href;
    const params = extractAuthParams(href);
    const hasCallbackParams = Boolean(params.access_token || params.code || params.error_description);

    if (!hasCallbackParams) return;

    if (params.error_description) {
      showAlert('Google Sign-In Failed', params.error_description.replace(/\+/g, ' '));
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    let cancelled = false;
    setGoogleLoading(true);
    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (cancelled) return;
        if (error) throw error;
        if (data.session?.access_token) {
          window.history.replaceState({}, document.title, window.location.pathname);
          await syncSupabaseSession(
            data.session.access_token,
            data.session.user?.user_metadata,
            data.session.user?.email
          );
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          showAlert('Google Sign-In Failed', err?.response?.data?.message || err?.message || 'Unable to complete Google sign-in.');
        }
      })
      .finally(() => {
        if (!cancelled) setGoogleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 1. Phone OTP Handler
  const handleSendOtp = async () => {
    const formatted = phone.replace(/\s+/g, '');
    if (!/^\+[1-9]\d{7,14}$/.test(formatted)) {
      showAlert('Invalid Phone', 'Please enter a valid international phone number in E.164 format (e.g. +923001234567).');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.sendOtp(formatted);
      setOtpSent(true);
      const debugCode = res?.data?.debugOtpCode;
      showAlert(
        'Code Dispatched 📲',
        debugCode
          ? `A 6-digit verification code was sent to ${formatted}.\n(Dev code: ${debugCode})`
          : `A 6-digit verification code was sent to ${formatted}.`
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Unable to send verification code.';
      showAlert('OTP Dispatch Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length < 4) {
      showAlert('Enter Code', 'Please enter the verification code sent to your phone.');
      return;
    }

    setLoading(true);
    try {
      await authService.verifyOtp(phone.replace(/\s+/g, ''), otpCode.trim());
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Invalid code. Please try again.';
      showAlert('Verification Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  // 2. Email OTP (Supabase) Handlers
  const handleSendEmailOtp = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      showAlert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (!supabase) {
      showAlert(
        'Supabase Not Configured',
        'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, or sign in with Phone SMS.'
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          shouldCreateUser: true,
          data: fullName.trim() ? { full_name: fullName.trim() } : undefined,
        },
      });
      if (error) throw error;
      setEmailOtpSent(true);
      showAlert(
        'Code Sent ✉️',
        `A verification code has been sent to ${trimmedEmail}. Check your inbox (and spam folder).`
      );
    } catch (err: any) {
      showAlert('Email OTP Failed', err?.message || 'Unable to send email verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    const trimmedEmail = email.trim();
    const token = emailOtpCode.trim();
    if (token.length < 6) {
      showAlert('Enter Code', 'Please enter the verification code from your email.');
      return;
    }
    if (!supabase) {
      showAlert('Supabase Not Configured', 'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: trimmedEmail,
        token,
        type: 'email',
      });
      if (error) throw error;
      if (!data.session?.access_token) {
        throw new Error('No active session returned after OTP verification.');
      }
      await syncSupabaseSession(
        data.session.access_token,
        data.user?.user_metadata,
        data.user?.email
      );
    } catch (err: any) {
      showAlert(
        'Verification Failed',
        err?.response?.data?.message || err?.message || 'Invalid or expired code. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // 3. Google OAuth (Supabase) Handler
  const handleGoogleSignIn = async () => {
    if (!supabase) {
      showAlert(
        'Supabase Not Configured',
        'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to use Google sign-in.'
      );
      return;
    }

    setGoogleLoading(true);
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/login`,
          },
        });
        if (error) throw error;
        return;
      }

      const redirectTo = Linking.createURL('login');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data?.url) throw new Error('Google OAuth URL was not returned by Supabase.');

      const authResult = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (authResult.type !== 'success' || !authResult.url) {
        return;
      }

      const params = extractAuthParams(authResult.url);
      if (params.error_description) {
        throw new Error(params.error_description.replace(/\+/g, ' '));
      }

      let session = null;
      if (params.code) {
        const { data: exchangeData, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(params.code);
        if (exchangeErr) throw exchangeErr;
        session = exchangeData.session;
      } else if (params.access_token && params.refresh_token) {
        const { data: setData, error: setErr } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (setErr) throw setErr;
        session = setData.session;
      } else {
        const { data: sessionData } = await supabase.auth.getSession();
        session = sessionData.session;
      }

      if (!session?.access_token) {
        throw new Error('Could not complete Google sign-in session.');
      }

      await syncSupabaseSession(session.access_token, session.user?.user_metadata, session.user?.email);
    } catch (err: any) {
      showAlert(
        'Google Sign-In Failed',
        err?.response?.data?.message || err?.message || 'Unable to sign in with Google.'
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  // 4. Email / Password (Supabase) Handler
  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim()) {
      showAlert('Required Fields', 'Please enter your email and password.');
      return;
    }

    if (!supabase) {
      showAlert(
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
          showAlert('Verify Your Email', 'Check your inbox to confirm your email before signing in.');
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
      showAlert('Sign-In Failed', msg);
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
                  {emailMethod === 'otp'
                    ? 'Email Verification Code (OTP)'
                    : isRegister
                      ? 'Register Donor Account'
                      : 'Sign In with Supabase'}
                </Text>
                <Text style={styles.formSub}>
                  {emailMethod === 'otp'
                    ? 'We will send a one-time code to your email — no password needed.'
                    : isRegister
                      ? 'Join verified emergency response network.'
                      : 'Access your donation history and active beacons.'}
                </Text>

                {/* Sub-mode switcher: OTP Code vs Password */}
                <View style={styles.subModeRow}>
                  <TouchableOpacity
                    style={[styles.subModePill, emailMethod === 'otp' && styles.subModePillActive]}
                    onPress={() => {
                      setEmailMethod('otp');
                      setEmailOtpSent(false);
                    }}
                  >
                    <Text style={[styles.subModeText, emailMethod === 'otp' && styles.subModeTextActive]}>
                      OTP Code
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.subModePill, emailMethod === 'password' && styles.subModePillActive]}
                    onPress={() => setEmailMethod('password')}
                  >
                    <Text style={[styles.subModeText, emailMethod === 'password' && styles.subModeTextActive]}>
                      Password
                    </Text>
                  </TouchableOpacity>
                </View>

                {emailMethod === 'otp' ? (
                  <>
                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>Email Address</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="you@example.com"
                        placeholderTextColor="#94A3B8"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        editable={!emailOtpSent}
                      />
                    </View>

                    {emailOtpSent && (
                      <View style={styles.inputWrap}>
                        <Text style={styles.inputLabel}>Enter Email OTP Code</Text>
                        <TextInput
                          style={[styles.input, styles.otpInput]}
                          placeholder="123456"
                          placeholderTextColor="#94A3B8"
                          value={emailOtpCode}
                          onChangeText={setEmailOtpCode}
                          keyboardType="number-pad"
                          maxLength={8}
                        />
                      </View>
                    )}

                    <TouchableOpacity
                      style={[styles.primaryBtn, (loading || googleLoading) && styles.btnDisabled]}
                      disabled={loading || googleLoading}
                      onPress={emailOtpSent ? handleVerifyEmailOtp : handleSendEmailOtp}
                      activeOpacity={0.85}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.primaryBtnText}>
                          {emailOtpSent ? 'Verify Code & Enter' : 'Send Email Verification Code'}
                        </Text>
                      )}
                    </TouchableOpacity>

                    {emailOtpSent && (
                      <View style={styles.otpLinksRow}>
                        <TouchableOpacity
                          style={styles.resendBtn}
                          onPress={() => {
                            setEmailOtpSent(false);
                            setEmailOtpCode('');
                          }}
                        >
                          <Text style={styles.resendText}>Change Email</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.resendBtn}
                          disabled={loading}
                          onPress={handleSendEmailOtp}
                        >
                          <Text style={styles.resendText}>Resend Code</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </>
                ) : (
                  <>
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
                      style={[styles.primaryBtn, (loading || googleLoading) && styles.btnDisabled]}
                      disabled={loading || googleLoading}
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
                  </>
                )}
              </View>
            )}

            {/* Divider + Google Sign-In */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={[styles.googleBtn, (loading || googleLoading) && styles.googleBtnDisabled]}
              disabled={loading || googleLoading}
              onPress={handleGoogleSignIn}
              activeOpacity={0.85}
            >
              {googleLoading ? (
                <ActivityIndicator color="#0F172A" />
              ) : (
                <Text style={styles.googleBtnText}>G   Continue with Google</Text>
              )}
            </TouchableOpacity>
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
  subModeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  subModePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  subModePillActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#7A0010',
  },
  subModeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  subModeTextActive: {
    color: '#7A0010',
    fontWeight: '800',
  },
  otpLinksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  googleBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  googleBtnDisabled: {
    opacity: 0.6,
  },
  googleBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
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
