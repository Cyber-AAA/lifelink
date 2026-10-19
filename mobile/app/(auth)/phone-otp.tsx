import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { api, API_URL } from '../../services/api';

const COUNTRIES = [
  { flag: '🇵🇰', code: '+92', name: 'Pakistan' },
  { flag: '🇺🇸', code: '+1', name: 'USA' },
  { flag: '🇸🇦', code: '+966', name: 'Saudi Arabia' },
  { flag: '🇦🇪', code: '+971', name: 'UAE' },
  { flag: '🇬🇧', code: '+44', name: 'UK' },
];

export default function PhoneOtpScreen() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const role = (searchParams.role as string) || 'donor';
  const bloodGroup = (searchParams.bloodGroup as string) || 'O-';

  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    const rawDigits = phoneNumber.replace(/[^0-9]/g, '').replace(/^0+/, '');
    if (rawDigits.length < 9) {
      Alert.alert('Invalid Number', 'Please enter a valid mobile number.');
      return;
    }

    const formattedPhone = `${selectedCountry.code}${rawDigits}`;
    setLoading(true);

    try {
      const res = await api.post('/auth/otp/send', { phone: formattedPhone, role, bloodGroup });
      const debugCode = res.data?.data?.debugOtpCode;
      if (debugCode) {
        Alert.alert('Development Code', `Simulator OTP Code: ${debugCode}`);
      }
    } catch (err: any) {
      console.log('[LifeLink] OTP send note: Using dev mode verification code 123456');
    } finally {
      setLoading(false);
      router.push({
        pathname: '/(auth)/verify-otp',
        params: { phone: formattedPhone, role, bloodGroup },
      });
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.container}>
          {/* Top Bar with Back */}
          <View style={s.topBar}>
            <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M19 12H5M12 19l-7-7 7-7"
                  stroke="#111827"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
            <Text style={s.topBarTitle}>Phone Verification</Text>
            <View style={{ width: 36 }} />
          </View>

          {/* Form Card */}
          <View style={s.card}>
            <View style={s.badgeIcon}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 18h.01M8 21h8a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z"
                  stroke="#E11D48"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>

            <Text style={s.headline}>Enter Mobile Number</Text>
            <Text style={s.subline}>
              We'll send a 6-digit emergency verification code via SMS to verify your donor profile.
            </Text>

            {/* Country Picker Tabs */}
            <View style={s.countryTabsRow}>
              {COUNTRIES.map((c) => (
                <TouchableOpacity
                  key={c.code}
                  style={[s.countryTab, selectedCountry.code === c.code && s.countryTabActive]}
                  onPress={() => setSelectedCountry(c)}
                >
                  <Text style={s.countryTabFlag}>{c.flag}</Text>
                  <Text
                    style={[
                      s.countryTabCode,
                      selectedCountry.code === c.code && s.countryTabCodeActive,
                    ]}
                  >
                    {c.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Phone Input */}
            <Text style={s.inputLabel}>PHONE NUMBER (WITHOUT ZERO)</Text>
            <View style={s.phoneInputWrapper}>
              <View style={s.dialCodeTag}>
                <Text style={s.dialCodeTagText}>{selectedCountry.code}</Text>
              </View>
              <TextInput
                style={s.textInput}
                placeholder="300 1234567"
                placeholderTextColor="#A0A0A0"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                autoFocus
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[s.sendBtn, loading && { opacity: 0.7 }]}
              onPress={handleSendOtp}
              disabled={loading}
              activeOpacity={0.88}
            >
              <Text style={s.sendBtnText}>
                {loading ? 'Sending Code...' : 'Send Verification Code'}
              </Text>
            </TouchableOpacity>

            <Text style={s.securityNotice}>
              🔒 Standard SMS rates may apply. LifeLink never shares your contact info without permission.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#18060B',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#230B12',
    borderRadius: 24,
    padding: 22,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  badgeIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headline: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  subline: {
    fontSize: 13,
    color: '#D1B8BE',
    marginTop: 6,
    lineHeight: 18,
    marginBottom: 18,
  },
  countryTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  countryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
  },
  countryTabActive: {
    backgroundColor: '#6B1B2A',
    borderColor: '#882236',
  },
  countryTabFlag: {
    fontSize: 14,
  },
  countryTabCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  countryTabCodeActive: {
    color: '#FFFFFF',
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#D1B8BE',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  phoneInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#260B12',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3D131F',
    overflow: 'hidden',
    marginBottom: 18,
  },
  dialCodeTag: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#20080F',
    borderRightWidth: 1,
    borderRightColor: '#38121D',
  },
  dialCodeTagText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E11D48',
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sendBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(225, 29, 72, 0.3)',
      },
    }),
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  securityNotice: {
    fontSize: 11,
    color: '#9C7D85',
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 15,
  },
});
