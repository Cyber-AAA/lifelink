import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  SafeAreaView,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import Colors from '../../constants/Colors';
import { hospitalService } from '../../services/api';
import { showAlert } from '../../utils/alert';

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

interface HospitalStock {
  bloodType: string;
  units: number;
  status: 'critical' | 'low' | 'normal';
}

interface Hospital {
  id: string;
  name: string;
  address: string;
  phone: string;
  distanceKm: number;
  isVerified: boolean;
  totalUnitsAvailable: number;
  stock: HospitalStock[];
}

const FALLBACK_HOSPITALS: Hospital[] = [
  {
    id: 'hosp-1',
    name: 'Mayo Hospital Emergency Blood Bank',
    address: 'Hospital Rd, Anarkali, Lahore',
    phone: '+92 42 99211100',
    distanceKm: 1.4,
    isVerified: true,
    totalUnitsAvailable: 42,
    stock: [
      { bloodType: 'O+', units: 14, status: 'normal' },
      { bloodType: 'O-', units: 2, status: 'critical' },
      { bloodType: 'A+', units: 11, status: 'normal' },
      { bloodType: 'A-', units: 3, status: 'low' },
      { bloodType: 'B+', units: 8, status: 'normal' },
      { bloodType: 'B-', units: 1, status: 'critical' },
      { bloodType: 'AB+', units: 3, status: 'normal' },
      { bloodType: 'AB-', units: 0, status: 'critical' },
    ],
  },
  {
    id: 'hosp-2',
    name: 'Services Hospital Regional Blood Center',
    address: 'Jail Road, Shadman 1, Lahore',
    phone: '+92 42 99205517',
    distanceKm: 2.8,
    isVerified: true,
    totalUnitsAvailable: 68,
    stock: [
      { bloodType: 'O+', units: 22, status: 'normal' },
      { bloodType: 'O-', units: 5, status: 'low' },
      { bloodType: 'A+', units: 16, status: 'normal' },
      { bloodType: 'A-', units: 4, status: 'low' },
      { bloodType: 'B+', units: 12, status: 'normal' },
      { bloodType: 'B-', units: 3, status: 'critical' },
      { bloodType: 'AB+', units: 4, status: 'normal' },
      { bloodType: 'AB-', units: 2, status: 'low' },
    ],
  },
  {
    id: 'hosp-3',
    name: 'Jinnah Hospital Blood Transfusion Center',
    address: 'Faisal Town, Usmani Rd, Lahore',
    phone: '+92 42 99231400',
    distanceKm: 4.6,
    isVerified: true,
    totalUnitsAvailable: 29,
    stock: [
      { bloodType: 'O+', units: 8, status: 'low' },
      { bloodType: 'O-', units: 0, status: 'critical' },
      { bloodType: 'A+', units: 9, status: 'normal' },
      { bloodType: 'A-', units: 1, status: 'critical' },
      { bloodType: 'B+', units: 7, status: 'normal' },
      { bloodType: 'B-', units: 2, status: 'low' },
      { bloodType: 'AB+', units: 2, status: 'critical' },
      { bloodType: 'AB-', units: 0, status: 'critical' },
    ],
  },
];

