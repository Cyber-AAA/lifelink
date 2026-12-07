import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  SafeAreaView,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../constants/Colors';
import { requestService } from '../../services/api';

const { width } = Dimensions.get('window');

interface BloodRequestItem {
  id: string;
  patientName: string;
  hospitalName: string;
  bloodGroup: string;
  unitsNeeded: number;
  unitsFulfilled?: number;
  urgency: 'critical' | 'urgent' | 'normal';
  distanceKm?: number;
  timeAgo?: string;
  status?: string;
}

const FALLBACK_FEED: BloodRequestItem[] = [
  {
    id: 'req_001',
    patientName: 'Sarah Jenkins',
    hospitalName: 'Mayo Emergency Trauma Center',
    bloodGroup: 'B+',
    unitsNeeded: 3,
    unitsFulfilled: 1,
    urgency: 'critical',
    distanceKm: 1.4,
    timeAgo: '4m ago',
    status: 'open',
  },
  {
    id: 'req_002',
    patientName: 'David Chen',
    hospitalName: 'Services Hospital Pediatric Unit',
    bloodGroup: 'O-',
    unitsNeeded: 2,
    unitsFulfilled: 0,
    urgency: 'critical',
    distanceKm: 2.8,
    timeAgo: '12m ago',
    status: 'open',
  },
  {
    id: 'req_003',
    patientName: 'Ayesha Malik',
    hospitalName: 'Jinnah Hospital Surgical Ward',
    bloodGroup: 'A+',
    unitsNeeded: 4,
    unitsFulfilled: 2,
    urgency: 'urgent',
    distanceKm: 4.1,
    timeAgo: '28m ago',
    status: 'matching',
  },
];

