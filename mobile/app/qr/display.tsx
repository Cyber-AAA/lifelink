import React from 'react';
import {
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';

function QrCodeIllustration({ code = 'LL-QR-8912-DONOR' }: { code?: string }) {
  // Ultra-clean high-contrast SVG QR Matrix pattern
  return (
    <Svg width={200} height={200} viewBox="0 0 100 100">
      {/* Background */}
      <Rect width="100" height="100" fill="#FFFFFF" />

      {/* Top-Left Corner Finder */}
      <Rect x="10" y="10" width="26" height="26" rx="4" fill="#B91C1C" />
      <Rect x="14" y="14" width="18" height="18" rx="2" fill="#FFFFFF" />
      <Rect x="18" y="18" width="10" height="10" rx="2" fill="#B91C1C" />

      {/* Top-Right Corner Finder */}
      <Rect x="64" y="10" width="26" height="26" rx="4" fill="#B91C1C" />
      <Rect x="68" y="14" width="18" height="18" rx="2" fill="#FFFFFF" />
      <Rect x="72" y="18" width="10" height="10" rx="2" fill="#B91C1C" />

      {/* Bottom-Left Corner Finder */}
      <Rect x="10" y="64" width="26" height="26" rx="4" fill="#B91C1C" />
      <Rect x="14" y="68" width="18" height="18" rx="2" fill="#FFFFFF" />
      <Rect x="18" y="72" width="10" height="10" rx="2" fill="#B91C1C" />

      {/* QR Data Matrix Mock Blocks */}
      <Rect x="42" y="12" width="6" height="6" fill="#111827" />
      <Rect x="52" y="18" width="6" height="6" fill="#111827" />
      <Rect x="42" y="28" width="6" height="6" fill="#111827" />
      <Rect x="12" y="44" width="6" height="6" fill="#111827" />
      <Rect x="22" y="52" width="6" height="6" fill="#111827" />
      <Rect x="42" y="42" width="16" height="16" rx="2" fill="#B91C1C" />
      <Rect x="66" y="44" width="6" height="6" fill="#111827" />
      <Rect x="78" y="52" width="6" height="6" fill="#111827" />
      <Rect x="42" y="66" width="6" height="6" fill="#111827" />
      <Rect x="54" y="74" width="6" height="6" fill="#111827" />
      <Rect x="72" y="72" width="14" height="6" fill="#111827" />
      <Rect x="80" y="82" width="6" height="6" fill="#111827" />
      <Rect x="64" y="82" width="8" height="6" fill="#111827" />
    </Svg>
  );
}

export default function QrDisplayScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const requestId = (params.requestId as string) || 'REQ-101';
  const patient = (params.patient as string) || 'Emergency Blood Dispatch';
  const blood = (params.blood as string) || 'O-';
  const qrString = `LL-QR-${requestId}-DONOR-VERIFIED`;

  return (
    <SafeAreaView style={s.safe}>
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
          <Text style={s.topBarTitle}>Donation QR Pass</Text>
          <View style={{ width: 38 }} />
        </View>

        {/* Pass Card */}
        <View style={s.passCard}>
          {/* Badge */}
          <View style={s.hospitalBadgePill}>
            <Text style={s.hospitalBadgeText}>VERIFIED DONOR DISPATCH PASS</Text>
          </View>

          {/* QR Code Container */}
          <View style={s.qrWrapper}>
            <QrCodeIllustration code={qrString} />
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
    fontWeight: '900',
    color: '#111827',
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
    fontWeight: '900',
    color: '#B91C1C',
    letterSpacing: 0.5,
  },
  qrWrapper: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(0, 0, 0, 0.05)',
      },
    }),
  },
  qrCodeString: {
    fontSize: 12,
    fontWeight: '800',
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
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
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
    fontWeight: '900',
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
    backgroundColor: '#111827',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(0, 0, 0, 0.15)',
      },
    }),
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
