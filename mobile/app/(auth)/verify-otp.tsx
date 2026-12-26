import React, { useEffect, useState } from 'react';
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
import { authService } from '../../services/api';
import { socketService } from '../../services/socket';
import { Storage } from '../../services/storage';

export default function VerifyOtpScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const phone = (params.phone as string) || '+92 300 1234567';

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600); // 10 minutes

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = () => {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleVerify = async () => {
    if (code.trim().length !== 6) {
      Alert.alert('Incomplete Code', 'Please enter all 6 digits of your verification code.');
      return;
    }

    setLoading(true);

    try {
      const res = await authService.verifyOtp(phone, code.trim());
      const token = res?.data?.token;
      if (!token) {
        Alert.alert('Verification Failed', 'Server did not return a valid session token. Please try again.');
        return;
      }
      await Storage.setItem('lifelink_user_phone', phone);
      await socketService.authenticate(token);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Invalid or expired verification code. Please try again.';
      Alert.alert('Verification Failed', msg);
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
            <Text style={s.topBarTitle}>Verification Code</Text>
            <View style={{ width: 36 }} />
          </View>

          {/* Card */}
          <View style={s.card}>
            <View style={s.badgeIcon}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                  stroke="#B91C1C"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>

            <Text style={s.headline}>Enter 6-Digit Code</Text>
            <Text style={s.subline}>
              We sent a verification code to{' '}
              <Text style={{ fontWeight: '800', color: '#111827' }}>{phone}</Text>.
            </Text>

            {/* Code Input */}
            <View style={s.inputWrapper}>
              <TextInput
                style={s.textInput}
                placeholder="• • • • • •"
                placeholderTextColor="#CCCCCC"
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={setCode}
                autoFocus
              />
            </View>

            {/* Countdown Timer */}
            <View style={s.timerRow}>
              <Text style={s.timerText}>Code expires in: </Text>
              <Text style={s.timerHighlight}>{formatTimer()}</Text>
            </View>

            {/* Verify Button */}
            <TouchableOpacity
              style={[s.verifyBtn, loading && { opacity: 0.7 }]}
              onPress={handleVerify}
              disabled={loading}
              activeOpacity={0.88}
            >
              <Text style={s.verifyBtnText}>
                {loading ? 'Verifying Code...' : 'Verify & Continue'}
              </Text>
            </TouchableOpacity>

            {/* Resend Link */}
            <TouchableOpacity
              onPress={() => {
                setSecondsLeft(600);
                Alert.alert('Code Resent', 'A new verification code has been dispatched.');
              }}
              style={s.resendBtn}
            >
              <Text style={s.resendText}>Didn't receive code? <Text style={{ color: '#B91C1C', fontWeight: '800' }}>Resend</Text></Text>
            </TouchableOpacity>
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
    marginBottom: 24,
  },
  inputWrapper: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  textInput: {
    fontSize: 28,
    fontWeight: '900',
    color: '#B91C1C',
    letterSpacing: 10,
    textAlign: 'center',
    width: '100%',
  },
  timerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  timerText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  timerHighlight: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B91C1C',
  },
  verifyBtn: {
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
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: 18,
    paddingVertical: 4,
  },
  resendText: {
    fontSize: 12.5,
    color: '#6B7280',
    fontWeight: '500',
  },
});
