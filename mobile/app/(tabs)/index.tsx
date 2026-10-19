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
            tintColor="#B91C1C"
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
              Urgent Blood{'\n'}
              <Text style={{ fontWeight: '900' }}>Matching</Text> Network
            </Text>

            <Text style={styles.bannerSubtext}>
              15 minutes is all that needed to save someone life.
            </Text>
          </View>

          <View style={styles.heroRightArt}>
            <View style={styles.bloodDropBadge}>
              <BloodDropVectorGraphic size={30} />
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
              onPress={() => router.push(svc.route as any)}
              activeOpacity={0.8}
            >
              <View style={styles.serviceCircle}>
                {SERVICE_ICONS[svc.title]?.({ size: 26, color: '#B91C1C' })}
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
                          isCritical && { color: '#B91C1C' },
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
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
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
  heroRubyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#B91C1C',
    borderRadius: 24,
    padding: 20,
    marginTop: 8,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(185, 28, 28, 0.25)',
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
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
    gap: 5,
  },
  beaconDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  beaconBadgePillText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  bannerHeadline: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 24,
  },
  bannerSubtext: {
    color: '#FCE7E7',
    fontSize: 11,
    fontWeight: '400',
    marginTop: 6,
    lineHeight: 15,
  },
  heroRightArt: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodDropBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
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
    color: '#111827',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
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
    fontWeight: '700',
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
    fontSize: 15.5,
    fontWeight: '800',
    color: '#111827',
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
    fontWeight: '800',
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
    backgroundColor: '#111827',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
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
