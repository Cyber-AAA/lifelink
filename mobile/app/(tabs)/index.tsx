import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { api, MOCK_REQUESTS } from '../../services/api';
import { socketService } from '../../services/socket';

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
    <Svg width={size} height={size * 1.15} viewBox="0 0 32 38" fill="none">
      <Path
        d="M16 2.5 C16 2.5 5 15.8 5 24.2 C5 30.5 9.9 35.5 16 35.5 C22.1 35.5 27 30.5 27 24.2 C27 15.8 16 2.5 16 2.5 Z"
        fill="#DC2626"
        stroke="#23080F"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 22.5 C9.5 18 13 11 15 8"
        stroke="rgba(255, 255, 255, 0.45)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M10.5 26.5 C11 29.5 13.5 32 16 32.5"
        stroke="rgba(255, 255, 255, 0.25)"
        strokeWidth="1.4"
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
  { id: '1', title: 'Donate', blood: 'O-' },
  { id: '2', title: 'Request', blood: 'B+' },
  { id: '3', title: 'Emergency', blood: 'A+' },
  { id: '4', title: 'Blood Bank', blood: 'AB+' },
];

export default function HomeScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>(MOCK_REQUESTS);
  const [filter, setFilter] = useState<'all' | 'critical' | 'urgent'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [pledged, setPledged] = useState<string[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(true);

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

    return () => {
      socket?.off('emergency:new');
    };
  }, []);

  const filteredRequests = requests.filter((r) => {
    if (filter === 'all') return true;
    return r.urgency?.toLowerCase() === filter;
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* ─── Top Brand Header ─── */}
      <View style={styles.topHeader}>
        <View style={styles.topHeaderLeft}>
          <TouchableOpacity style={styles.iconCircleBtn} activeOpacity={0.8}>
            <GridMenuIcon size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.brandTitleCol}>
            <Text style={styles.brandTitleText}>LifeLink</Text>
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
            tintColor="#E11D48"
          />
        }
      >
        {/* ─── Hero Banner: Emergency Response Network ─── */}
        <View style={styles.heroRubyBanner}>
          <View style={styles.heroLeftCol}>
            <View style={styles.beaconBadgePill}>
              <View style={styles.beaconDot} />
              <Text style={styles.beaconBadgePillText}>LIVE EMERGENCY DISPATCH</Text>
            </View>

            <Text style={styles.bannerHeadline}>
              Urgent Blood{'\n'}Matching Network
            </Text>

            <Text style={styles.bannerSubtext}>
              15 minutes is all that's needed to save someone's life.
            </Text>
          </View>

          <View style={styles.heroRightArt}>
            <View style={styles.bloodDropBadge}>
              <BloodDropVectorGraphic size={32} />
            </View>
          </View>
        </View>

        {/* ─── Quick Services Circles ─── */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Services</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/hospitals')}>
            <Text style={styles.viewAllText}>View all</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.servicesRow}>
          {SERVICES_CIRCLES.map((svc) => (
            <TouchableOpacity
              key={svc.id}
              style={styles.serviceItem}
              onPress={() => {
                if (svc.title === 'Request') router.push('/request/new');
                else if (svc.title === 'Blood Bank') router.push('/(tabs)/hospitals');
                else router.push('/(tabs)/donors');
              }}
              activeOpacity={0.8}
            >
              <View style={styles.serviceCircle}>
                <Text style={styles.serviceCircleText}>{svc.blood}</Text>
              </View>
              <Text style={styles.serviceItemLabel}>{svc.title}</Text>
            </TouchableOpacity>
          ))}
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
            const isCritical = req.urgency?.toLowerCase() === 'critical';

            return (
              <TouchableOpacity
                key={req.id}
                style={[styles.requestCard, isCritical && styles.requestCardCritical]}
                onPress={() => router.push(`/request/${req.id}`)}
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
                        isCritical ? styles.urgencyCritical : styles.urgencyUrgent,
                      ]}
                    >
                      <Text
                        style={[
                          styles.urgencyPillText,
                          isCritical && { color: '#E11D48' },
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

                {/* Progress Units Bar */}
                <View style={styles.progressRow}>
                  <View style={styles.progressBarTrack}>
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width: `${Math.min(
                            100,
                            ((req.unitsCollected || 0) / (req.unitsNeeded || 1)) * 100
                          )}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.unitsCountText}>
                    <Text style={{ fontWeight: '800', color: '#111827' }}>
                      {req.unitsCollected || 0}
                    </Text>
                    /{req.unitsNeeded} units
                  </Text>
                </View>

                {/* Card Footer Row */}
                <View style={styles.cardFooterRow}>
                  <View style={styles.footerMetaCol}>
                    <Text style={styles.distanceText}>📍 {req.distanceKm || req.distance || 'Nearby'}</Text>
                    <Text style={styles.timeAgoText}>{req.timeAgo || 'Recently'}</Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.donateBtn, isPledged && styles.donateBtnDone]}
                    onPress={(e) => {
                      e.stopPropagation();
                      router.push(`/request/${req.id}`);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.donateBtnText, isPledged && styles.donateBtnTextDone]}>
                      {isPledged ? '✓ Pledged' : 'Respond Now'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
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
    backgroundColor: '#18060B',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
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
    backgroundColor: '#18060B',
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
    borderRadius: 12,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleCol: {
    justifyContent: 'center',
  },
  brandTitleText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  brandSubText: {
    fontSize: 11,
    color: '#D1B8BE',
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
    borderColor: '#18060B',
  },
  heroRubyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#260B12',
    borderRadius: 24,
    padding: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#3D131F',
    ...Platform.select({
      web: {
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
      },
    }),
  },
  heroLeftCol: {
    flex: 1,
    paddingRight: 12,
  },
  beaconBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#140509',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginBottom: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: '#2F0F17',
  },
  beaconDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  beaconBadgePillText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  bannerHeadline: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 27,
  },
  bannerSubtext: {
    color: '#D4BAC1',
    fontSize: 12,
    fontWeight: '400',
    marginTop: 6,
    lineHeight: 16,
  },
  heroRightArt: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodDropBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: '#6B1B2A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: '#882236',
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
    fontWeight: '900',
    color: '#FFFFFF',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E11D48',
  },
  servicesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  serviceItem: {
    alignItems: 'center',
    flex: 1,
  },
  serviceCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  serviceCircleText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  serviceItemLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D1B8BE',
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
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
  },
  filterPillActive: {
    backgroundColor: '#6B1B2A',
    borderColor: '#882236',
  },
  filterPillActiveCritical: {
    backgroundColor: '#4A121F',
    borderColor: '#E11D48',
  },
  filterPillActiveUrgent: {
    backgroundColor: '#3B1E08',
    borderColor: '#F59E0B',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  filterPillTextActiveCritical: {
    color: '#FFFFFF',
  },
  filterPillTextActiveUrgent: {
    color: '#FFFFFF',
  },
  cardsStack: {
    gap: 12,
    marginTop: 4,
  },
  requestCard: {
    backgroundColor: '#230B12',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  requestCardCritical: {
    borderColor: '#882236',
    backgroundColor: '#2A0E17',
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
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hospitalText: {
    fontSize: 12,
    color: '#D1B8BE',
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
    backgroundColor: '#4A121F',
  },
  urgencyUrgent: {
    backgroundColor: '#3B1E08',
  },
  urgencyPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#F59E0B',
    letterSpacing: 0.5,
  },
  bloodTypeBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodTypeBadgeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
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
    backgroundColor: '#38121D',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#E11D48',
    borderRadius: 3,
  },
  unitsCountText: {
    fontSize: 11,
    color: '#D1B8BE',
    fontWeight: '600',
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#38121D',
  },
  footerMetaCol: {
    gap: 2,
  },
  distanceText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  timeAgoText: {
    fontSize: 10.5,
    color: '#9C7D85',
    fontWeight: '500',
  },
  donateBtn: {
    backgroundColor: '#E11D48',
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
    fontWeight: '800',
  },
  donateBtnTextDone: {
    color: '#FFFFFF',
  },
  fabButton: {
    position: 'absolute',
    bottom: 90,
    right: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
      },
    }),
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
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
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  notificationsCard: {
    backgroundColor: '#20080F',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: '#38121D',
    padding: 22,
    maxHeight: '80%',
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 -10px 30px rgba(0, 0, 0, 0.6)',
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
    color: '#FFFFFF',
  },
  notifSub: {
    fontSize: 12,
    color: '#D1B8BE',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2C0B14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    color: '#E11D48',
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
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#38121D',
    alignItems: 'flex-start',
  },
  notifDotCritical: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E11D48',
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
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  notifItemBody: {
    fontSize: 12.5,
    color: '#D1B8BE',
    marginTop: 2,
    lineHeight: 16,
  },
  notifTime: {
    fontSize: 10.5,
    color: '#9C7D85',
    marginTop: 4,
  },
  dismissBtn: {
    backgroundColor: '#6B1B2A',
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
