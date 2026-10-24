import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { api, MOCK_REQUESTS } from '../../services/api';
import { socketService } from '../../services/socket';

function SearchIcon({ size = 18, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M21 21l-4.35-4.35" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function TuneFilterIcon({ size = 18, color = '#374151' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function BloodDonationSceneVector() {
  return (
    <Svg width={180} height={110} viewBox="0 0 180 110" fill="none">
      {/* Donor arm sleeve (maroon / dark red cloth) */}
      <Path
        d="M130 0C135 15 140 32 145 50L180 35V0H130Z"
        fill="#7F1D1D"
      />
      <Path
        d="M142 45C140 28 135 10 130 0H112C116 15 122 34 128 52L142 45Z"
        fill="#991B1B"
      />
      {/* Donor Arm (Smooth natural skin tone) */}
      <Path
        d="M20 85C45 74 80 58 135 48C148 45 160 48 175 54L180 70C160 65 145 67 130 71C75 83 40 102 15 110L20 85Z"
        fill="#FED7AA"
      />
      <Path
        d="M30 80C60 68 95 54 140 44C152 41 165 44 180 50L180 38C160 34 145 36 130 41C75 52 45 70 25 80L30 80Z"
        fill="#FFEDD5"
      />
      {/* Soft skin shadow */}
      <Path
        d="M30 88C60 76 95 62 135 56L140 68C95 76 60 92 30 102L30 88Z"
        fill="#FDBA74"
        fillOpacity="0.4"
      />
      {/* Vein highlight */}
      <Path
        d="M60 76C80 68 105 60 130 54"
        stroke="#93C5FD"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.5"
      />
      {/* Sterile White Cotton Ball / Swab with subtle shadow */}
      <Circle cx="88" cy="58" r="14" fill="#000000" fillOpacity="0.06" />
      <Circle cx="88" cy="57" r="13" fill="#FFFFFF" />
      <Circle cx="88" cy="57" r="13" stroke="#E2E8F0" strokeWidth="1" />
      <Circle cx="86" cy="55" r="10" fill="#F8FAFC" />

      {/* Red Blood Infusion / Cannula Tube with flowing blood */}
      <Path
        d="M45 68L78 59"
        stroke="#DC2626"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Steel needle tip */}
      <Path
        d="M74 60L85 57"
        stroke="#94A3B8"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Cannula connector port */}
      <Rect
        x="48"
        y="62"
        width="14"
        height="7"
        rx="2"
        transform="rotate(-15 48 62)"
        fill="#E2E8F0"
        stroke="#CBD5E1"
        strokeWidth="1"
      />

      {/* Nurse / Doctor Left Hand with Cyan/Blue Surgical Glove */}
      <Path
        d="M0 60C10 55 25 57 38 63C48 67 52 73 50 80C48 87 40 91 28 89C18 87 5 83 0 80V60Z"
        fill="#38BDF8"
      />
      <Path
        d="M20 67C28 63 40 65 48 71C44 77 36 79 25 77L20 67Z"
        fill="#0284C7"
      />
      {/* Glove fingers supporting donor arm */}
      <Path
        d="M38 63C44 59 56 60 65 65C70 68 70 73 66 77C60 81 50 81 42 77L38 63Z"
        fill="#38BDF8"
      />
      <Path
        d="M60 67C68 71 72 77 70 81C66 85 58 85 52 81L60 67Z"
        fill="#0284C7"
      />
      <Path
        d="M75 73C82 77 86 83 83 88C80 92 72 92 66 87L75 73Z"
        fill="#38BDF8"
      />
      <Path
        d="M86 78C93 82 96 88 93 93C89 97 81 97 76 92L86 78Z"
        fill="#0284C7"
      />
      {/* Surgical cuff */}
      <Path
        d="M0 50C8 53 12 65 12 80L0 90V50Z"
        fill="#0369A1"
      />
    </Svg>
  );
}

function FindDonorsBadgeIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Donor profile with ruby blood drop badge */}
      <Circle cx="9" cy="8" r="3.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Path
        d="M2.5 19c0-3.3 2.7-6 6.5-6s6.5 2.7 6.5 6"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Glowing Blood Drop Badge */}
      <Path
        d="M17.5 7.5c0 0 3.5 3.8 3.5 6a3.5 3.5 0 1 1-7 0c0-2.2 3.5-6 3.5-6z"
        fill={color}
      />
      <Circle cx="17.5" cy="13.5" r="1.2" fill="#FFFFFF" />
    </Svg>
  );
}

function RequestBloodBadgeIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Medical Blood Transfusion Pouch */}
      <Path
        d="M7 6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4V6z"
        fill={color}
      />
      {/* Hanger slot */}
      <Path d="M10 2h4v2h-4z" fill={color} />
      <Circle cx="12" cy="3" r="0.9" fill="#FFFFFF" />
      {/* Emergency Plus Cross */}
      <Path d="M12 9v6M9 12h6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      {/* Transfusion line at bottom */}
      <Path d="M12 20v2M10 22h4" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

function GridMenuIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="3" width="7" height="7" rx="2" fill={color} />
      <Rect x="14" y="3" width="7" height="7" rx="2" fill={color} />
      <Rect x="3" y="14" width="7" height="7" rx="2" fill={color} />
      <Rect x="14" y="14" width="7" height="7" rx="2" fill={color} />
    </Svg>
  );
}

