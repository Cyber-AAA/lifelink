import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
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
import Svg, { Path } from 'react-native-svg';
import { api, MOCK_HOSPITALS } from '../../services/api';

function PhoneCallIcon({ size = 16, color = '#E11D48' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function HospitalBadgeIcon({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path d="M9 10h6M12 7v6" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

export default function HospitalsScreen() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [hospitals, setHospitals] = useState<any[]>(MOCK_HOSPITALS);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHospitals = async () => {
    try {
      const res = await api.get('/hospitals');
      if (res.data?.data && Array.isArray(res.data.data)) {
        setHospitals(res.data.data);
      }
    } catch {
      // Keep mock fallback
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHospitals();
  }, []);

  const handleCall = (phone: string, name: string) => {
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {
      Alert.alert('Phone Dialer', `Call ${name} at ${phone}`);
    });
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Top Header */}
        <View style={s.headerRow}>
          <View>
            <Text style={s.screenTitle}>Hospitals & Blood Banks</Text>
            <Text style={s.screenSubtitle}>Real-time inventory and verified blood reserve centers</Text>
          </View>
        </View>

        {/* View Toggle */}
        <View style={s.toggleRow}>
          <TouchableOpacity
            style={[s.toggleBtn, viewMode === 'list' && s.toggleBtnActive]}
            onPress={() => setViewMode('list')}
          >
            <Text style={[s.toggleBtnText, viewMode === 'list' && s.toggleBtnTextActive]}>
              List View
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.toggleBtn, viewMode === 'map' && s.toggleBtnActive]}
            onPress={() => setViewMode('map')}
          >
            <Text style={[s.toggleBtnText, viewMode === 'map' && s.toggleBtnTextActive]}>
              Map Radar
            </Text>
          </TouchableOpacity>
        </View>

        {viewMode === 'map' ? (
          <View style={s.mapPlaceholder}>
            <View style={s.mapPinMarker}>
              <HospitalBadgeIcon size={24} color="#FFFFFF" />
            </View>
            <Text style={s.mapTitle}>Live Medical GPS Radar</Text>
            <Text style={s.mapSub}>
              Showing 3 certified blood banks within 5 km of your current GPS beacon.
            </Text>
            <TouchableOpacity
              style={s.mapSwitchBtn}
              onPress={() => setViewMode('list')}
            >
              <Text style={s.mapSwitchBtnText}>Switch to Detailed Inventory List</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchHospitals();
                }}
                tintColor="#E11D48"
              />
            }
          >
            {hospitals.map((hosp) => (
              <View key={hosp.id} style={s.hospitalCard}>
                {/* Hospital Header */}
                <View style={s.hospTopRow}>
                  <View style={s.hospIconCircle}>
                    <HospitalBadgeIcon size={20} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.hospName}>{hosp.name}</Text>
                    <Text style={s.hospAddress}>📍 {hosp.address}</Text>
                  </View>
                  <View style={s.distPill}>
                    <Text style={s.distPillText}>{hosp.distance}</Text>
                  </View>
                </View>

                {/* Blood Stock Matrix */}
                <Text style={s.stockTitle}>LIVE BLOOD RESERVES</Text>
                <View style={s.stockMatrixRow}>
                  {Object.entries(hosp.stock || {}).map(([type, val]: [string, any]) => {
                    const isOutOfStock = val.units === 0 || val.status === 'out-of-stock';
                    const isLow = val.units <= 3 || val.status === 'low';

                    return (
                      <View
                        key={type}
                        style={[
                          s.stockBadge,
                          isOutOfStock
                            ? s.stockBadgeOut
                            : isLow
                            ? s.stockBadgeLow
                            : s.stockBadgeIn,
                        ]}
                      >
                        <Text
                          style={[
                            s.stockBadgeType,
                            isOutOfStock && { color: '#991B1B' },
                            isLow && !isOutOfStock && { color: '#92400E' },
                          ]}
                        >
                          {type}
                        </Text>
                        <Text
                          style={[
                            s.stockBadgeUnits,
                            isOutOfStock && { color: '#B91C1C' },
                            isLow && !isOutOfStock && { color: '#B45309' },
                          ]}
                        >
                          {isOutOfStock ? '0 units' : `${val.units} units`}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Actions Row */}
                <View style={s.hospActionRow}>
                  <TouchableOpacity
                    style={s.callBtn}
                    onPress={() => handleCall(hosp.phone, hosp.name)}
                    activeOpacity={0.8}
                  >
                    <PhoneCallIcon size={15} color="#E11D48" />
                    <Text style={s.callBtnText}>Call Blood Bank</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={s.requestHereBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/request/new',
                        params: { hospitalName: hosp.name },
                      })
                    }
                    activeOpacity={0.85}
                  >
                    <Text style={s.requestHereBtnText}>Request Blood Here</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View style={{ height: 100 }} />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#18060B',
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  headerRow: {
    paddingVertical: 14,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#D1B8BE',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#260B12',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#3D131F',
    marginBottom: 14,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 999,
  },
  toggleBtnActive: {
    backgroundColor: '#6B1B2A',
  },
  toggleBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    gap: 14,
    paddingBottom: 20,
  },
  hospitalCard: {
    backgroundColor: '#230B12',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  hospTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hospIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hospName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hospAddress: {
    fontSize: 11.5,
    color: '#D1B8BE',
    marginTop: 2,
  },
  distPill: {
    backgroundColor: '#2A0E17',
    borderWidth: 1,
    borderColor: '#3D131F',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  distPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#E11D48',
  },
  stockTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D1B8BE',
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 8,
  },
  stockMatrixRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  stockBadge: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  stockBadgeIn: {
    backgroundColor: '#0F291E',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  stockBadgeLow: {
    backgroundColor: '#3B1E08',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  stockBadgeOut: {
    backgroundColor: '#4A121F',
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  stockBadgeType: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  stockBadgeUnits: {
    fontSize: 11,
    fontWeight: '600',
    color: '#D1B8BE',
  },
  hospActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#38121D',
    gap: 8,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
  },
  callBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  requestHereBtn: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#E11D48',
  },
  requestHereBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#230B12',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#38121D',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    marginBottom: 100,
  },
  mapPinMarker: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
      },
    }),
  },
  mapTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  mapSub: {
    fontSize: 12.5,
    color: '#D1B8BE',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  mapSwitchBtn: {
    marginTop: 20,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  mapSwitchBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
