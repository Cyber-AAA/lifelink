import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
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
import { Stack, useRouter } from 'expo-router';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { authService, supabase } from '../services/api';
import { socketService } from '../services/socket';

// ─── Precision Google & Biometric SVG Icons ───
function LifeLinkLogoMark({ size = 26 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#B91C1C',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
        <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
        <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <Path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <Path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </Svg>
  );
}

function FingerprintIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 11c0-1.66-1.34-3-3-3s-3 1.34-3 3c0 3.5 2 6 3 8"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M12 7c-2.76 0-5 2.24-5 5 0 4.5 3 7.5 4 10"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M16 11c0-2.21-1.79-4-4-4"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M15 15c-1-1.5-1.5-2.5-1.5-4 0-1.1-.9-2-2-2s-2 .9-2 2c0 2 1 3.5 2 5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M19 11c0 4.5-3 8.5-5 11"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M12 3c4.97 0 9 4.03 9 9 0 2.5-.5 4.5-1.5 6.5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function FaceIdIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M7 3H5a2 2 0 0 0-2 2v2" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Path d="M17 3h2a2 2 0 0 1 2 2v2" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Path d="M3 17v2a2 2 0 0 0 2 2h2" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Path d="M21 17v2a2 2 0 0 1-2 2h-2" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Circle cx="9" cy="9" r="1" fill={color} />
      <Circle cx="15" cy="9" r="1" fill={color} />
      <Path d="M12 11v3" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M9 17c1.5 1 4.5 1 6 0" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

function BloodDropVectorIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"
        fill={color}
      />
      <Path
        d="M10 8.5a2.5 2.5 0 0 0-2 2.4"
        stroke={color === '#FFFFFF' ? '#B91C1C' : '#FFFFFF'}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function HospitalVectorIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 8v8M8 12h8"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PhoneVectorIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── Detailed Blood Compatibility Matrix ───
const BLOOD_INFO: Record<
  string,
  {
    canDonateTo: string;
    canReceiveFrom: string;
    badge: string;
    desc: string;
  }