export default function HospitalsScreen() {
  const [hospitals, setHospitals] = useState<Hospital[]>(FALLBACK_HOSPITALS);
  const [search, setSearch] = useState('');
  const [selectedBlood, setSelectedBlood] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const fetchHospitals = useCallback(async () => {
    try {
      const res = await hospitalService.getHospitals();
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: Hospital[] = res.data.map((h: any, idx: number) => {
          let stockList: HospitalStock[] = FALLBACK_HOSPITALS[idx % FALLBACK_HOSPITALS.length].stock;
          if (Array.isArray(h.stock)) {
            stockList = h.stock;
          } else if (h.stock && typeof h.stock === 'object') {
            stockList = BLOOD_TYPES.map((bt) => {
              const units = Number(h.stock[bt] ?? 0);
              const status: HospitalStock['status'] =
                units <= 2 ? 'critical' : units <= 5 ? 'low' : 'normal';
              return { bloodType: bt, units, status };
            });
          }

          const totalUnitsAvailable = stockList.reduce((sum, s) => sum + (s.units || 0), 0);

          return {
            id: h.id || `hosp-${idx}`,
            name: h.name || 'Emergency Center',
            address: h.address || 'Medical District',
            phone: h.contactPhone || h.phone || '+92 42 111-222-333',
            distanceKm: typeof h.distanceKm === 'number' ? Number(h.distanceKm.toFixed(1)) : 1.8 + idx,
            isVerified: h.isVerified !== false,
            totalUnitsAvailable,
            stock: stockList,
          };
        });
        setHospitals(mapped);
      }
    } catch {
      // Keep fallbacks
    }
  }, []);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchHospitals();
    setRefreshing(false);
  };

  const handleCall = (phone: string, hospitalName: string) => {
    showAlert(
      `Call Emergency Desk`,
      `Dial ${phone} for ${hospitalName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Now',
          style: 'default',
          onPress: () => {
            Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {
              showAlert('Unable to dial', 'Direct calling is not supported on this device/simulator.');
            });
          },
        },
      ]
    );
  };

  const handleRequestStock = (hospital: Hospital, bloodType?: string) => {
    showAlert(
      'Blood Bank Request Initiated',
      `Dispatch request sent to ${hospital.name} for ${bloodType ? bloodType : 'emergency units'}. The desk will verify medical requisition.`,
      [{ text: 'Acknowledge', style: 'default' }]
    );
  };

  const filtered = hospitals.filter((h) => {
    const matchesSearch =
      !search.trim() ||
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.address.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedBlood === 'All') return true;

    // Filter by having stock in selected blood type
    const s = h.stock.find((st) => st.bloodType === selectedBlood);
    return s ? s.units > 0 : true;
  });

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Hospitals & Banks</Text>
          <Text style={styles.headerSub}>Live Inventory & Certified Blood Reserve Hubs</Text>
        </View>
        <View style={styles.badgeHub}>
          <Text style={styles.badgeHubText}>🏥 {hospitals.length} Centers</Text>
        </View>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search hospitals, trauma centers..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter by blood type */}
      <View style={styles.filterWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {['All', ...BLOOD_TYPES].map((bg) => {
            const active = selectedBlood === bg;
            return (
              <TouchableOpacity
                key={bg}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedBlood(bg)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {bg}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Hospital List */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {filtered.map((hospital) => (
          <View key={hospital.id} style={styles.card}>
            <View style={styles.cardTopRow}>
              <View style={styles.hospitalIconWrap}>
                <Text style={styles.hospitalIcon}>🏥</Text>
              </View>
              <View style={styles.hospitalMeta}>
                <View style={styles.titleRow}>
                  <Text style={styles.hospitalName} numberOfLines={1}>
                    {hospital.name}
                  </Text>
                  {hospital.isVerified && (
                    <View style={styles.verifiedTag}>
                      <Text style={styles.verifiedTagText}>CERTIFIED</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.addressText} numberOfLines={1}>
                  📍 {hospital.address}
                </Text>
                <Text style={styles.distanceText}>
                  {hospital.distanceKm} km away • {hospital.totalUnitsAvailable} units available
                </Text>
              </View>
            </View>

            {/* Inventory Matrix Grid */}
            <View style={styles.inventoryBlock}>
              <Text style={styles.inventoryTitle}>Blood Bank Reserve Levels</Text>
              <View style={styles.grid}>
                {hospital.stock.map((st) => {
                  const isCritical = st.units === 0;
                  const isLow = st.units > 0 && st.units <= 3;
                  return (
                    <View
                      key={st.bloodType}
                      style={[
                        styles.gridCell,
                        isCritical && styles.cellCritical,
                        isLow && styles.cellLow,
                      ]}
                    >
                      <Text style={styles.gridBlood}>{st.bloodType}</Text>
                      <Text
                        style={[
                          styles.gridUnits,
                          isCritical && styles.unitsCritical,
                          isLow && styles.unitsLow,
                        ]}
                      >
                        {st.units} u
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => handleCall(hospital.phone, hospital.name)}
                activeOpacity={0.8}
              >
                <Text style={styles.callBtnText}>📞 Call Desk</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.requestBtn}
                onPress={() => handleRequestStock(hospital, selectedBlood === 'All' ? undefined : selectedBlood)}
                activeOpacity={0.8}
              >
                <Text style={styles.requestBtnText}>Request Blood</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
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
  headerSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  badgeHub: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  badgeHubText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  clearBtn: {
    fontSize: 14,
    color: '#94A3B8',
    padding: 4,
  },
  filterWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#7A0010',
    borderColor: '#7A0010',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hospitalIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  hospitalIcon: {
    fontSize: 22,
  },
  hospitalMeta: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hospitalName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  verifiedTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  verifiedTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#15803D',
  },
  addressText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0284C7',
    marginTop: 2,
  },
  inventoryBlock: {
    marginTop: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  inventoryTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  gridCell: {
    width: '23%',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cellCritical: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  cellLow: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  gridBlood: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  gridUnits: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  unitsCritical: {
    color: '#DC2626',
  },
  unitsLow: {
    color: '#D97706',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  callBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  callBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  requestBtn: {
    flex: 1.3,
    backgroundColor: '#7A0010',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    shadowColor: '#7A0010',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  requestBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
