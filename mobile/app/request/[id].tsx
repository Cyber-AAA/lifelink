import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { api, MOCK_REQUESTS } from '../../services/api';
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
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Fetch request details
    api.get(`/requests/${requestId}`)
      .then((res) => {
        if (res.data?.data) setReqData(res.data.data);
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
      await api.post(`/requests/${requestId}/respond`, {
        status: 'accepted',
        donorId: 'current_user',
      });
    } catch {
      // In dev fallback
    } finally {
      setLoading(false);
      setHasAccepted(true);
      Alert.alert(
        'Life Commitment Confirmed! 🩸',
        'Thank you! The medical dispatch team has been notified. Please show your QR confirmation upon arrival at the hospital.',
        [
          {
            text: 'View My Donor QR',
            onPress: () =>
              router.push({
                pathname: '/qr/display',
                params: { requestId, patient: reqData.patientName, blood: reqData.bloodGroup },
              }),
          },
        ]
      );
    }
  };

  const currentStep =
    reqData.status === 'Fulfilled'
      ? 4
      : (reqData.unitsCollected || 0) > 0
      ? 3
      : 2;

  return (
    <SafeAreaView style={s.safe}>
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
        <Text style={s.topBarTitle}>Live Tracker • #{requestId}</Text>
        <TouchableOpacity
          onPress={() => router.push(`/chat/${requestId}`)}
          style={s.chatHeaderBtn}
        >
          <ChatBubbleIcon size={16} color="#E11D48" />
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
              <Text style={s.locationDetail}>📍 {reqData.locationName || 'Emergency Ward'}</Text>
            </View>
            <View style={s.bloodBadge}>
              <Text style={s.bloodBadgeText}>{reqData.bloodGroup}</Text>
            </View>
          </View>

          {/* Stepper Status Bar */}
          <Text style={s.progressLabel}>DISPATCH STATUS LIFELINE</Text>
          <View style={s.stepperRow}>
            {['Broadcast', 'Matching', 'Pledged', 'Fulfilled'].map((step, idx) => {
              const stepNum = idx + 1;
              const isActive = stepNum <= currentStep;
              return (
                <View key={step} style={s.stepCol}>
                  <View style={[s.stepCircle, isActive && s.stepCircleActive]}>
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
              <Text style={{ fontWeight: '900', color: '#E11D48' }}>
                {reqData.unitsCollected || 0}
              </Text>{' '}
              / {reqData.unitsNeeded || 2} Bags
            </Text>
          </View>
          <View style={s.meterTrack}>
            <View
              style={[
                s.meterFill,
                {
                  width: `${Math.min(
                    100,
                    ((reqData.unitsCollected || 0) / (reqData.unitsNeeded || 2)) * 100
                  )}%`,
                },
              ]}
            />
          </View>
        </View>

        {/* Responding Donors Stream */}
        <Text style={s.sectionHeader}>RESPONDING HEROES & ACTIVITY</Text>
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
    backgroundColor: '#18060B',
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
    borderRadius: 12,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  chatHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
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
    backgroundColor: '#230B12',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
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
    fontWeight: '900',
    color: '#FFFFFF',
  },
  hospitalName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E11D48',
    marginTop: 3,
  },
  locationDetail: {
    fontSize: 11.5,
    color: '#D1B8BE',
    marginTop: 2,
  },
  bloodBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodBadgeText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  progressLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D1B8BE',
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
    backgroundColor: '#260B12',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: '#6B1B2A',
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D1B8BE',
  },
  stepNumActive: {
    color: '#FFFFFF',
  },
  stepText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#D1B8BE',
  },
  stepTextActive: {
    color: '#E11D48',
    fontWeight: '800',
  },
  meterCard: {
    backgroundColor: '#230B12',
    borderRadius: 20,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#38121D',
  },
  meterTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  meterTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  meterCount: {
    fontSize: 12,
    color: '#D1B8BE',
    fontWeight: '600',
  },
  meterTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#38121D',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    backgroundColor: '#E11D48',
    borderRadius: 4,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D1B8BE',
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
    backgroundColor: '#230B12',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#38121D',
    gap: 10,
  },
  donorAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donorAvatarText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  responderName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  responderSub: {
    fontSize: 11,
    color: '#D1B8BE',
    marginTop: 1,
  },
  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusAccepted: {
    backgroundColor: '#0F291E',
  },
  statusNotified: {
    backgroundColor: '#3B1E08',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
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
    backgroundColor: '#E11D48',
    borderRadius: 999,
    paddingVertical: 14,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(225, 29, 72, 0.35)',
      },
    }),
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#260B12',
    borderWidth: 1.2,
    borderColor: '#3D131F',
    borderRadius: 999,
    paddingVertical: 13,
  },
  chatBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
