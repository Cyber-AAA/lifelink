import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';

const BLOOD_INFO: Record<string, { desc: string; badge: string }> = {
  'O-': { desc: 'Universal Red Cell Donor — Critical for emergencies', badge: 'Universal Donor' },
  'O+': { desc: 'Most Common Type — Supplies 80% of urgent trauma needs', badge: 'High Demand' },
  'A+': { desc: 'Vital for transfusions — Donates to A+ and AB+', badge: 'Vital Type' },
  'A-': { desc: 'Rare blood type — Donates to A-, A+, AB-, AB+', badge: 'Rare & Vital' },
  'B+': { desc: 'Crucial for surgery & cancer patients — Donates to B+, AB+', badge: 'Essential' },
  'B-': { desc: 'Scarce supply — Highly valued by emergency blood banks', badge: 'Very Rare' },
  'AB+': { desc: 'Universal Plasma & Platelet Donor for all patients', badge: 'Universal Plasma' },
  'AB-': { desc: 'Rarest blood group — Essential for specialized transfusions', badge: 'Rarest' },
};

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export default function LoginScreen() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState<string>('O+');
  const [role, setRole] = useState<'donor' | 'requester'>('donor');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);

  const submit = () => {
    if (isLogin) {
      if (!email.trim() || !password.trim()) {
        Alert.alert('Required Fields', 'Please enter your registered email and password.');
        return;
      }
    } else {
      if (!name.trim() || !email.trim() || !phone.trim() || !password.trim()) {
        Alert.alert('Incomplete Registration', 'Please fill in all details to join the donor network.');
        return;
      }
    }
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      router.replace('/(tabs)');
    }, 400);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: '#FFF1F2',
          width: '100%',
        }}
      >
        <KeyboardAvoidingView
          style={{ flex: 1, width: '100%' }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Ambient Lighting Orbs in Background */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -60,
              left: -40,
              width: 280,
              height: 280,
              borderRadius: 140,
              backgroundColor: 'rgba(254, 205, 211, 0.65)',
              filter: 'blur(60px)',
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: -40,
              right: -30,
              width: 300,
              height: 300,
              borderRadius: 150,
              backgroundColor: 'rgba(254, 226, 226, 0.8)',
              filter: 'blur(70px)',
            }}
          />

          <ScrollView
            style={{ flex: 1, width: '100%' }}
            contentContainerStyle={{
              flexGrow: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingVertical: 24,
              paddingHorizontal: 14,
              paddingBottom: 60,
            }}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
          >
            {/* ─── Premium Elevated Card ─── */}
            <View
              style={{
                width: '100%',
                maxWidth: 420,
                backgroundColor: 'rgba(255, 255, 255, 0.98)',
                borderRadius: 24,
                paddingVertical: 24,
                paddingHorizontal: 20,
                borderWidth: 1,
                borderColor: 'rgba(254, 205, 211, 0.8)',
                boxShadow:
                  '0 20px 50px -15px rgba(190, 18, 60, 0.12), 0 4px 16px -4px rgba(0, 0, 0, 0.04)',
              }}
            >
              {/* Emergency Pulse Ticker */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  alignSelf: 'center',
                  backgroundColor: '#FFF1F2',
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  borderRadius: 20,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: '#FECDD3',
                }}
              >
                <View
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 4,
                    backgroundColor: '#E11D48',
                    marginRight: 7,
                    boxShadow: '0 0 8px #E11D48',
                  }}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: '#BE123C',
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                  }}
                >
                  LIVE EMERGENCY BLOOD NETWORK
                </Text>
              </View>

              {/* ─── Hero Brand Header ─── */}
              <View style={{ alignItems: 'center', marginBottom: 18 }}>
                {/* Glowing Blood Drop Badge */}
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    backgroundColor: '#FFF1F2',
                    borderWidth: 2,
                    borderColor: '#FECDD3',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                    boxShadow: '0 8px 20px rgba(225, 29, 72, 0.2), inset 0 2px 4px #FFFFFF',
                  }}
                >
                  <Text style={{ fontSize: 32, lineHeight: 38 }}>🩸</Text>
                </View>

                {/* Styled Brand Title */}
                <Text
                  style={{
                    fontSize: 30,
                    fontWeight: '900',
                    color: '#0F172A',
                    letterSpacing: -0.6,
                    textAlign: 'center',
                  }}
                >
                  Life
                  <Text
                    style={{
                      color: '#E11D48',
                      textShadow: '0 4px 14px rgba(225, 29, 72, 0.25)',
                    }}
                  >
                    Link
                  </Text>
                </Text>

                <Text
                  style={{
                    fontSize: 12.5,
                    color: '#64748B',
                    textAlign: 'center',
                    marginTop: 4,
                    lineHeight: 17,
                    fontWeight: '500',
                    paddingHorizontal: 6,
                  }}
                >
                  {isLogin
                    ? 'Sign in to respond to urgent blood requests'
                    : 'Join 50,000+ donors saving lives in real-time'}
                </Text>

                {/* High-Fidelity Stats Bar */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#F8FAFC',
                    borderRadius: 12,
                    paddingVertical: 9,
                    paddingHorizontal: 10,
                    marginTop: 14,
                    width: '100%',
                    borderWidth: 1,
                    borderColor: '#F1F5F9',
                  }}
                >
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#E11D48' }}>
                      50,000+
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1, fontWeight: '600' }}>
                      Hero Donors
                    </Text>
                  </View>
                  <View style={{ width: 1, height: 20, backgroundColor: '#E2E8F0' }} />
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#E11D48' }}>
                      &lt; 15 min
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1, fontWeight: '600' }}>
                      Avg Response
                    </Text>
                  </View>
                  <View style={{ width: 1, height: 20, backgroundColor: '#E2E8F0' }} />
                  <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#059669' }}>
                      100% Free
                    </Text>
                    <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1, fontWeight: '600' }}>
                      Humanitarian
                    </Text>
                  </View>
                </View>
              </View>

              {/* ─── Segmented Switcher (Sign In / Register) ─── */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#F1F5F9',
                  borderRadius: 12,
                  padding: 3,
                  marginBottom: 18,
                }}
              >
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    alignItems: 'center',
                    borderRadius: 9,
                    backgroundColor: isLogin ? '#FFFFFF' : 'transparent',
                    boxShadow: isLogin ? '0 2px 6px rgba(0, 0, 0, 0.06)' : 'none',
                  }}
                  onPress={() => setIsLogin(true)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: isLogin ? '800' : '600',
                      color: isLogin ? '#BE123C' : '#64748B',
                      letterSpacing: 0.2,
                    }}
                  >
                    Sign In
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 9,
                    alignItems: 'center',
                    borderRadius: 9,
                    backgroundColor: !isLogin ? '#FFFFFF' : 'transparent',
                    boxShadow: !isLogin ? '0 2px 6px rgba(0, 0, 0, 0.06)' : 'none',
                  }}
                  onPress={() => setIsLogin(false)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: !isLogin ? '800' : '600',
                      color: !isLogin ? '#BE123C' : '#64748B',
                      letterSpacing: 0.2,
                    }}
                  >
                    Join as Donor
                  </Text>
                </TouchableOpacity>
              </View>

              {/* ─── Form Fields ─── */}
              <View style={{ width: '100%' }}>
                {/* Registration Extra Fields */}
                {!isLogin && (
                  <>
                    <Text style={labelStyle}>Full Name</Text>
                    <TextInput
                      style={inputStyle}
                      placeholder="e.g. Dr. Ayesha Khan"
                      placeholderTextColor="#94A3B8"
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                    />

                    <Text style={labelStyle}>Emergency Phone Number</Text>
                    <TextInput
                      style={inputStyle}
                      placeholder="+92 300 1234567"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      value={phone}
                      onChangeText={setPhone}
                    />

                    {/* Role Selector Cards */}
                    <Text style={labelStyle}>I Want To</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: role === 'donor' ? '#FFF1F2' : '#FFFFFF',
                          borderWidth: 1.5,
                          borderColor: role === 'donor' ? '#E11D48' : '#E2E8F0',
                          borderRadius: 12,
                          paddingVertical: 10,
                          paddingHorizontal: 8,
                          alignItems: 'center',
                          boxShadow: role === 'donor' ? '0 4px 10px rgba(225, 29, 72, 0.12)' : 'none',
                        }}
                        onPress={() => setRole('donor')}
                        activeOpacity={0.85}
                      >
                        <Text style={{ fontSize: 18, marginBottom: 2 }}>❤️</Text>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '800',
                            color: role === 'donor' ? '#BE123C' : '#334155',
                            textAlign: 'center',
                          }}
                        >
                          Donate Blood
                        </Text>
                        <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>
                          Ready to save lives
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={{
                          flex: 1,
                          backgroundColor: role === 'requester' ? '#FFF1F2' : '#FFFFFF',
                          borderWidth: 1.5,
                          borderColor: role === 'requester' ? '#E11D48' : '#E2E8F0',
                          borderRadius: 12,
                          paddingVertical: 10,
                          paddingHorizontal: 8,
                          alignItems: 'center',
                          boxShadow: role === 'requester' ? '0 4px 10px rgba(225, 29, 72, 0.12)' : 'none',
                        }}
                        onPress={() => setRole('requester')}
                        activeOpacity={0.85}
                      >
                        <Text style={{ fontSize: 18, marginBottom: 2 }}>🏥</Text>
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '800',
                            color: role === 'requester' ? '#BE123C' : '#334155',
                            textAlign: 'center',
                          }}
                        >
                          Request Blood
                        </Text>
                        <Text style={{ fontSize: 10, color: '#64748B', marginTop: 1 }}>
                          Urgent patient care
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Blood Group Grid */}
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 12,
                        marginBottom: 6,
                      }}
                    >
                      <Text style={[labelStyle, { marginTop: 0, marginBottom: 0 }]}>
                        Blood Group
                      </Text>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '800',
                          color: '#BE123C',
                          backgroundColor: '#FFE4E6',
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 6,
                        }}
                      >
                        {BLOOD_INFO[bloodGroup]?.badge}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {BLOOD_GROUPS.map((bg) => {
                        const on = bloodGroup === bg;
                        return (
                          <TouchableOpacity
                            key={bg}
                            style={{
                              width: '23%',
                              height: 38,
                              borderRadius: 8,
                              borderWidth: 1.5,
                              borderColor: on ? '#E11D48' : '#E2E8F0',
                              backgroundColor: on ? '#E11D48' : '#FFFFFF',
                              justifyContent: 'center',
                              alignItems: 'center',
                              boxShadow: on
                                ? '0 3px 8px rgba(225, 29, 72, 0.25)'
                                : 'none',
                            }}
                            onPress={() => setBloodGroup(bg)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: '800',
                                color: on ? '#FFFFFF' : '#334155',
                              }}
                            >
                              {bg}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Medical Guidance Hint Box */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: '#FFF1F2',
                        borderRadius: 10,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        marginTop: 8,
                        borderWidth: 1,
                        borderColor: '#FECDD3',
                      }}
                    >
                      <Text style={{ fontSize: 12, marginRight: 5 }}>🩸</Text>
                      <Text style={{ fontSize: 11, color: '#4B5563', flex: 1, lineHeight: 15 }}>
                        <Text style={{ fontWeight: '800', color: '#991B1B' }}>
                          Type {bloodGroup}:{' '}
                        </Text>
                        {BLOOD_INFO[bloodGroup]?.desc}
                      </Text>
                    </View>
                  </>
                )}

                {/* ─── Email Field ─── */}
                <Text style={labelStyle}>Email Address</Text>
                <TextInput
                  style={inputStyle}
                  placeholder="donor@lifelink.org"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                />

                {/* ─── Password Field ─── */}
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 12,
                    marginBottom: 5,
                  }}
                >
                  <Text style={[labelStyle, { marginTop: 0, marginBottom: 0 }]}>
                    Password
                  </Text>
                  {isLogin && (
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Reset Password', 'A recovery link will be sent to your registered email.')
                      }
                    >
                      <Text style={{ fontSize: 11.5, color: '#E11D48', fontWeight: '700' }}>
                        Forgot password?
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={{ position: 'relative', justifyContent: 'center' }}>
                  <TextInput
                    style={[inputStyle, { paddingRight: 44 }]}
                    placeholder="••••••••••••"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    value={password}
                    onChangeText={setPassword}
                  />
                  <TouchableOpacity
                    style={{
                      position: 'absolute',
                      right: 4,
                      top: 0,
                      bottom: 0,
                      width: 40,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 15 }}>{showPassword ? '🙈' : '👁️'}</Text>
                  </TouchableOpacity>
                </View>

                {/* Remember Me Checkbox */}
                {isLogin && (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginTop: 10,
                      marginBottom: 6,
                    }}
                    onPress={() => setRememberMe(!rememberMe)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={{
                        width: 17,
                        height: 17,
                        borderRadius: 5,
                        borderWidth: 1.8,
                        borderColor: rememberMe ? '#E11D48' : '#CBD5E1',
                        backgroundColor: rememberMe ? '#E11D48' : '#FFFFFF',
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginRight: 8,
                      }}
                    >
                      {rememberMe && (
                        <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>✓</Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 12, color: '#475569', fontWeight: '500' }}>
                      Keep me signed in for emergency alerts
                    </Text>
                  </TouchableOpacity>
                )}

                {/* ─── High-Impact Primary CTA Button ─── */}
                <TouchableOpacity
                  style={{
                    backgroundColor: '#E11D48',
                    borderRadius: 13,
                    paddingVertical: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 14,
                    boxShadow: '0 8px 22px -3px rgba(225, 29, 72, 0.42)',
                    opacity: busy ? 0.75 : 1,
                  }}
                  onPress={submit}
                  disabled={busy}
                  activeOpacity={0.88}
                >
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 15,
                      fontWeight: '800',
                      letterSpacing: 0.3,
                    }}
                  >
                    {busy
                      ? 'Securing Connection...'
                      : isLogin
                      ? 'Sign In to LifeLink  ➔'
                      : 'Join Blood Donor Network  ➔'}
                  </Text>
                </TouchableOpacity>

                {/* Trust & Security Tagline */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 16,
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: '#F1F5F9',
                  }}
                >
                  <Text style={{ fontSize: 11, marginRight: 5 }}>🔒</Text>
                  <Text
                    style={{
                      fontSize: 10.5,
                      color: '#64748B',
                      fontWeight: '600',
                      textAlign: 'center',
                    }}
                  >
                    256-Bit Health Encryption • Verified Red Crescent Protocols
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const labelStyle = {
  fontSize: 10.5,
  fontWeight: '800' as const,
  color: '#475569',
  marginTop: 11,
  marginBottom: 5,
  letterSpacing: 0.6,
  textTransform: 'uppercase' as const,
};

const inputStyle = {
  height: 46,
  backgroundColor: '#F8FAFC',
  borderRadius: 11,
  borderWidth: 1.5,
  borderColor: '#E2E8F0',
  paddingHorizontal: 12,
  fontSize: 13.5,
  color: '#0F172A',
  fontWeight: '500' as const,
};