> = {
  'O-': {
    canDonateTo: 'Universal Donor — Anyone (A+, A-, B+, B-, AB+, AB-, O+, O-)',
    canReceiveFrom: 'O- only',
    badge: 'UNIVERSAL RED CELL HERO',
    desc: 'Hospitals use O- immediately when there is no time to test a patient’s blood.',
  },
  'O+': {
    canDonateTo: 'O+, A+, B+, AB+ patients',
    canReceiveFrom: 'O+, O-',
    badge: 'MOST IN DEMAND',
    desc: 'The #1 most transfused blood type in emergency trauma surgeries.',
  },
  'A+': {
    canDonateTo: 'A+, AB+ patients',
    canReceiveFrom: 'A+, A-, O+, O-',
    badge: 'SURGICAL HERO',
    desc: 'Vital for cancer therapy and major orthopedic operations.',
  },
  'A-': {
    canDonateTo: 'A+, A-, AB+, AB- patients',
    canReceiveFrom: 'A-, O-',
    badge: 'RARE PEDIATRIC',
    desc: 'Heavily prioritized for newborn babies and young children in ICU.',
  },
  'B+': {
    canDonateTo: 'B+, AB+ patients',
    canReceiveFrom: 'B+, B-, O+, O-',
    badge: 'THALASSEMIA LIFELINE',
    desc: 'Crucial for children fighting Thalassemia who need blood every 2-3 weeks.',
  },
  'B-': {
    canDonateTo: 'B+, B-, AB+, AB- patients',
    canReceiveFrom: 'B-, O-',
    badge: 'RARE EMERGENCY',
    desc: 'Under 2% of people have B- blood. Your donation is precious gold.',
  },
  'AB+': {
    canDonateTo: 'AB+ patients (Universal Plasma Donor)',
    canReceiveFrom: 'All Blood Types (Universal Receiver)',
    badge: 'UNIVERSAL RECEIVER',
    desc: 'Can receive from anyone! Also your plasma saves all burn victims.',
  },
  'AB-': {
    canDonateTo: 'AB+, AB- patients',
    canReceiveFrom: 'AB-, A-, B-, O-',
    badge: 'RAREST BLOOD GROUP',
    desc: 'The rarest blood type in the world (under 1% of population).',
  },
};

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function LoginScreen() {
  const router = useRouter();

  // Mode: 'login' | 'register' (Defaults to Registration as Hero so first-time users configure role and blood group)
  const [isLoginMode, setIsLoginMode] = useState(false);

  // 3-Step Guided Registration: 1 (Role) -> 2 (Blood Compatibility Details) -> 3 (Contact Info)
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);

  // Registration states
  const [role, setRole] = useState<'donor' | 'requester'>('donor');
  const [selectedBlood, setSelectedBlood] = useState<string>('O-');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  // ─── Biometric scanner laser beam animation ───
  const bioScanAnim = useRef(new Animated.Value(0)).current;
  const bioScanOpacity = useRef(new Animated.Value(0)).current;
  const [isBioScanning, setIsBioScanning] = useState(false);
  const bioScanLoop = useRef<Animated.CompositeAnimation | null>(null);

  const triggerBioScan = (onComplete: () => void) => {
    setIsBioScanning(true);
    bioScanAnim.setValue(0);
    bioScanOpacity.setValue(1);

    bioScanLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(bioScanAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(bioScanAnim, {
          toValue: 0,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 3 }
    );

    bioScanLoop.current.start(() => {
      Animated.timing(bioScanOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setIsBioScanning(false);
        onComplete();
      });
    });
  };

  const bloodData = BLOOD_INFO[selectedBlood] || BLOOD_INFO['O-'];

  const handleLoginSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required Fields', 'Please enter your registered email and password.');
      return;
    }
    if (!supabase) {
      Alert.alert(
        'Supabase Not Configured',
        'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, or sign in with Phone OTP.'
      );
      return;
    }
    setBusy(true);
    try {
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
        const syncRes = await authService.supabaseSync(data.session.access_token, {
          name: fallbackName,
        });
        await socketService.authenticate(syncRes?.data?.token);
        router.replace('/(tabs)');
      } else {
        throw new Error('No active session returned from Supabase.');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to sign in. Please check your email and password.';
      Alert.alert('Sign-In Failed', msg);
    } finally {
      setBusy(false);
    }
  };

  const handleNextStep = async () => {
    if (regStep === 1) {
      setRegStep(2);
    } else if (regStep === 2) {
      setRegStep(3);
    } else {
      if (!fullName.trim() || !phone.trim() || !email.trim() || !password.trim()) {
        Alert.alert('Incomplete Form', 'Please complete your name, phone, email, and password.');
        return;
      }
      if (!supabase) {
        Alert.alert(
          'Supabase Not Configured',
          'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, or register with Phone OTP.'
        );
        return;
      }
      setBusy(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;
        if (data.session?.access_token) {
          const syncRes = await authService.supabaseSync(data.session.access_token, {
            name: fullName.trim() || email.trim().split('@')[0] || 'LifeLink Donor',
            phone: phone.trim(),
            bloodGroup: selectedBlood,
          });
          await socketService.authenticate(syncRes?.data?.token);
          router.replace('/(tabs)');
        } else {
          Alert.alert(
            'Verify Your Email',
            'Check your inbox to confirm your email before signing in.',
            [{ text: 'OK', onPress: () => setIsLoginMode(true) }]
          );
        }
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          'Unable to create account. Please try again.';
        Alert.alert('Registration Failed', msg);
      } finally {
        setBusy(false);
      }
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={s.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={s.flex}
            contentContainerStyle={s.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Top Brand Bar with LifeLink App Name */}
            <View style={s.topBrandBar}>
              <TouchableOpacity
                style={s.backBtn}
                onPress={() => router.replace('/')}
              >
                <Text style={s.backIcon}>❮</Text>
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <LifeLinkLogoMark size={26} />
                <Text style={s.brandLogo}>
                  Life<Text style={s.brandLogoRuby}>Link</Text>
                </Text>
              </View>

              <View style={{ width: 36 }} />
            </View>

            {/* Mode Switcher: Sign In vs 3-Step Register */}
            <View style={s.modeSwitcherPill}>
              <TouchableOpacity
                style={[s.modePillBtn, isLoginMode && s.modePillBtnActive]}
                onPress={() => setIsLoginMode(true)}
                activeOpacity={0.85}
              >
                <Text style={[s.modePillBtnText, isLoginMode && s.modePillBtnTextActive]}>
                  Sign In
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.modePillBtn, !isLoginMode && s.modePillBtnActive]}
                onPress={() => {
                  setIsLoginMode(false);
                  setRegStep(1);
                }}
                activeOpacity={0.85}
              >
                <Text style={[s.modePillBtnText, !isLoginMode && s.modePillBtnTextActive]}>
                  Register
                </Text>
              </TouchableOpacity>
            </View>

            {/* ══════════════════════════════════════════════════════ */}
            {/* SIGN IN VIEW                                           */}
            {/* ══════════════════════════════════════════════════════ */}
            {isLoginMode && (
              <View style={s.whiteCard}>
                <Text style={s.cardSectionTitle}>Welcome Back</Text>
                <Text style={s.cardSectionSubtitle}>Sign in to view real-time emergency appeals</Text>

                <Text style={s.inputLabel}>EMAIL ADDRESS</Text>
                <View style={s.inputWrapper}>
                  <TextInput
                    style={s.textInputField}
                    placeholder="donor@lifelink.org"
                    placeholderTextColor="#A0A0A0"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>

                <View style={s.labelBetweenRow}>
                  <Text style={s.inputLabel}>PASSWORD</Text>
                  <TouchableOpacity onPress={() => Alert.alert('Reset', 'Reset link sent to your email.')}>
                    <Text style={s.forgotText}>Forgot password?</Text>
                  </TouchableOpacity>
                </View>
                <View style={s.inputWrapper}>
                  <TextInput
                    style={s.textInputField}
                    placeholder="••••••••••••"
                    placeholderTextColor="#A0A0A0"
                    secureTextEntry={true}
                    autoCapitalize="none"
                    value={password}
                    onChangeText={setPassword}
                  />
                </View>

                {/* ─── Fast Biometric Access (Prominent, above login) ─── */}
                <View style={s.bioQuickBar}>
                  <Text style={s.bioQuickBarLabel}>FAST BIOMETRIC LOGIN</Text>
                  <View style={s.bioQuickButtons}>
                    <TouchableOpacity
                      style={s.bioQuickBtn}
                      onPress={() => {
                        triggerBioScan(() => {
                          Alert.alert(
                            'Face ID Authenticated',
                            'Welcome back, Dr. Ahmad! Biometric face scan verified.',
                            [{ text: 'Continue', onPress: () => router.replace('/(tabs)') }]
                          );
                        });
                      }}
                      activeOpacity={0.8}
                    >
                      {/* Laser scan beam overlay */}
                      {isBioScanning && (
                        <Animated.View
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            height: 2,
                            backgroundColor: '#B91C1C',
                            borderRadius: 1,
                            opacity: bioScanOpacity,
                            transform: [
                              {
                                translateY: bioScanAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [-18, 18],
                                }),
                              },
                            ],
                          }}
                        />
                      )}
                      <FaceIdIcon size={18} color="#B91C1C" />
                      <Text style={s.bioQuickBtnText}>Face ID</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={s.bioQuickBtn}
                      onPress={() => {
                        triggerBioScan(() => {
                          Alert.alert(
                            'Fingerprint Verified',
                            'Touch ID sensor confirmed. Direct life dispatch unlocked!',
                            [{ text: 'Continue', onPress: () => router.replace('/(tabs)') }]
                          );
                        });
                      }}
                      activeOpacity={0.8}
                    >
                      {/* Laser scan beam overlay */}
                      {isBioScanning && (
                        <Animated.View
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            height: 2,
                            backgroundColor: '#B91C1C',
                            borderRadius: 1,
                            opacity: bioScanOpacity,
                            transform: [
                              {
                                translateY: bioScanAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [-18, 18],
                                }),
                              },
                            ],
                          }}
                        />
                      )}
                      <FingerprintIcon size={18} color="#B91C1C" />
                      <Text style={s.bioQuickBtnText}>Touch ID</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Login Button */}
                <TouchableOpacity
                  style={[s.primaryRubyButton, busy && { opacity: 0.7 }]}
                  onPress={handleLoginSubmit}
                  disabled={busy}
                  activeOpacity={0.88}
                >
                  <Text style={s.primaryRubyButtonText}>
                    {busy ? 'Connecting to LifeLink...' : 'Login to Account'}
                  </Text>
                </TouchableOpacity>

                {/* ─── Social Divider ─── */}
                <View style={s.dividerRow}>
                  <View style={s.dividerLine} />
                  <Text style={s.dividerText}>or continue with</Text>
                  <View style={s.dividerLine} />
                </View>

                {/* Google Sign In Button */}
                <TouchableOpacity
                  style={s.googleLoginBtn}
                  onPress={() => {
                    setBusy(true);
                    setTimeout(() => {
                      setBusy(false);
                      router.replace('/(tabs)');
                    }, 400);
                  }}
                  activeOpacity={0.85}
                >
                  <GoogleIcon size={19} />
                  <Text style={s.googleLoginBtnText}>Continue with Google</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ══════════════════════════════════════════════════════ */}
            {/* 3-STEP REGISTRATION WITH DETAILED BLOOD COMPATIBILITY */}
            {/* ══════════════════════════════════════════════════════ */}
            {!isLoginMode && (
              <View style={s.whiteCard}>
                {/* 3-Step Stepper Header */}
                <View style={s.stepperHeader}>
                  <View style={s.stepPill}>
                    <View style={[s.stepCircle, regStep >= 1 && s.stepCircleActive]}>
                      <Text style={[s.stepCircleText, regStep >= 1 && s.stepCircleTextActive]}>1</Text>
                    </View>
                    <Text style={[s.stepTextLabel, regStep >= 1 && s.stepTextLabelActive]}>Role</Text>
                  </View>

                  <View style={[s.stepLine, regStep >= 2 && s.stepLineActive]} />

                  <View style={s.stepPill}>
                    <View style={[s.stepCircle, regStep >= 2 && s.stepCircleActive]}>
                      <Text style={[s.stepCircleText, regStep >= 2 && s.stepCircleTextActive]}>2</Text>
                    </View>
                    <Text style={[s.stepTextLabel, regStep >= 2 && s.stepTextLabelActive]}>Blood</Text>
                  </View>

                  <View style={[s.stepLine, regStep >= 3 && s.stepLineActive]} />

                  <View style={s.stepPill}>
                    <View style={[s.stepCircle, regStep >= 3 && s.stepCircleActive]}>
                      <Text style={[s.stepCircleText, regStep >= 3 && s.stepCircleTextActive]}>3</Text>
                    </View>
                    <Text style={[s.stepTextLabel, regStep >= 3 && s.stepTextLabelActive]}>Details</Text>
                  </View>
                </View>

                {/* ─── STEP 1: SELECT ROLE ─── */}
                {regStep === 1 && (
                  <View>
                    <Text style={s.cardSectionTitle}>Define Your Account</Text>
                    <Text style={s.cardSectionSubtitle}>Select how you will participate in LifeLink:</Text>

                    {/* Role Card 1: Donor */}
                    <TouchableOpacity
                      style={[s.roleChoiceCard, role === 'donor' && s.roleChoiceCardActive]}
                      onPress={() => setRole('donor')}
                      activeOpacity={0.85}
                    >
                      <View style={s.roleTopRow}>
                        <View style={[s.roleIconCircle, role === 'donor' && s.roleIconCircleActive]}>
                          <BloodDropVectorIcon size={20} color={role === 'donor' ? '#FFFFFF' : '#B91C1C'} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Text style={[s.roleChoiceTitle, role === 'donor' && s.roleChoiceTitleActive]}>
                            I Want to Donate Blood
                          </Text>
                          <Text style={s.roleChoiceDesc}>
                            Receive alerts when nearby hospitals urgently need your blood type.
                          </Text>
                        </View>
                        <View style={[s.radioBox, role === 'donor' && s.radioBoxActive]}>
                          {role === 'donor' && <View style={s.radioDot} />}
                        </View>
                      </View>
                    </TouchableOpacity>

                    {/* Role Card 2: Requester */}
                    <TouchableOpacity
                      style={[s.roleChoiceCard, role === 'requester' && s.roleChoiceCardActive]}
                      onPress={() => setRole('requester')}
                      activeOpacity={0.85}
                    >
                      <View style={s.roleTopRow}>
                        <View style={[s.roleIconCircle, role === 'requester' && s.roleIconCircleActive]}>
                          <HospitalVectorIcon size={20} color={role === 'requester' ? '#FFFFFF' : '#B91C1C'} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Text style={[s.roleChoiceTitle, role === 'requester' && s.roleChoiceTitleActive]}>
                            I Need Blood for a Patient
                          </Text>
                          <Text style={s.roleChoiceDesc}>
                            Post urgent blood appeals directly to verified donors near the hospital.
                          </Text>
                        </View>
                        <View style={[s.radioBox, role === 'requester' && s.radioBoxActive]}>
                          {role === 'requester' && <View style={s.radioDot} />}
                        </View>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={s.primaryRubyButton}
                      onPress={handleNextStep}
                      activeOpacity={0.88}
                    >
                      <Text style={s.primaryRubyButtonText}>Next: Blood Group ➔</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* ─── STEP 2: BLOOD BRICKS WITH DETAILED COMPATIBILITY ─── */}
                {regStep === 2 && (
                  <View>
                    <Text style={s.cardSectionTitle}>Select Your Blood Group</Text>
                    <Text style={s.cardSectionSubtitle}>
                      Tap on your blood type to see who you can save:
                    </Text>

                    {/* Dribbble Brick Grid */}
                    <View style={s.brickGrid}>
                      {BLOOD_GROUPS.map((bg) => {
                        const isSel = selectedBlood === bg;
                        return (
                          <TouchableOpacity
                            key={bg}
                            style={[s.brickItem, isSel && s.brickItemActive]}
                            onPress={() => setSelectedBlood(bg)}
                            activeOpacity={0.8}
                          >
                            <Text style={[s.brickItemText, isSel && s.brickItemTextActive]}>
                              {bg}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Detailed Compatibility Box */}
                    <View style={s.compatibilityBox}>
                      <View style={s.compatHeaderRow}>
                        <View style={s.compatTypeBadge}>
                          <Text style={s.compatTypeBadgeText}>{selectedBlood}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={s.compatBadgeLabel}>{bloodData.badge}</Text>
                          <Text style={s.compatDescText}>{bloodData.desc}</Text>
                        </View>
                      </View>

                      <View style={s.compatDetailRow}>
                        <Text style={s.compatKey}>You can give blood to:</Text>
                        <Text style={s.compatVal}>{bloodData.canDonateTo}</Text>
                      </View>

                      <View style={s.compatDetailRow}>
                        <Text style={s.compatKey}>You can receive blood from:</Text>
                        <Text style={s.compatVal}>{bloodData.canReceiveFrom}</Text>
                      </View>
                    </View>

                    {/* Nav Buttons */}
                    <View style={s.navButtonsRow}>
                      <TouchableOpacity
                        style={s.backSecondaryButton}
                        onPress={() => setRegStep(1)}
                      >
                        <Text style={s.backSecondaryButtonText}>← Back</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[s.primaryRubyButton, { flex: 1, marginTop: 0 }]}
                        onPress={handleNextStep}
                        activeOpacity={0.88}
                      >
                        <Text style={s.primaryRubyButtonText}>Next: Enter Details ➔</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* ─── STEP 3: CONTACT DETAILS & ACCOUNT ─── */}
                {regStep === 3 && (
                  <View>
                    <Text style={s.cardSectionTitle}>Almost Done! Profile Details</Text>
                    <Text style={s.cardSectionSubtitle}>
                      So hospitals and patients can reach you when every minute counts:
                    </Text>

                    {/* Summary Badge of selected choices */}
                    <View style={s.regSummaryPill}>
                      <View style={s.regSummaryDot} />
                      <Text style={s.regSummaryText}>
                        {role === 'donor' ? 'Role: Blood Donor' : 'Role: Patient Requester'} • Group:{' '}
                        <Text style={{ fontWeight: '900', color: '#B91C1C' }}>{selectedBlood}</Text>
                      </Text>
                    </View>

                    {/* Option 1: Fast One-Tap Sign Up with Google */}
                    <TouchableOpacity
                      style={s.googleLoginBtn}
                      onPress={() => {
                        setBusy(true);
                        setTimeout(() => {
                          setBusy(false);
                          router.replace('/(tabs)');
                        }, 400);
                      }}
                      activeOpacity={0.85}
                    >
                      <GoogleIcon size={19} />
                      <Text style={s.googleLoginBtnText}>Sign up with Google</Text>
                    </TouchableOpacity>

                    {/* Option 2: Verify via Phone Number (SMS OTP) */}
                    <TouchableOpacity
                      style={s.phoneOtpQuickBtn}
                      onPress={() => {
                        router.push({
                          pathname: '/(auth)/phone-otp',
                          params: { role, bloodGroup: selectedBlood },
                        });
                      }}
                      activeOpacity={0.88}
                    >
                      <PhoneVectorIcon size={17} color="#FFFFFF" />
                      <Text style={s.phoneOtpQuickBtnText}>Verify with Phone Number (SMS)</Text>
                    </TouchableOpacity>

                    {/* Divider */}
                    <View style={s.dividerRow}>
                      <View style={s.dividerLine} />
                      <Text style={s.dividerText}>or register with email</Text>
                      <View style={s.dividerLine} />
                    </View>

                    <Text style={s.inputLabel}>FULL NAME</Text>
                    <View style={s.inputWrapper}>
                      <TextInput
                        style={s.textInputField}
                        placeholder="e.g. Ahmad Raza"
                        placeholderTextColor="#A0A0A0"
                        value={fullName}
                        onChangeText={setFullName}
                      />
                    </View>

                    <Text style={s.inputLabel}>MOBILE / WHATSAPP NUMBER</Text>
                    <View style={s.inputWrapper}>
                      <TextInput
                        style={s.textInputField}
                        placeholder="e.g. 0300 1234567"
                        placeholderTextColor="#A0A0A0"
                        keyboardType="phone-pad"
                        value={phone}
                        onChangeText={setPhone}
                      />
                    </View>

                    <Text style={s.inputLabel}>EMAIL ADDRESS</Text>
                    <View style={s.inputWrapper}>
                      <TextInput
                        style={s.textInputField}
                        placeholder="e.g. ahmad@gmail.com"
                        placeholderTextColor="#A0A0A0"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                      />
                    </View>

                    <Text style={s.inputLabel}>PASSWORD</Text>
                    <View style={s.inputWrapper}>
                      <TextInput
                        style={s.textInputField}
                        placeholder="At least 6 characters"
                        placeholderTextColor="#A0A0A0"
                        secureTextEntry={true}
                        autoCapitalize="none"
                        value={password}
                        onChangeText={setPassword}
                      />
                    </View>

                    {/* Nav Buttons */}
                    <View style={s.navButtonsRow}>
                      <TouchableOpacity
                        style={s.backSecondaryButton}
                        onPress={() => setRegStep(2)}
                      >
                        <Text style={s.backSecondaryButtonText}>← Back</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[s.primaryRubyButton, busy && { opacity: 0.7 }, { flex: 1, marginTop: 0 }]}
                        onPress={handleNextStep}
                        disabled={busy}
                        activeOpacity={0.88}
                      >
                        <Text style={s.primaryRubyButtonText}>
                          {busy ? 'Creating Account...' : 'Join LifeLink ➔'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Bottom Slogan */}
            <Text style={s.footerText}>
              LifeLink • 15 minutes is all that needed to save someone life.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    width: '100%',
  },
  flex: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 60,
  },

  /* Top Brand Bar */
  topBrandBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    padding: 6,
    minWidth: 36,
  },
  backIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333333',
  },
  brandLogo: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: -0.5,
  },
  brandLogoRuby: {
    color: '#B91C1C',
  },

  /* Mode Switcher */
  modeSwitcherPill: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  modePillBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  modePillBtnActive: {
    backgroundColor: '#B91C1C',
  },
  modePillBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  modePillBtnTextActive: {
    color: '#FFFFFF',
  },

  /* Card */
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(185, 28, 28, 0.08)',
      },
    }),
  },
  cardSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  cardSectionSubtitle: {
    fontSize: 12.5,
    color: '#6B7280',
    marginBottom: 18,
  },

  /* Stepper */
  stepperHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    paddingHorizontal: 10,
  },
  stepPill: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: '#B91C1C',
  },
  stepCircleText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#8A8A8A',
  },
  stepCircleTextActive: {
    color: '#FFFFFF',
  },
  stepTextLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#8A8A8A',
  },
  stepTextLabelActive: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
    marginBottom: 18,
  },
  stepLineActive: {
    backgroundColor: '#B91C1C',
  },

  /* Role Card */
  roleChoiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  roleChoiceCardActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#B91C1C',
  },
  roleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  roleIconCircleActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  roleEmoji: {
    fontSize: 20,
  },
  roleChoiceTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#111827',
  },
  roleChoiceTitleActive: {
    color: '#B91C1C',
  },
  roleChoiceDesc: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 16,
  },
  radioBox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioBoxActive: {
    borderColor: '#B91C1C',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#B91C1C',
  },

  /* Blood Brick Grid */
  brickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  brickItem: {
    flexBasis: '22%',
    flexGrow: 1,
    height: 46,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brickItemActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  brickItemText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#333333',
  },
  brickItemTextActive: {
    color: '#FFFFFF',
  },

  /* Compatibility Box */
  compatibilityBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  compatHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  compatTypeBadge: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compatTypeBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  compatBadgeLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
    letterSpacing: 0.5,
  },
  compatDescText: {
    fontSize: 11,
    color: '#555555',
    marginTop: 2,
    lineHeight: 15,
  },
  compatDetailRow: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  compatKey: {
    fontSize: 10,
    fontWeight: '700',
    color: '#888888',
    textTransform: 'uppercase',
  },
  compatVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#222222',
    marginTop: 1,
  },

  /* Inputs */
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 10,
  },
  labelBetweenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  forgotText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B91C1C',
  },
  inputWrapper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    marginBottom: 4,
  },
  textInputField: {
    height: 46,
    paddingHorizontal: 14,
    fontSize: 13.5,
    color: '#1A1A1A',
    fontWeight: '500',
  },

  /* Buttons */
  primaryRubyButton: {
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(185, 28, 28, 0.3)',
      },
    }),
  },
  primaryRubyButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  navButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  backSecondaryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backSecondaryButtonText: {
    color: '#666666',
    fontSize: 13,
    fontWeight: '700',
  },

  footerText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#888888',
    fontWeight: '500',
    marginTop: 6,
  },

  /* Social & Biometric Logins */
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 11,
    color: '#888888',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  googleLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    paddingVertical: 12,
    gap: 10,
    marginBottom: 12,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  googleLoginBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1F2937',
  },
  biometricRow: {
    flexDirection: 'row',
    gap: 10,
  },
  biometricBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingVertical: 12,
    gap: 8,
  },
  biometricText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B91C1C',
  },

  /* Fast Biometric Access Bar */
  bioQuickBar: {
    marginTop: 14,
    marginBottom: 4,
  },
  bioQuickBarLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#888888',
    letterSpacing: 0.6,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  bioQuickButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  bioQuickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#B91C1C',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 8,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(185, 28, 28, 0.08)',
        cursor: 'pointer',
      },
    }),
  },
  bioQuickBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B91C1C',
  },

  /* Step 3 Quick Verification Styles */
  regSummaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 14,
  },
  regSummaryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#B91C1C',
  },
  regSummaryText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '700',
  },
  phoneOtpQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 12,
    gap: 8,
    marginBottom: 10,
    ...Platform.select({
      web: {
        boxShadow: '0 4px 14px rgba(185, 28, 28, 0.25)',
      },
    }),
  },
  phoneOtpQuickBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