function BellNotificationIcon({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21S18 15 18 8Z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.73 21A2 2 0 0 1 10.27 21"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function BloodDropVectorGraphic({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"
        fill="#FFFFFF"
      />
      <Path
        d="M10 8.5a2.5 2.5 0 0 0-2 2.4"
        stroke="#B91C1C"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PlusIcon({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
  );
}

const SERVICES_CIRCLES = [
  { id: '1', title: 'Donate', route: '/(tabs)/donors' },
  { id: '2', title: 'Request', route: '/request/new' },
  { id: '3', title: 'Emergency', route: '/(tabs)' },
  { id: '4', title: 'Blood Bank', route: '/(tabs)/hospitals' },
];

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

function DonateIcon({ size = 26, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
        fill={color}
        fillOpacity={0.15}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M12 8.5v5M9.5 11h5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

function RequestIcon({ size = 26, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
        fill={color}
        fillOpacity={0.15}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M14 2v6h6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M12 11v5M9.5 13.5h5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  );
}

function EmergencyIcon({ size = 26, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
        fill={color}
        fillOpacity={0.15}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M12 9v4.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      <Path d="M12 17h.01" stroke={color} strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

function BloodBankIcon({ size = 26, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 9.5l9-7 9 7v10.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        fill={color}
        fillOpacity={0.15}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 7c0 2-2.5 3.8-2.5 3.8s-.8-1.2-.8-2.3a2.5 2.5 0 0 1 5 0c0 1.1-.8 2.3-.8 2.3S12 9 12 7z"
        fill={color}
      />
      <Path d="M9 21v-7h6v7" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const SERVICE_ICONS: Record<string, (props: { size: number; color: string }) => JSX.Element> = {
  'Donate': (p) => <DonateIcon {...p} />,
  'Request': (p) => <RequestIcon {...p} />,
  'Emergency': (p) => <EmergencyIcon {...p} />,
  'Blood Bank': (p) => <BloodBankIcon {...p} />,
};

// ─── Animated Request Card with Liquid Progress & Bouncy Pledge ───
function AnimatedRequestCard({
  req,
  isPledged,
  onPress,
  onRespond,
}: {
  req: any;
  isPledged: boolean;
  onPress: () => void;
  onRespond: () => void;
}) {
  const percent = Math.min(
    100,
    Math.round(((req.unitsCollected || 0) / (req.unitsNeeded || 1)) * 100)
  );

  const fillAnim = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: percent,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [percent]);

  const handleRespondTap = (e: any) => {
    e.stopPropagation();
    Animated.sequence([
      Animated.timing(btnScale, { toValue: 0.88, duration: 80, useNativeDriver: true }),
      Animated.timing(btnScale, { toValue: 1.1, duration: 140, useNativeDriver: true }),
      Animated.timing(btnScale, { toValue: 1.0, duration: 100, useNativeDriver: true }),
    ]).start();

    onRespond();
  };

  const progressWidth = fillAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <TouchableOpacity
      style={styles.requestCard}
      onPress={onPress}
      activeOpacity={0.88}
    >
      {/* Card Top Row */}
      <View style={styles.cardTopRow}>
        <View style={styles.cardHeaderLeft}>
          <Text style={styles.patientName}>{req.patientName}</Text>
          <Text style={styles.hospitalText}>{req.hospitalName || req.hospital}</Text>
        </View>

        <View style={styles.cardHeaderRight}>
          <View
            style={[
              styles.urgencyPill,
              req.urgency?.toLowerCase() === 'critical'
                ? styles.urgencyCritical
                : styles.urgencyUrgent,
            ]}
          >
            <Text
              style={[
                styles.urgencyPillText,
                req.urgency?.toLowerCase() === 'critical' && { color: '#B91C1C' },
              ]}
            >
              {req.urgency?.toUpperCase() || 'URGENT'}
            </Text>
          </View>

          <View style={styles.bloodTypeBadge}>
            <Text style={styles.bloodTypeBadgeText}>{req.bloodGroup}</Text>
          </View>
        </View>
      </View>

      {/* Animated Liquid Blood Progress Row */}
      <View style={styles.progressRow}>
        <View style={styles.progressBarTrack}>
          <Animated.View
            style={[
              styles.progressBarFill,
              {
                width: progressWidth,
              },
            ]}
          />
        </View>
        <Text style={styles.unitsCountText}>
          <Text style={{ fontWeight: '700', color: '#1F2937' }}>
            {req.unitsCollected || 0}
          </Text>
          /{req.unitsNeeded} units
        </Text>
      </View>

      {/* Card Footer Row */}
      <View style={styles.cardFooterRow}>
        <View style={styles.footerMetaCol}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <LocationPinIcon size={12} color="#B91C1C" />
            <Text style={styles.distanceText}>{req.distanceKm || req.distance || 'Nearby'}</Text>
          </View>
          <Text style={styles.timeAgoText}>{req.timeAgo || 'Recently'}</Text>
        </View>

        <Animated.View style={{ transform: [{ scale: btnScale }] }}>
          <TouchableOpacity
            style={[styles.donateBtn, isPledged && styles.donateBtnDone]}
            onPress={handleRespondTap}
            activeOpacity={0.85}
          >
            <Text style={[styles.donateBtnText, isPledged && styles.donateBtnTextDone]}>
              {isPledged ? '✓ Pledged' : 'Respond Now'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>(MOCK_REQUESTS);
  const [filter, setFilter] = useState<'all' | 'critical' | 'urgent'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [pledged, setPledged] = useState<string[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // ─── Hero Banner Animations ───
  const heroPulse1 = useRef(new Animated.Value(0)).current;
  const heroPulse2 = useRef(new Animated.Value(0)).current;
  const heroEcgDash = useRef(new Animated.Value(0)).current;
  const heroDropFloat = useRef(new Animated.Value(0)).current;
  const heroGlow = useRef(new Animated.Value(0)).current;

  const loadRequests = async () => {
    try {
      const res = await api.get('/requests');
      if (res.data?.data && Array.isArray(res.data.data)) {
        setRequests(res.data.data);
      }
    } catch {
      // Keep mock fallback data
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRequests();

    const socket = socketService.getSocket();
    if (socket) {
      socket.on('emergency:new', (newReq: any) => {
        setRequests((prev) => [newReq, ...prev]);
      });
    }

    // ─── Hero banner animation orchestration ───
    // Pulse ring 1
    Animated.loop(
      Animated.timing(heroPulse1, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    ).start();
    // Pulse ring 2 (staggered)
    const pulse2Timer = setTimeout(() => {
      Animated.loop(
        Animated.timing(heroPulse2, {
          toValue: 1,
          duration: 2400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        })
      ).start();
    }, 1200);
    // ECG horizontal slide
    Animated.loop(
      Animated.timing(heroEcgDash, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
    // Blood drop float bob
    Animated.loop(
      Animated.sequence([
        Animated.timing(heroDropFloat, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(heroDropFloat, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
    // Heartbeat glow throb
    Animated.loop(
      Animated.sequence([
        Animated.timing(heroGlow, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(heroGlow, {
          toValue: 0.3,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(heroGlow, {
          toValue: 0.9,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(heroGlow, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();

    return () => {
      clearTimeout(pulse2Timer);
      socket?.off('emergency:new');
    };
  }, []);

  const filteredRequests = requests.filter((r) => {
    const matchesFilter = filter === 'all' || r.urgency?.toLowerCase() === filter;
    const matchesSearch =
      !searchQuery.trim() ||
      r.patientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.hospitalName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.bloodGroup?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.locationName?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* ─── Top Brand Header ─── */}
      <View style={styles.topHeader}>
        <View style={styles.topHeaderLeft}>
          <TouchableOpacity style={styles.iconCircleBtn} activeOpacity={0.8}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
              <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
          <View style={styles.brandTitleCol}>
            <Text style={styles.brandTitleText}>
              Life<Text style={{ color: '#B91C1C' }}>Link</Text>
            </Text>
            <Text style={styles.brandSubText}>Emergency Response Live</Text>
          </View>
        </View>

        <View style={styles.topHeaderRight}>
          <TouchableOpacity
            style={styles.iconCircleBtn}
            onPress={() => {
              setShowNotifications(true);
              setHasUnreadAlerts(false);
            }}
            activeOpacity={0.8}
          >
            <BellNotificationIcon size={18} color="#FFFFFF" />
            {hasUnreadAlerts && <View style={styles.redBadgeDot} />}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadRequests();
            }}
            tintColor="#B91C1C"
          />
        }
      >
        {/* ─── Hero Red Container (Matching Reference Design) ─── */}
        <View style={styles.heroRedCardContainer}>
          {/* 1. White Donation Banner Card */}
          <View style={styles.whiteDonationCard}>
            <View style={styles.donationCardTextCol}>
              <Text style={styles.donateHeadline}>Donate Blood</Text>
              <Text style={styles.donateHeadline}>Save Life</Text>
              <Text style={styles.donateSubtext}>Every drop gives hope</Text>
            </View>
            <View style={styles.donationCardArtCol}>
              <BloodDonationSceneVector />
            </View>
          </View>

          {/* 2. Search Nearby & Filter Bar */}
          <View style={styles.searchBarRow}>
            <View style={styles.searchPill}>
              <LocationPinIcon size={16} color="#B91C1C" />
              <View style={styles.searchDivider} />
              <TextInput
                style={styles.searchInputField}
                placeholder="Search Nearby"
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              <SearchIcon size={18} color="#B91C1C" />
            </View>

            <TouchableOpacity
              style={styles.filterCircleBtn}
              onPress={() => {
                setFilter(filter === 'all' ? 'critical' : filter === 'critical' ? 'urgent' : 'all');
              }}
              activeOpacity={0.8}
            >
              <TuneFilterIcon size={18} color="#374151" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ─── Quick Action Pills: Find Donors & Request Blood (Matching Reference) ─── */}
        <View style={styles.actionPillsRow}>
          <TouchableOpacity
            style={styles.actionPillCard}
            onPress={() => router.push('/(tabs)/donors')}
            activeOpacity={0.85}
          >
            <View style={styles.actionPillIconBadge}>
              <FindDonorsBadgeIcon size={22} color="#B91C1C" />
            </View>
            <Text style={styles.actionPillLabel}>Find Donors</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionPillCard}
            onPress={() => router.push('/request/new')}
            activeOpacity={0.85}
          >
            <View style={styles.actionPillIconBadge}>
              <RequestBloodBadgeIcon size={22} color="#B91C1C" />
            </View>
            <Text style={styles.actionPillLabel}>Request Blood</Text>
          </TouchableOpacity>
        </View>


        {/* ─── Filter Pills Row: All, Critical, Urgent ─── */}
        <View style={styles.filterPillsRow}>
          <TouchableOpacity
            style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterPillText, filter === 'all' && styles.filterPillTextActive]}>
              All ({requests.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, filter === 'critical' && styles.filterPillActiveCritical]}
            onPress={() => setFilter('critical')}
          >
            <Text
              style={[
                styles.filterPillText,
                filter === 'critical' && styles.filterPillTextActiveCritical,
              ]}
            >
              Critical
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, filter === 'urgent' && styles.filterPillActiveUrgent]}
            onPress={() => setFilter('urgent')}
          >
            <Text
              style={[
                styles.filterPillText,
                filter === 'urgent' && styles.filterPillTextActiveUrgent,
              ]}
            >
              Urgent
            </Text>
          </TouchableOpacity>
        </View>

        {/* ─── Urgent Requests Section ─── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Live Emergency Feed</Text>
          <TouchableOpacity onPress={loadRequests}>
            <Text style={styles.viewAllText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* Emergency Request Cards */}
        <View style={styles.cardsStack}>
          {filteredRequests.map((req) => {
            const isPledged = pledged.includes(req.id);

            return (
              <AnimatedRequestCard
                key={req.id}
                req={req}
                isPledged={isPledged}
                onPress={() => router.push(`/request/${req.id}`)}
                onRespond={() => {
                  if (!isPledged) {
                    setPledged((prev) => [...prev, req.id]);
                  }
                  router.push(`/request/${req.id}`);
                }}
              />
            );
          })}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ─── Floating Action Button: Request Blood ─── */}
      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => router.push('/request/new')}
        activeOpacity={0.85}
      >
        <PlusIcon size={20} color="#FFFFFF" />
        <Text style={styles.fabText}>Request Blood</Text>
      </TouchableOpacity>

      {/* ─── Notifications & Emergency Alerts Modal Overlay ─── */}
      {showNotifications && (
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowNotifications(false)}
          />
          <View style={styles.notificationsCard}>
            <View style={styles.notifHeaderRow}>
              <View>
                <Text style={styles.notifTitle}>Emergency Alerts</Text>
                <Text style={styles.notifSub}>Real-time hospital calls & activity</Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setShowNotifications(false)}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.notifList}>
              <TouchableOpacity
                style={styles.notifItem}
                onPress={() => {
                  setShowNotifications(false);
                  router.push('/request/REQ-101');
                }}
              >
                <View style={styles.notifDotCritical} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifItemTitle}>CRITICAL APPEAL NEARBY</Text>
                  <Text style={styles.notifItemBody}>
                    NY Rajhansh Hospital needs 2 units of O- for bypass trauma.
                  </Text>
                  <Text style={styles.notifTime}>12m ago • 1.4 km</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.notifItem}
                onPress={() => {
                  setShowNotifications(false);
                  router.push('/(tabs)/profile');
                }}
              >
                <View style={styles.notifDotSuccess} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifItemTitle}>DONATION VERIFIED</Text>
                  <Text style={styles.notifItemBody}>
                    Laboratory at Shifa International verified your blood unit.
                  </Text>
                  <Text style={styles.notifTime}>Yesterday</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.notifItem}
                onPress={() => {
                  setShowNotifications(false);
                  router.push('/chat/REQ-101');
                }}
              >
                <View style={styles.notifDotNormal} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifItemTitle}>DIRECT CHAT MESSAGE</Text>
                  <Text style={styles.notifItemBody}>
                    Hospital desk: "Patient is being prepped for transfusion."
                  </Text>
                  <Text style={styles.notifTime}>2h ago</Text>
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.dismissBtn}
              onPress={() => setShowNotifications(false)}
            >
              <Text style={styles.dismissBtnText}>Close Alerts</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 95,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleCol: {
    justifyContent: 'center',
  },
  brandTitleText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  brandSubText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  topHeaderRight: {
    position: 'relative',
  },
  redBadgeDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#F9FAFB',
  },
  heroRedCardContainer: {
    backgroundColor: '#B91C1C',
    borderRadius: 28,
    padding: 14,
    marginTop: 8,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(185, 28, 28, 0.28)',
      },
      default: {
        shadowColor: '#991B1B',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 14,
        elevation: 6,
      },
    }),
  },
  whiteDonationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
    minHeight: 120,
  },
  donationCardTextCol: {
    flex: 1,
    paddingRight: 6,
    zIndex: 2,
  },
  donateHeadline: {
    fontSize: 20,
    fontWeight: '700',
    color: '#B91C1C',
    lineHeight: 25,
    letterSpacing: -0.2,
  },
  donateSubtext: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 4,
  },
  donationCardArtCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  searchPill: {
    flex: 1,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
      },
    }),
  },
  searchDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  searchInputField: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
    paddingVertical: 0,
  },
  filterCircleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
      },
    }),
  },
  actionPillsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionPillCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
      },
    }),
  },
  actionPillIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPillLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1F2937',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B91C1C',
  },
  servicesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  serviceItem: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  serviceCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 12px rgba(185, 28, 28, 0.12)',
      },
    }),
  },
  serviceItemLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#374151',
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
  },
  filterPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterPillActive: {
    backgroundColor: '#111827',
    borderColor: '#111827',
  },
  filterPillActiveCritical: {
    backgroundColor: '#FEF2F2',
    borderColor: '#B91C1C',
  },
  filterPillActiveUrgent: {
    backgroundColor: '#FFFBEB',
    borderColor: '#F59E0B',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  filterPillTextActiveCritical: {
    color: '#B91C1C',
  },
  filterPillTextActiveUrgent: {
    color: '#D97706',
  },
  cardsStack: {
    gap: 12,
    marginTop: 4,
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)',
      },
    }),
  },
  requestCardCritical: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FFFFFF',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderLeft: {
    flex: 1,
    paddingRight: 10,
  },
  patientName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  hospitalText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontWeight: '500',
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  urgencyPill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  urgencyCritical: {
    backgroundColor: '#FEE2E2',
  },
  urgencyUrgent: {
    backgroundColor: '#FEF3C7',
  },
  urgencyPillText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#B45309',
    letterSpacing: 0.5,
  },
  bloodTypeBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodTypeBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  progressBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#B91C1C',
    borderRadius: 3,
  },
  unitsCountText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  footerMetaCol: {
    gap: 2,
  },
  distanceText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#374151',
  },
  timeAgoText: {
    fontSize: 10.5,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  donateBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  donateBtnDone: {
    backgroundColor: '#10B981',
  },
  donateBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  donateBtnTextDone: {
    color: '#FFFFFF',
  },
  fabButton: {
    position: 'absolute',
    bottom: 92,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#B91C1C',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(185, 28, 28, 0.38), 0 2px 6px rgba(0, 0, 0, 0.08)',
        cursor: 'pointer',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.38,
        shadowRadius: 10,
        elevation: 6,
      },
    }),
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },

  /* Notifications Overlay Modal */
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    zIndex: 999,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  notificationsCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    maxHeight: '80%',
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 -10px 30px rgba(0, 0, 0, 0.15)',
      },
    }),
  },
  notifHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  notifTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },
  notifSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    color: '#B91C1C',
    fontWeight: '800',
  },
  notifList: {
    gap: 12,
    marginBottom: 18,
  },
  notifItem: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'flex-start',
  },
  notifDotCritical: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#B91C1C',
    marginTop: 4,
  },
  notifDotSuccess: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    marginTop: 4,
  },
  notifDotNormal: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3B82F6',
    marginTop: 4,
  },
  notifItemTitle: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: 0.5,
  },
  notifItemBody: {
    fontSize: 12.5,
    color: '#4B5563',
    marginTop: 2,
    lineHeight: 16,
  },
  notifTime: {
    fontSize: 10.5,
    color: '#9CA3AF',
    marginTop: 4,
  },
  dismissBtn: {
    backgroundColor: '#111827',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dismissBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
