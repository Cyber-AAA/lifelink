import React, { useState } from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { api } from '../../services/api';
import { Storage } from '../../services/storage';

function QrCodeIcon({ size = 20, color = '#E11D48' }: { size?: number; color?: string }) {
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

function ScanCameraIcon({ size = 20, color = '#E11D48' }: { size?: number; color?: string }) {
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
    <SafeAreaView style={s.safe}>
      {/* Profile Top Bar */}
      <View style={s.topBarRow}>
        <View>
          <Text style={s.topBarTitle}>Hero Profile</Text>
          <Text style={s.topBarSub}>Manage your donor availability & settings</Text>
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
                  <Text style={s.heroBadgeText}>VERIFIED HERO</Text>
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
              <Text style={s.statNumber}>8</Text>
              <Text style={s.statLabel}>Donations</Text>
            </View>
            <View style={s.statBox}>
              <Text style={s.statNumber}>96%</Text>
              <Text style={s.statLabel}>Response Score</Text>
            </View>
            <View style={s.statBox}>
              <Text style={s.statNumber}>24</Text>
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
              <QrCodeIcon size={22} color="#E11D48" />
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
              <ScanCameraIcon size={22} color="#E11D48" />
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
              trackColor={{ false: '#38121D', true: '#6B1B2A' }}
              thumbColor={isAvailableP2P ? '#E11D48' : '#9C7D85'}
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
    backgroundColor: '#18060B',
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
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  topBarSub: {
    fontSize: 12,
    color: '#D1B8BE',
    marginTop: 2,
  },
  quickLogoutBtn: {
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  quickLogoutBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#E11D48',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  profileCard: {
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
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  heroBadge: {
    backgroundColor: '#2A0E17',
    borderWidth: 1,
    borderColor: '#3D131F',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  heroBadgeText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#E11D48',
  },
  donorHandle: {
    fontSize: 12,
    color: '#D1B8BE',
    marginTop: 2,
  },
  bloodPill: {
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodPillText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#38121D',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    color: '#D1B8BE',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D1B8BE',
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
    backgroundColor: '#230B12',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  qrToolIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  qrToolTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  qrToolSubtitle: {
    fontSize: 11,
    color: '#D1B8BE',
    marginTop: 2,
    lineHeight: 14,
  },
  settingsCard: {
    backgroundColor: '#230B12',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#38121D',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  settingDesc: {
    fontSize: 11.5,
    color: '#D1B8BE',
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#38121D',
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
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
  },
  privacyPillActive: {
    backgroundColor: '#6B1B2A',
    borderColor: '#882236',
  },
  privacyPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  privacyPillTextActive: {
    color: '#FFFFFF',
  },
  logoutBtn: {
    marginTop: 22,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#E11D48',
  },
  versionTag: {
    fontSize: 11,
    color: '#9C7D85',
    textAlign: 'center',
    marginTop: 18,
  },
});
