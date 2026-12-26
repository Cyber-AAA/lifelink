import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
      router.push({
        pathname: '/(auth)/verify-otp',
        params: { phone: formattedPhone, role, bloodGroup },
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Could not reach server to send OTP. Please check your connection and try again.';
      Alert.alert('OTP Send Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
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
                  stroke="#B91C1C"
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
    backgroundColor: '#F9FAFB',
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
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  badgeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headline: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
  },
  subline: {
    fontSize: 13,
    color: '#6B7280',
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
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  countryTabActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  countryTabFlag: {
    fontSize: 14,
  },
  countryTabCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  countryTabCodeActive: {
    color: '#FFFFFF',
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#888888',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  phoneInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    marginBottom: 18,
  },
  dialCodeTag: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#FEF2F2',
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
  },
  dialCodeTagText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#B91C1C',
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  sendBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(185, 28, 28, 0.3)',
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
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 15,
  },
});
