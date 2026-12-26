import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  SafeAreaView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import Colors from '../../constants/Colors';
import { authService, donorService } from '../../services/api';
import { showAlert } from '../../utils/alert';

export default function ProfileScreen() {
  const router = useRouter();

  // Donor State
  const [isAvailable, setIsAvailable] = useState(true);
  const [chatPermission, setChatPermission] = useState<'all' | 'accepted_only'>('accepted_only');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);

  // User Profile (hydrated from /api/auth/me when signed in)
  const [user, setUser] = useState({
    id: 'demo-user',
    name: 'Ahmad Khan',
    phone: '+92 300 1234567',
    bloodGroup: 'O+',
    city: 'Lahore, Pakistan',
    donationsCount: 6,
    livesSavedEstimate: 18,
    reliabilityScore: 98,
    memberSince: 'March 2024',
    qrPayload: 'LIFELINK-DONOR-O-POS-AHMAD-K-9821',
  });

  useEffect(() => {
    let active = true;
    authService
      .getMe()
      .then((res) => {
        if (!active || !res?.data) return;
        setIsSignedIn(true);
        const p = res.data;
        const donations = p.totalDonations ?? 0;
        const bgSlug = String(p.bloodGroup || 'O+').replace('+', 'POS').replace('-', 'NEG');
        const created = p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Member';
        setUser({
          id: p.id,
          name: p.name || 'LifeLink Member',
          phone: p.phone || p.email || 'Verified Account',
          bloodGroup: p.bloodGroup || 'O+',
          city: 'Lahore, Pakistan',
          donationsCount: donations,
          livesSavedEstimate: donations * 3,
          reliabilityScore: p.responseScore ?? 100,
          memberSince: created,
          qrPayload: `LIFELINK-DONOR-${bgSlug}-${String(p.id).slice(-6).toUpperCase()}`,
        });
        if (typeof p.isAvailableP2P === 'boolean') setIsAvailable(p.isAvailableP2P);
        if (p.chatPermission === 'all' || p.chatPermission === 'accepted_only') {
          setChatPermission(p.chatPermission);
        }
      })
      .catch(() => {
        setIsSignedIn(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleAvailability = async (value: boolean) => {
    setIsAvailable(value);
    setUpdatingStatus(true);
    try {
      await donorService.updateAvailability(value);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        showAlert('Sign In Required', 'Please sign in to sync your donor availability.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/login') },
        ]);
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const toggleChatPermission = async (mode: 'all' | 'accepted_only') => {
    setChatPermission(mode);
    try {
      await donorService.updateChatPermission(mode);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        showAlert('Sign In Required', 'Please sign in to update chat permissions.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/login') },
        ]);
      }
    }
  };

  const handleLogout = () => {
    showAlert(
      'Sign Out',
      'Are you sure you want to sign out from LifeLink?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await authService.logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Donor Profile</Text>
        {isSignedIn ? (
          <TouchableOpacity onPress={handleLogout}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => router.push('/login')}>
            <Text style={styles.signOutText}>Sign In</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Digital LifeSaver ID Card */}
        <View style={styles.cardId}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.idBrand}>LIFELINK VERIFIED DONOR</Text>
              <Text style={styles.idName}>{user.name}</Text>
              <Text style={styles.idSub}>{user.city}</Text>
            </View>
            <View style={styles.bloodCircle}>
              <Text style={styles.bloodText}>{user.bloodGroup}</Text>
            </View>
          </View>

          {/* QR Code Section */}
          <View style={styles.qrRow}>
            <View style={styles.qrWrapper}>
              <QRCode
                value={user.qrPayload}
                size={90}
                color="#0F172A"
                backgroundColor="#FFFFFF"
              />
            </View>
            <View style={styles.qrMeta}>
              <Text style={styles.qrInstruction}>Digital Verification QR</Text>
              <Text style={styles.qrSub}>
                Present this code to the hospital blood coordinator during transfusion to confirm receipt.
              </Text>
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedText}>✓ PostGIS Active</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Impact Stats */}
        <View style={styles.statsCard}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{user.donationsCount}</Text>
            <Text style={styles.statLabel}>Donations</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{user.livesSavedEstimate}</Text>
            <Text style={styles.statLabel}>Lives Saved</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{user.reliabilityScore}%</Text>
            <Text style={styles.statLabel}>Reliability</Text>
          </View>
        </View>

        {/* Controls Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Availability Settings</Text>

          {/* Availability Toggle */}
          <View style={styles.settingCard}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Available for Emergency Donation</Text>
              <Text style={styles.settingSub}>
                {isAvailable
                  ? 'Your profile is visible on the P2P emergency map within 15 km.'
                  : 'You are marked offline. You will not receive emergency pings.'}
              </Text>
            </View>
            <Switch
              value={isAvailable}
              onValueChange={toggleAvailability}
              trackColor={{ false: '#CBD5E1', true: '#7A0010' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Chat Privacy Setting */}
          <View style={styles.settingCardColumn}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Direct Chat Permissions</Text>
              <Text style={styles.settingSub}>
                Control who can send you instant in-app messages.
              </Text>
            </View>
            <View style={styles.permissionToggleGroup}>
              <TouchableOpacity
                style={[
                  styles.permissionBtn,
                  chatPermission === 'accepted_only' && styles.permissionBtnActive,
                ]}
                onPress={() => toggleChatPermission('accepted_only')}
              >
                <Text
                  style={[
                    styles.permissionText,
                    chatPermission === 'accepted_only' && styles.permissionTextActive,
                  ]}
                >
                  🔒 Accepted Donors Only
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.permissionBtn,
                  chatPermission === 'all' && styles.permissionBtnActive,
                ]}
                onPress={() => toggleChatPermission('all')}
              >
                <Text
                  style={[
                    styles.permissionText,
                    chatPermission === 'all' && styles.permissionTextActive,
                  ]}
                >
                  🌐 Everyone (Urgent)
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Account Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone Number</Text>
              <Text style={styles.infoValue}>{user.phone}</Text>
            </View>
            <View style={styles.infoSeparator} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Blood Group</Text>
              <Text style={styles.infoValue}>{user.bloodGroup} (Rh Positive)</Text>
            </View>
            <View style={styles.infoSeparator} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Member Since</Text>
              <Text style={styles.infoValue}>{user.memberSince}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 24 : 12,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#7A0010',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  cardId: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  idBrand: {
    fontSize: 10,
    fontWeight: '800',
    color: '#990014',
    letterSpacing: 1,
  },
  idName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  idSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  bloodCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#7A0010',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  bloodText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 12,
    gap: 14,
  },
  qrWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 6,
    borderRadius: 8,
  },
  qrMeta: {
    flex: 1,
  },
  qrInstruction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  qrSub: {
    fontSize: 11,
    color: '#94A3B8',
    lineHeight: 15,
  },
  verifiedBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#064E3B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  verifiedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#34D399',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginLeft: 2,
  },
  settingCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  settingCardColumn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  settingInfo: {
    flex: 1,
    marginRight: 10,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  settingSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 17,
  },
  permissionToggleGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  permissionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  permissionBtnActive: {
    backgroundColor: '#7A0010',
    borderColor: '#7A0010',
  },
  permissionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  permissionTextActive: {
    color: '#FFFFFF',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '700',
  },
  infoSeparator: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
});
