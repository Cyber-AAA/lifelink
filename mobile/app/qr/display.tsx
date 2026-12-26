import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Path } from 'react-native-svg';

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

function QrCodeIllustration({ code = 'LL-QR-8912-DONOR' }: { code?: string }) {
  return (
    <View style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 12 }}>
      <QRCode value={code} size={184} color="#111827" backgroundColor="#FFFFFF" />
    </View>
  );
}

export default function QrDisplayScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const requestId = (params.requestId as string) || 'REQ-101';
  const patient = (params.patient as string) || 'Emergency Blood Dispatch';
  const blood = (params.blood as string) || 'O-';
  const qrString = (params.code as string) || `LL-QR-${requestId}-DONOR-VERIFIED`;

  // ─── Looping Laser Scan Beam Animation ───
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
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
              Life<Text style={{ color: '#B91C1C' }}>Link</Text> • QR Pass
            </Text>
          </View>
          <View style={{ width: 38 }} />
        </View>

        {/* Pass Card */}
        <View style={s.passCard}>
          {/* Badge */}
          <View style={s.hospitalBadgePill}>
            <Text style={s.hospitalBadgeText}>VERIFIED DONOR DISPATCH PASS</Text>
          </View>

          {/* QR Code Container with Animated Scan Beam */}
          <View style={s.qrWrapper}>
            <QrCodeIllustration code={qrString} />
            <Animated.View
              style={[
                s.scanBeam,
                {
                  transform: [
                    {
                      translateY: scanLineAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 200],
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>

          <Text style={s.qrCodeString}>{qrString}</Text>

          {/* Meta Details */}
          <View style={s.metaBox}>
            <View style={s.metaCol}>
              <Text style={s.metaLabel}>PATIENT APPEAL</Text>
              <Text style={s.metaValue}>{patient}</Text>
            </View>
            <View style={s.bloodPill}>
              <Text style={s.bloodPillText}>{blood}</Text>
            </View>
          </View>

          <Text style={s.instructionText}>
            Show this digital token to hospital staff at the blood bank reception to record and verify your life-saving unit.
          </Text>
        </View>

        {/* Done Button */}
        <TouchableOpacity
          style={s.doneBtn}
          onPress={() => router.push('/(tabs)')}
          activeOpacity={0.88}
        >
          <Text style={s.doneBtnText}>Return to Emergency Feed</Text>
        </TouchableOpacity>
      </View>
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  passCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 12px 36px rgba(185, 28, 28, 0.1)',
      },
    }),
  },
  hospitalBadgePill: {
    backgroundColor: '#FEF2F2',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginBottom: 20,
  },
  hospitalBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B91C1C',
    letterSpacing: 0.5,
  },
  qrWrapper: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(0, 0, 0, 0.05)',
      },
    }),
  },
  scanBeam: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 16,
    height: 2.5,
    backgroundColor: '#B91C1C',
    borderRadius: 2,
    ...Platform.select({
      web: {
        boxShadow: '0 0 10px rgba(185, 28, 28, 0.9)',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 6,
        elevation: 4,
      },
    }),
  },
  qrCodeString: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 1.5,
    marginTop: 14,
  },
  metaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 14,
    width: '100%',
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  metaCol: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 2,
  },
  bloodPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  instructionText: {
    fontSize: 11.5,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 16,
    paddingHorizontal: 8,
  },
  doneBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(185, 28, 28, 0.25)',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 3,
      },
    }),
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
