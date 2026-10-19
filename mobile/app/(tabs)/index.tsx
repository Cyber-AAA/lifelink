import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/Colors';
import { requestService } from '../../services/api';

/* ─── Fallback Sample Data ─── */
const FALLBACK_REQUESTS = [
  {
    id: 'req_001',
    patientName: 'Sarah Jenkins',
    bloodGroup: 'B+',
    hospitalName: 'City General Hospital',
    urgency: 'critical',
    unitsNeeded: 2,
    locationName: 'Trauma Surgery OR-3',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'req_002',
    patientName: 'David Chen',
    bloodGroup: 'O-',
    hospitalName: 'Metropolitan Health Center',
    urgency: 'urgent',
    unitsNeeded: 1,
    locationName: 'Pediatric Care Unit',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'req_003',
    patientName: 'Zainab Bibi',
    bloodGroup: 'A+',
    hospitalName: null,
    locationName: 'Al-Shifa Community Clinic',
    urgency: 'normal',
    unitsNeeded: 1,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

type UrgencyLevel = 'all' | 'critical' | 'urgent';

export default function EmergencyFeedScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>(FALLBACK_REQUESTS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedUrgency, setSelectedUrgency] = useState<UrgencyLevel>('all');

  const fetchRequests = useCallback(async () => {
    try {
      const res = await requestService.getRequests();
      if (res?.data && res.data.length > 0) {
        setRequests(res.data);
      }
    } catch (_err) {
      // Offline fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRequests();
  };

  const filteredRequests = requests.filter((r) => {
    if (selectedUrgency === 'all') return true;
    return r.urgency === selectedUrgency;
  });

  const criticalCount = requests.filter((r) => r.urgency === 'critical').length;

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Top Header ── */}
      <View style={styles.topHeader}>
        <View>
          <View style={styles.brandRow}>
            <Text style={styles.brandIcon}>🩸</Text>
            <Text style={styles.brandTitle}>LifeLink</Text>
          </View>
          <Text style={styles.brandSub}>Real-Time Emergency Blood Network</Text>
        </View>

        <TouchableOpacity
          style={styles.newRequestBtn}
          activeOpacity={0.85}
          onPress={() => router.push('/request/new')}
        >
          <Text style={styles.newRequestBtnText}>+ Request</Text>
        </TouchableOpacity>
      </View>

      {/* ── Emergency Siren Banner ── */}
      {criticalCount > 0 && (
        <View style={styles.sirenBanner}>
          <Text style={styles.sirenIcon}>🚨</Text>
          <View style={styles.sirenTextWrap}>
            <Text style={styles.sirenTitle}>
              {criticalCount} Critical Emergenc{criticalCount === 1 ? 'y' : 'ies'} Nearby
            </Text>
            <Text style={styles.sirenSub}>Immediate donor response required</Text>
          </View>
        </View>
      )}

      {/* ── Filter Pills ── */}
      <View style={styles.filterRow}>
        {(['all', 'critical', 'urgent'] as UrgencyLevel[]).map((tab) => {
          const active = selectedUrgency === tab;
          const label =
            tab === 'all'
              ? `All (${requests.length})`
              : tab === 'critical'
              ? 'Critical 🚨'
              : 'Urgent ⚡';
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setSelectedUrgency(tab)}
            >
              <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Requests List ── */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Locating blood emergencies…</Text>
        </View>
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          renderItem={({ item }) => {
            const isCritical = item.urgency === 'critical';
            const urgencyBg = isCritical ? Colors.urgentBg : Colors.moderateBg;
            const urgencyColor = isCritical ? Colors.urgentText : Colors.moderateText;
            const hospitalDisplay = item.hospitalName || item.locationName || 'Medical Facility';

            return (
              <View style={styles.card}>
                {/* Card Top: Blood Badge & Urgency Pill */}
                <View style={styles.cardHeader}>
                  <View style={styles.bloodBadge}>
                    <Text style={styles.bloodBadgeText}>{item.bloodGroup}</Text>
                  </View>

                  <View style={[styles.urgencyBadge, { backgroundColor: urgencyBg }]}>
                    <Text style={[styles.urgencyText, { color: urgencyColor }]}>
                      {item.urgency?.toUpperCase()} • {item.unitsNeeded} UNIT{item.unitsNeeded > 1 ? 'S' : ''}
                    </Text>
                  </View>
                </View>

                {/* Patient & Location */}
                <Text style={styles.patientName}>{item.patientName}</Text>
                <Text style={styles.locationText}>🏥  {hospitalDisplay}</Text>
                {item.notes ? (
                  <Text style={styles.notesText} numberOfLines={2}>
                    “{item.notes}”
                  </Text>
                ) : null}

                {/* Card Footer Actions */}
                <View style={styles.cardFooter}>
                  <Text style={styles.metaTime}>
                    Status: <Text style={styles.statusOpen}>Active</Text>
                  </Text>

                  <TouchableOpacity
                    style={styles.donateBtn}
                    activeOpacity={0.85}
                    onPress={() => router.push(`/request/${item.id}`)}
                  >
                    <Text style={styles.donateBtnText}>View Details →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>✅</Text>
              <Text style={styles.emptyTitle}>No active requests found</Text>
              <Text style={styles.emptySub}>All regional requests are currently fulfilled!</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandIcon: {
    fontSize: 20,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  brandSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  newRequestBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  newRequestBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  sirenBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.urgentBg,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 10,
  },
  sirenIcon: {
    fontSize: 22,
  },
  sirenTextWrap: {
    flex: 1,
  },
  sirenTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.urgentText,
  },
  sirenSub: {
    fontSize: 11,
    color: Colors.urgentText,
    opacity: 0.85,
    marginTop: 1,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  bloodBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  bloodBadgeText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 15,
    letterSpacing: 0.5,
  },
  urgencyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  urgencyText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  patientName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 3,
  },
  locationText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  notesText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metaTime: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  statusOpen: {
    fontWeight: '700',
    color: Colors.primary,
  },
  donateBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  donateBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
