import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Circle, Path } from 'react-native-svg';
import { MOCK_REQUESTS, requestService } from '../../services/api';
import { socketService } from '../../services/socket';

function ChatBubbleIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function LocationPinIcon({ size = 13, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
        fill={color}
        fillOpacity={0.16}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="9" r="2.5" fill={color} />
    </Svg>
  );
}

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

function HeartHandIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
        fill={color}
      />
    </Svg>
  );
}

export default function RequestTrackerScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const requestId = (id as string) || 'REQ-101';

  const [reqData, setReqData] = useState<any>(
    MOCK_REQUESTS.find((r) => r.id === requestId) || MOCK_REQUESTS[0]
  );
  const [responders, setResponders] = useState<any[]>([
    { id: '1', name: 'Zainab K.', blood: 'O-', status: 'accepted', time: '5m ago' },
    { id: '2', name: 'Hamza T.', blood: 'O-', status: 'notified', time: '12m ago' },
  ]);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [qrCodeGenerated, setQrCodeGenerated] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch request details via live API
    requestService
      .getRequestById(requestId)
      .then((res) => {
        if (res?.data) {
          const d = res.data;
          setReqData((prev: any) => ({
            ...prev,
            ...d,
            unitsCollected:
              typeof d.unitsCollected === 'number'
                ? d.unitsCollected
                : typeof d.unitsFulfilled === 'number'
                ? d.unitsFulfilled
                : d.status === 'fulfilled'
                ? d.unitsNeeded || 1
                : d.status === 'partially_fulfilled'
                ? Math.min(1, d.unitsNeeded || 1)
                : prev.unitsCollected || 0,
          }));
        }
      })
      .catch(() => {});

    // Real-time socket room
    const socket = socketService.getSocket();
    if (socket) {
      socketService.joinRoom(requestId);

      socket.on('donor:accepted', (data: any) => {
        setResponders((prev) => [
          {
            id: Date.now().toString(),
            name: data.donorName || 'Verified Donor',
            blood: data.bloodGroup || reqData.bloodGroup,
            status: 'accepted',
            time: 'Just now',
          },
          ...prev,
        ]);
        setReqData((prev: any) => ({
          ...prev,
          unitsCollected: (prev.unitsCollected || 0) + 1,
        }));
      });

      socket.on('donation:confirmed', () => {
        Alert.alert('🎉 Donation Fulfilled!', 'Blood unit safely received and verified by hospital staff.');
        setReqData((prev: any) => ({ ...prev, status: 'Fulfilled' }));
      });
    }

    return () => {
      socket?.off('donor:accepted');
      socket?.off('donation:confirmed');
    };
  }, [requestId]);

  const handleAcceptToDonate = async () => {
    setLoading(true);
    try {
      const res = await requestService.respondToRequest(requestId, 'accepted');
      const code = res?.data?.qrConfirmationCode || null;
      setQrCodeGenerated(code);
      setHasAccepted(true);
      Alert.alert(
        'Life Commitment Confirmed!',
        code
          ? `Your verification QR code is ready (${code}). Present it at the hospital desk.`
          : 'Thank you! The medical dispatch team has been notified. Please show your QR confirmation upon arrival at the hospital.',
        [
          {
            text: 'View My Donor QR',
            onPress: () =>
              router.push({
                pathname: '/qr/display',
                params: {
                  requestId,
                  patient: reqData.patientName,
                  blood: reqData.bloodGroup,
                  ...(code ? { code } : {}),
                },
              }),
          },
        ]
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Please sign in to accept this blood request and generate your verification QR.';
      Alert.alert('Unable to Respond', msg);
    } finally {
      setLoading(false);
    }
  };

  const currentStep =
    reqData.status === 'Fulfilled'
      ? 4
      : (reqData.unitsCollected || 0) > 0
      ? 3
      : 2;

  // Stepper bead animation - glowing pulse traveling through the steps
  const beadAnim = useRef(new Animated.Value(0)).current;
  // Liquid meter fill animation
  const meterFillAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(beadAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.delay(600),
        Animated.timing(beadAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    const pct = Math.min(100, ((reqData.unitsCollected || 0) / (reqData.unitsNeeded || 2)) * 100);
    Animated.timing(meterFillAnim, {
      toValue: pct,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [reqData.unitsCollected]);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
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
            Life<Text style={{ color: '#B91C1C' }}>Link</Text> • #{requestId}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push(`/chat/${requestId}`)}
          style={s.chatHeaderBtn}
        >
          <ChatBubbleIcon size={16} color="#B91C1C" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Card */}
        <View style={s.headerCard}>
          <View style={s.cardTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.patientName}>{reqData.patientName}</Text>
              <Text style={s.hospitalName}>🏥 {reqData.hospitalName || reqData.hospital}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <LocationPinIcon size={12} color="#B91C1C" />
                <Text style={s.locationDetail}>
                  {reqData.locationName || 'Emergency Ward'}
                  {typeof reqData.distanceKm === 'number'
                    ? ` (${reqData.distanceKm.toFixed(1)} km away)`
                    : reqData.distanceKm
                    ? ` (${reqData.distanceKm})`
                    : ''}
                </Text>
              </View>
            </View>
            <View style={s.bloodBadge}>
              <Text style={s.bloodBadgeText}>{reqData.bloodGroup}</Text>
            </View>
          </View>

          {/* Stepper Status Bar with animated lifeline bead */}
          <Text style={s.progressLabel}>DISPATCH STATUS LIFELINE</Text>
          <View style={s.stepperRow}>
            {['Broadcast', 'Matching', 'Pledged', 'Fulfilled'].map((step, idx) => {
              const stepNum = idx + 1;
              const isActive = stepNum <= currentStep;
              const isCurrentStep = stepNum === currentStep;
              return (
                <View key={step} style={s.stepCol}>
                  <View style={[s.stepCircle, isActive && s.stepCircleActive]}>
                    {isCurrentStep ? (
                      <Animated.View
                        style={{
                          position: 'absolute',
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: 'rgba(185, 28, 28, 0.25)',
                          transform: [
                            {
                              scale: beadAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [1, 1.8],
                              }),
                            },
                          ],
                          opacity: beadAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.8, 0],
                          }),
                        }}
                      />
                    ) : null}
                    <Text style={[s.stepNum, isActive && s.stepNumActive]}>{stepNum}</Text>
                  </View>
                  <Text style={[s.stepText, isActive && s.stepTextActive]}>{step}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Units Needed Meter */}
        <View style={s.meterCard}>
          <View style={s.meterTextRow}>
            <Text style={s.meterTitle}>Units Collected</Text>
            <Text style={s.meterCount}>
              <Text style={{ fontWeight: '700', color: '#B91C1C' }}>
                {reqData.unitsCollected || 0}
              </Text>{' '}
              / {reqData.unitsNeeded || 2} Bags
            </Text>
          </View>
          <View style={s.meterTrack}>
            <Animated.View
              style={[
                s.meterFill,
                {
                  width: meterFillAnim.interpolate({
                    inputRange: [0, 100],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </View>

        {/* Responding Donors Stream */}
        <Text style={s.sectionHeader}>RESPONDING DONORS & ACTIVITY</Text>
        <View style={s.respondersList}>
          {responders.map((r) => (
            <View key={r.id} style={s.responderRow}>
              <View style={s.donorAvatar}>
                <Text style={s.donorAvatarText}>{r.name.slice(0, 1)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.responderName}>{r.name}</Text>
                <Text style={s.responderSub}>Blood Type: {r.blood} • {r.time}</Text>
              </View>
              <View
                style={[
                  s.statusPill,
                  r.status === 'accepted' ? s.statusAccepted : s.statusNotified,
                ]}
              >
                <Text
                  style={[
                    s.statusPillText,
                    r.status === 'accepted' ? { color: '#047857' } : { color: '#B45309' },
                  ]}
                >
                  {r.status === 'accepted' ? '✓ Accepted' : 'Notified'}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={s.actionsCol}>
          {hasAccepted && qrCodeGenerated && (
            <View
              style={{
                alignItems: 'center',
                backgroundColor: '#ECFDF5',
                borderColor: '#A7F3D0',
                borderWidth: 1,
                borderRadius: 16,
                padding: 16,
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#065F46' }}>
                Verified Donation QR Ready
              </Text>
              <View
                style={{
                  backgroundColor: '#FFFFFF',
                  padding: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#A7F3D0',
                }}
              >
                <QRCode value={qrCodeGenerated} size={120} color="#0F172A" backgroundColor="#FFFFFF" />
              </View>
              <Text selectable style={{ fontSize: 11, fontWeight: '700', color: '#065F46' }}>
                {qrCodeGenerated}
              </Text>
            </View>
          )}
          {hasAccepted && (
            <TouchableOpacity
              style={s.chatBtn}
              onPress={() =>
                router.push({
                  pathname: '/qr/display',
                  params: {
                    requestId,
                    patient: reqData.patientName,
                    blood: reqData.bloodGroup,
                    ...(qrCodeGenerated ? { code: qrCodeGenerated } : {}),
                  },
                })
              }
              activeOpacity={0.85}
            >
              <Text style={s.chatBtnText}>Open Full Donor QR Pass</Text>
            </TouchableOpacity>
          )}
          {!hasAccepted && (
            <TouchableOpacity
              style={[s.acceptBtn, loading && { opacity: 0.7 }]}
              onPress={handleAcceptToDonate}
              disabled={loading}
              activeOpacity={0.88}
            >
              <HeartHandIcon size={18} color="#FFFFFF" />
              <Text style={s.acceptBtnText}>
                {loading ? 'Confirming...' : 'I Can Donate & Save Life'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={s.chatBtn}
            onPress={() => router.push(`/chat/${requestId}`)}
            activeOpacity={0.85}
          >
            <ChatBubbleIcon size={18} color="#111827" />
            <Text style={s.chatBtnText}>Open Live Direct Chat</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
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
    fontWeight: '700',
    color: '#1F2937',
  },
  chatHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 30,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  patientName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  hospitalName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#B91C1C',
    marginTop: 3,
  },
  locationDetail: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 2,
  },
  bloodBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodBadgeText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#888888',
    letterSpacing: 0.6,
    marginTop: 20,
    marginBottom: 10,
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  stepCol: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: '#B91C1C',
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '700',
    color: '#888888',
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#888888',
  },
  stepTextActive: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  meterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  meterTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  meterTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  meterCount: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  meterTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    backgroundColor: '#B91C1C',
    borderRadius: 4,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#888888',
    letterSpacing: 0.6,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 4,
  },
  respondersList: {
    gap: 8,
  },
  responderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 10,
  },
  donorAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donorAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B91C1C',
  },
  responderName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#111827',
  },
  responderSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 1,
  },
  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusAccepted: {
    backgroundColor: '#ECFDF5',
  },
  statusNotified: {
    backgroundColor: '#FEF3C7',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  actionsCol: {
    marginTop: 22,
    gap: 10,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 14,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(185, 28, 28, 0.35)',
      },
    }),
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    paddingVertical: 13,
  },
  chatBtnText: {
    color: '#111827',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
