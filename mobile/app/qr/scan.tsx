import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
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
import Svg, { Path, Rect } from 'react-native-svg';
import { requestService } from '../../services/api';

function LifeLinkLogoMark({ size = 20 }: { size?: number }) {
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

export default function QrScanScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const requestId = (params.requestId as string) || 'REQ-101';
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);

  // ─── Looping Scanner Beam ───
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleConfirmVerification = async (scannedCode: string) => {
    const trimmed = scannedCode.trim();
    if (!trimmed) {
      Alert.alert('Code Required', 'Please enter or scan the donor LL-QR verification token.');
      return;
    }
    setScanning(true);
    try {
      await requestService.confirmDonation(requestId, trimmed);
      Alert.alert(
        'Donation Verified!',
        'Blood unit has been received and verified by hospital laboratory. Request marked as fulfilled.',
        [{ text: 'Great', onPress: () => router.replace('/(tabs)') }]
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Invalid or expired QR verification code. Please check and try again.';
      Alert.alert('Verification Failed', msg);
    } finally {
      setScanning(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.container}>
          {/* Top Bar */}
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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <LifeLinkLogoMark size={20} />
              <Text style={s.topBarTitle}>
                Life<Text style={{ color: '#B91C1C' }}>Link</Text> • Scanner
              </Text>
            </View>
            <View style={{ width: 38 }} />
          </View>

          {/* Viewfinder Camera Simulation / HUD */}
          <View style={s.viewfinderBox}>
            {/* Viewfinder Corners */}
            <View style={[s.corner, s.cornerTL]} />
            <View style={[s.corner, s.cornerTR]} />
            <View style={[s.corner, s.cornerBL]} />
            <View style={[s.corner, s.cornerBR]} />

            {/* Dynamic Animated Scan Laser Beam */}
            <Animated.View
              style={[
                s.scanLine,
                {
                  transform: [
                    {
                      translateY: scanAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-110, 110],
                      }),
                    },
                  ],
                },
              ]}
            />

            <View style={s.cameraIconBadge}>
              <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </Svg>
            </View>

            <Text style={s.viewfinderText}>Align Donor QR Code in Frame</Text>
            <Text style={s.viewfinderSub}>Auto-detects LifeLink verified token</Text>
          </View>

          {/* Quick Simulation / Manual Code Input */}
          <View style={s.manualBox}>
            <Text style={s.manualLabel}>SIMULATE SCAN OR ENTER CODE MANUALLY</Text>
            <TextInput
              style={s.manualInput}
              placeholder="e.g. LL-QR-..."
              placeholderTextColor="#9CA3AF"
              value={manualCode}
              onChangeText={setManualCode}
              autoCapitalize="none"
            />

            <TouchableOpacity
              style={[s.verifyBtn, scanning && { opacity: 0.7 }]}
              onPress={() => handleConfirmVerification(manualCode)}
              disabled={scanning}
              activeOpacity={0.88}
            >
              <Text style={s.verifyBtnText}>
                {scanning ? 'Verifying Unit...' : 'Verify Blood Donation'}
              </Text>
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
    backgroundColor: '#0F172A', // Dark medical scanner mode
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
    justifyContent: 'space-between',
    paddingBottom: 24,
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
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  viewfinderBox: {
    flex: 1,
    marginVertical: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#B91C1C',
  },
  cornerTL: {
    top: 24,
    left: 24,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  cornerTR: {
    top: 24,
    right: 24,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },
  cornerBL: {
    bottom: 24,
    left: 24,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },
  cornerBR: {
    bottom: 24,
    right: 24,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },
  scanLine: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 2,
    backgroundColor: '#B91C1C',
    top: '50%',
    ...Platform.select({
      web: {
        boxShadow: '0 0 12px #B91C1C',
      },
    }),
  },
  cameraIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(185, 28, 28, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  viewfinderText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  viewfinderSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
  },
  manualBox: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 20,
  },
  manualLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  manualInput: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 14,
  },
  verifyBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 20px rgba(185, 28, 28, 0.4)',
      },
    }),
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