export default function FeedScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<BloodRequestItem[]>(FALLBACK_FEED);
  const [filter, setFilter] = useState<'all' | 'critical' | 'urgent'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatTimeAgo = (iso?: string): string => {
    if (!iso) return 'Just now';
    const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  };

  const fetchFeed = useCallback(async () => {
    try {
      const res = await requestService.getRequests();
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map((r: any, idx: number) => {
          const needed = r.unitsNeeded || 1;
          const fulfilled =
            r.status === 'fulfilled' ? needed : r.status === 'partially_fulfilled' ? Math.min(1, needed) : 0;
          return {
            id: r.id || `req_${idx}`,
            patientName: r.patientName || 'Emergency Patient',
            hospitalName: r.hospitalName || r.locationName || 'Regional Hospital Center',
            bloodGroup: r.bloodGroup || 'O+',
            unitsNeeded: needed,
            unitsFulfilled: fulfilled,
            urgency: r.urgency === 'critical' ? 'critical' : r.urgency === 'urgent' ? 'urgent' : 'normal',
            distanceKm: typeof r.distanceKm === 'number' ? Number(r.distanceKm.toFixed(1)) : 1.4 + idx * 0.9,
            timeAgo: formatTimeAgo(r.createdAt),
            status: r.status || 'open',
          };
        });
        setRequests(mapped);
      }
    } catch {
      // Keep fallbacks
    }
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchFeed();
    setRefreshing(false);
  };

  const filteredRequests = requests.filter((r) => {
    if (filter === 'all') return true;
    return r.urgency === filter;
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* ── 1. Sticky Top App Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoEmoji}>🩸</Text>
          </View>
          <View>
            <Text style={styles.headerBrand}>LifeLink</Text>
            <View style={styles.radarPill}>
              <View style={styles.radarDot} />
              <Text style={styles.radarText}>LIVE RADAR</Text>
            </View>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => router.push('/request/new')}
            activeOpacity={0.8}
          >
            <Text style={styles.bellIcon}>🔔</Text>
            <View style={styles.unreadDot} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#8C0014', '#4A0008']}
              style={styles.avatarGradient}
            >
              <Text style={styles.avatarText}>AK</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* ── 2. Hero Urgent Dispatch Card (Shiny Deep Crimson) ── */}
        <View style={styles.heroOuter}>
          <LinearGradient
            colors={['#7A0010', '#5C000C', '#3B0007']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            {/* Top specular highlight line for glass reflection */}
            <View style={styles.specularLine} />

            {/* Ambient glowing sheen circle */}
            <View style={styles.ambientSheen} />

            {/* Header pill */}
            <View style={styles.liveDispatchBadge}>
              <View style={styles.pulseDot} />
              <Text style={styles.liveDispatchText}>LIVE EMERGENCY DISPATCH</Text>
            </View>

            <View style={styles.heroContentRow}>
              <View style={styles.heroTextCol}>
                <Text style={styles.heroTitle}>Urgent Blood Matching Network</Text>
                <Text style={styles.heroSubtitle}>
                  15 minutes is all that's needed to save someone's life.
                </Text>
              </View>

              {/* 3D-styled glossy ruby blood drop icon tile */}
              <LinearGradient
                colors={['#990014', '#59000C']}
                style={styles.glossyDropTile}
              >
                <View style={styles.dropSheen} />
                <Text style={styles.dropEmoji}>🩸</Text>
              </LinearGradient>
            </View>
          </LinearGradient>
        </View>

        {/* ── 3. Services Quick-Access Row ── */}
        <View style={styles.servicesRow}>
          <TouchableOpacity
            style={styles.servicePill}
            onPress={() => router.push('/(tabs)/donors')}
            activeOpacity={0.85}
          >
            <View style={styles.serviceIconWrap}>
              <Text style={styles.serviceEmoji}>🩸</Text>
            </View>
            <Text style={styles.serviceTitle}>Donate</Text>
            <Text style={styles.serviceSub}>O- Universal</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.servicePill}
            onPress={() => router.push('/request/new')}
            activeOpacity={0.85}
          >
            <View style={styles.serviceIconWrap}>
              <Text style={styles.serviceEmoji}>⚡</Text>
            </View>
            <Text style={styles.serviceTitle}>Request</Text>
            <Text style={styles.serviceSub}>All Types</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.servicePill, styles.serviceEmergency]}
            onPress={() => router.push('/request/new')}
            activeOpacity={0.85}
          >
            <View style={[styles.serviceIconWrap, styles.iconEmergency]}>
              <Text style={styles.serviceEmoji}>🚨</Text>
            </View>
            <Text style={[styles.serviceTitle, styles.titleEmergency]}>SOS</Text>
            <Text style={styles.serviceSub}>Emergency</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.servicePill}
            onPress={() => router.push('/(tabs)/hospitals')}
            activeOpacity={0.85}
          >
            <View style={styles.serviceIconWrap}>
              <Text style={styles.serviceEmoji}>🏥</Text>
            </View>
            <Text style={styles.serviceTitle}>Blood Bank</Text>
            <Text style={styles.serviceSub}>Live Stock</Text>
          </TouchableOpacity>
        </View>

        {/* ── 4. Filter Row & Live Feed ── */}
        <View style={styles.feedHeaderRow}>
          <View>
            <Text style={styles.feedSectionTitle}>Emergency Feed</Text>
            <Text style={styles.feedSectionSub}>Active real-time hospital broadcasts</Text>
          </View>

          {/* Filter Pills */}
          <View style={styles.filterGroup}>
            <TouchableOpacity
              style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}
              onPress={() => setFilter('all')}
            >
              <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
                All ({requests.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, filter === 'critical' && styles.filterPillActive]}
              onPress={() => setFilter('critical')}
            >
              <Text style={[styles.filterText, filter === 'critical' && styles.filterTextActive]}>
                Critical 🚨
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, filter === 'urgent' && styles.filterPillActive]}
              onPress={() => setFilter('urgent')}
            >
              <Text style={[styles.filterText, filter === 'urgent' && styles.filterTextActive]}>
                Urgent ⚡
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Request Cards Feed */}
        <View style={styles.feedList}>
          {filteredRequests.map((item) => {
            const isCrit = item.urgency === 'critical';
            const progress = (item.unitsFulfilled || 0) / (item.unitsNeeded || 1);

            return (
              <View key={item.id} style={styles.card}>
                {/* Top Specular Inner Rim */}
                <View style={styles.cardSpecularTop} />

                {/* Card Header Row */}
                <View style={styles.cardHeader}>
                  <View style={styles.patientBlock}>
                    <Text style={styles.patientName}>{item.patientName}</Text>
                    <Text style={styles.hospitalText}>🏥 {item.hospitalName}</Text>
                  </View>

                  <View style={styles.badgeCol}>
                    <View style={[styles.urgencyBadge, isCrit ? styles.badgeCrit : styles.badgeUrg]}>
                      <Text style={[styles.urgencyBadgeText, isCrit ? styles.textCrit : styles.textUrg]}>
                        {isCrit ? 'CRITICAL' : 'URGENT'}
                      </Text>
                    </View>
                    <Text style={styles.timeText}>{item.timeAgo || 'Just now'}</Text>
                  </View>
                </View>

                {/* Blood Group & Progress Row */}
                <View style={styles.cardMiddle}>
                  {/* Glossy Ruby Blood Badge */}
                  <LinearGradient
                    colors={['#8C0014', '#59000C']}
                    style={styles.rubyBloodBadge}
                  >
                    <View style={styles.bloodSheen} />
                    <Text style={styles.rubyBloodText}>{item.bloodGroup}</Text>
                  </LinearGradient>

                  {/* Unit Progress Bar */}
                  <View style={styles.progressCol}>
                    <View style={styles.progressLabelRow}>
                      <Text style={styles.progressLabel}>Fulfilled Units</Text>
                      <Text style={styles.progressValues}>
                        {item.unitsFulfilled || 0}/{item.unitsNeeded} units
                      </Text>
                    </View>
                    <View style={styles.progressBarBg}>
                      <LinearGradient
                        colors={['#8C0014', '#DC2626']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.progressBarFill, { width: `${Math.max(15, progress * 100)}%` }]}
                      />
                    </View>
                  </View>
                </View>

                {/* Proximity & Action Row */}
                <View style={styles.cardBottom}>
                  <View style={styles.distanceBadge}>
                    <Text style={styles.distanceText}>📍 {item.distanceKm || 1.4} km away</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.respondBtnOuter}
                    activeOpacity={0.85}
                    onPress={() => router.push(`/request/${item.id}`)}
                  >
                    <LinearGradient
                      colors={['#8C0014', '#60000D']}
                      style={styles.respondBtnGradient}
                    >
                      {/* Top specular highlight sheen */}
                      <View style={styles.btnSpecularTop} />
                      <Text style={styles.respondBtnText}>Respond Now →</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>

      {/* ── 5. Floating Urgent Action Button (+ Request Blood) ── */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push('/request/new')}
          style={styles.fabOuter}
        >
          <LinearGradient
            colors={['#8C0014', '#4A0008']}
            style={styles.fabGradient}
          >
            <View style={styles.fabSpecular} />
            <Text style={styles.fabIcon}>+</Text>
            <Text style={styles.fabText}>Request Blood</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 24 : 12,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(122, 0, 16, 0.08)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF5F5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.12)',
  },
  logoEmoji: {
    fontSize: 20,
  },
  headerBrand: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  radarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  radarDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  radarText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.08)',
    position: 'relative',
  },
  bellIcon: {
    fontSize: 18,
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#990014',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  avatarBtn: {
    borderRadius: 20,
  },
  avatarGradient: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    gap: 18,
  },
  heroOuter: {
    shadowColor: '#800012',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 8,
  },
  heroCard: {
    borderRadius: 24,
    padding: 22,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  specularLine: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  ambientSheen: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  liveDispatchBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: 14,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  liveDispatchText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  heroContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  heroTextCol: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  heroSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 6,
    lineHeight: 17,
  },
  glossyDropTile: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    position: 'relative',
    overflow: 'hidden',
  },
  dropSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  dropEmoji: {
    fontSize: 28,
  },
  servicesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  servicePill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.08)',
    shadowColor: 'rgba(122, 0, 16, 0.06)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 2,
  },
  serviceEmergency: {
    borderColor: 'rgba(153, 0, 20, 0.25)',
    backgroundColor: '#FFF5F5',
  },
  serviceIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  iconEmergency: {
    backgroundColor: '#FEE2E2',
  },
  serviceEmoji: {
    fontSize: 18,
  },
  serviceTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  titleEmergency: {
    color: '#990014',
  },
  serviceSub: {
    fontSize: 10,
    color: '#718096',
    marginTop: 2,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
  },
  feedSectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1A1A1A',
    letterSpacing: -0.3,
  },
  feedSectionSub: {
    fontSize: 12,
    color: '#718096',
    marginTop: 2,
  },
  filterGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.08)',
  },
  filterPillActive: {
    backgroundColor: '#7A0010',
    borderColor: '#7A0010',
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4A5568',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  feedList: {
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.08)',
    shadowColor: 'rgba(122, 0, 16, 0.07)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  cardSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  patientBlock: {
    flex: 1,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  hospitalText: {
    fontSize: 12,
    color: '#4A5568',
    marginTop: 3,
  },
  badgeCol: {
    alignItems: 'flex-end',
  },
  urgencyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeCrit: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  badgeUrg: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  urgencyBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  textCrit: {
    color: '#990014',
  },
  textUrg: {
    color: '#D97706',
  },
  timeText: {
    fontSize: 10,
    color: '#A0AEC0',
    marginTop: 4,
  },
  cardMiddle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 14,
    backgroundColor: '#FAFAFA',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.04)',
  },
  rubyBloodBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  bloodSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  rubyBloodText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  progressCol: {
    flex: 1,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#718096',
  },
  progressValues: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  progressBarBg: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  distanceBadge: {
    backgroundColor: '#FFF5F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(122, 0, 16, 0.08)',
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7A0010',
  },
  respondBtnOuter: {
    borderRadius: 20,
    shadowColor: '#800012',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  respondBtnGradient: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  btnSpecularTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  respondBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
  },
  fabOuter: {
    shadowColor: '#800012',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 6,
  },
  fabGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    position: 'relative',
    overflow: 'hidden',
  },
  fabSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  fabIcon: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  fabText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});
