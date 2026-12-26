import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { Storage } from '../../services/storage';

function QrCodeIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 3h6v6H3V3zM15 3h6v6h-6V3zM3 15h6v6H3v-6zM15 15h2v2h-2v-2zM19 15h2v2h-2v-2zM15 19h2v2h-2v-2zM19 19h2v2h-2v-2z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ScanCameraIcon({ size = 20, color = '#B91C1C' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ─── Animated count-up number for stats ───
function AnimatedCounter({
  target,
  suffix = '',
  style,
}: {
  target: number;
  suffix?: string;
  style?: any;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: target,
      duration: 1200,
      useNativeDriver: false,
    }).start();

    const listener = anim.addListener(({ value }) => {
      setDisplay(Math.round(value));
    });

    return () => anim.removeListener(listener);
  }, [target]);

  return <Text style={style}>{display}{suffix}</Text>;
}

export default function ProfileScreen() {
  const router = useRouter();
  const [isAvailableP2P, setIsAvailableP2P] = useState(true);
  const [chatPermission, setChatPermission] = useState<'all' | 'accepted_only'>('all');

  const handleToggleP2P = async (value: boolean) => {
    setIsAvailableP2P(value);
    try {
      await api.put('/donors/availability', { isAvailableP2P: value });
    } catch {
      // In dev fallback
    }
  };

  const handleToggleChatPermission = async (perm: 'all' | 'accepted_only') => {
    setChatPermission(perm);
    try {
      await api.put('/donors/chat-permission', { chatPermission: perm });
    } catch {
      // In dev fallback
    }
  };

  const handleLogout = async () => {
    const doLogout = async () => {
      socketService.disconnect();
      await Storage.removeItem('lifelink_token');
      await Storage.removeItem('lifelink_user_phone');
      router.replace('/login');
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        const confirmed = window.confirm('Are you sure you want to log out of LifeLink?');
        if (confirmed) {
          await doLogout();
        }
      } else {
        await doLogout();
      }
    } else {
      Alert.alert('Sign Out', 'Are you sure you want to log out of LifeLink?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', style: 'destructive', onPress: doLogout },
      ]);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Profile Top Bar */}
      <View style={s.topBarRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: '#B91C1C',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
              <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </View>
          <View>
            <Text style={s.topBarTitle}>
              Life<Text style={{ color: '#B91C1C' }}>Link</Text>
            </Text>
            <Text style={s.topBarSub}>Donor Profile & Settings</Text>
          </View>
        </View>
        <TouchableOpacity
          style={s.quickLogoutBtn}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={s.quickLogoutBtnText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card Header */}
        <View style={s.profileCard}>
          <View style={s.avatarRow}>
            <View style={s.avatarCircle}>
              <Text style={s.avatarInitials}>AR</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={s.nameBadgeRow}>
                <Text style={s.profileName}>Ahmad Raza</Text>
                <View style={s.heroBadge}>
                  <Text style={s.heroBadgeText}>VERIFIED DONOR</Text>
                </View>
              </View>
              <Text style={s.donorHandle}>+92 300 1234567 • Islamabad</Text>
            </View>
            <View style={s.bloodPill}>
              <Text style={s.bloodPillText}>O-</Text>
            </View>
          </View>

          {/* Key Stats Grid */}
          <View style={s.statsGrid}>
            <View style={s.statBox}>
              <AnimatedCounter target={8} style={s.statNumber} />
              <Text style={s.statLabel}>Donations</Text>
            </View>
            <View style={s.statBox}>
              <AnimatedCounter target={96} suffix="%" style={s.statNumber} />
              <Text style={s.statLabel}>Response Score</Text>
            </View>
            <View style={s.statBox}>
              <AnimatedCounter target={24} style={s.statNumber} />
              <Text style={s.statLabel}>Lives Saved</Text>
            </View>
          </View>
        </View>

        {/* QR Verification Hub */}
        <Text style={s.sectionTitle}>HOSPITAL VERIFICATION TOOLS</Text>
        <View style={s.qrToolsRow}>
          <TouchableOpacity
            style={s.qrToolCard}
            onPress={() => router.push('/qr/display')}
            activeOpacity={0.85}
          >
            <View style={s.qrToolIconCircle}>
              <QrCodeIcon size={22} color="#B91C1C" />
            </View>
            <Text style={s.qrToolTitle}>Show Donor QR</Text>
            <Text style={s.qrToolSubtitle}>Show code at hospital arrival</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={s.qrToolCard}
            onPress={() => router.push('/qr/scan')}
            activeOpacity={0.85}
          >
            <View style={s.qrToolIconCircle}>
              <ScanCameraIcon size={22} color="#B91C1C" />
            </View>
            <Text style={s.qrToolTitle}>Hospital Staff Scan</Text>
            <Text style={s.qrToolSubtitle}>Verify & confirm donation</Text>
          </TouchableOpacity>
        </View>

        {/* Settings & Availability */}
        <Text style={s.sectionTitle}>EMERGENCY DISPATCH SETTINGS</Text>
        <View style={s.settingsCard}>
          {/* P2P Switch */}
          <View style={s.settingRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={s.settingTitle}>P2P Directory Visibility</Text>
              <Text style={s.settingDesc}>
                Allow nearby patients and clinics in urgent need to find and appeal to you.
              </Text>
            </View>
            <Switch
              value={isAvailableP2P}
              onValueChange={handleToggleP2P}
              trackColor={{ false: '#E5E7EB', true: '#FCA5A5' }}
              thumbColor={isAvailableP2P ? '#B91C1C' : '#9CA3AF'}
            />
          </View>

          <View style={s.divider} />

          {/* Chat Privacy */}
          <View style={{ marginTop: 12 }}>
            <Text style={s.settingTitle}>Direct Chat Permission</Text>
            <Text style={s.settingDesc}>
              Control who can message you directly in emergency chat rooms.
            </Text>

            <View style={s.privacyPillsRow}>
              <TouchableOpacity
                style={[s.privacyPill, chatPermission === 'all' && s.privacyPillActive]}
                onPress={() => handleToggleChatPermission('all')}
              >
                <Text
                  style={[
                    s.privacyPillText,
                    chatPermission === 'all' && s.privacyPillTextActive,
                  ]}
                >
                  Anyone can message
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  s.privacyPill,
                  chatPermission === 'accepted_only' && s.privacyPillActive,
                ]}
                onPress={() => handleToggleChatPermission('accepted_only')}
              >
                <Text
                  style={[
                    s.privacyPillText,
                    chatPermission === 'accepted_only' && s.privacyPillTextActive,
                  ]}
                >
                  Accepted donors only
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Sign Out Action */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={s.logoutBtnText}>Log Out of LifeLink</Text>
        </TouchableOpacity>

        <Text style={s.versionTag}>LifeLink Medical v2.4 • Connected to Live PostGIS Cluster</Text>
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  topBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 8,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  topBarTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  topBarSub: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  quickLogoutBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  quickLogoutBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  profileCard: {
    backgroundColor: '#B91C1C',
    borderRadius: 24,
    padding: 20,
    borderWidth: 0,
    ...Platform.select({
      web: {
        boxShadow: '0 12px 30px rgba(185, 28, 28, 0.28)',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 14,
        elevation: 6,
      },
    }),
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '700',
    color: '#B91C1C',
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 6,
  },
  heroBadgeText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  donorHandle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 2,
  },
  bloodPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodPillText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 0.6,
    marginTop: 22,
    marginBottom: 10,
    marginLeft: 4,
  },
  qrToolsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  qrToolCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.03)',
      },
    }),
  },
  qrToolIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  qrToolTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1F2937',
  },
  qrToolSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 14,
  },
  settingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  settingDesc: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 14,
  },
  privacyPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  privacyPill: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  privacyPillActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  privacyPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6B7280',
  },
  privacyPillTextActive: {
    color: '#FFFFFF',
  },
  logoutBtn: {
    marginTop: 22,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#B91C1C',
  },
  versionTag: {
    fontSize: 11,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 18,
  },
});
