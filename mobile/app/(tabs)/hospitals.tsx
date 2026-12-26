import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { hospitalService, MOCK_HOSPITALS } from '../../services/api';

const BLOOD_TYPES = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

function normalizeHospitalStock(rawStock: any): Record<string, { units: number; status: string }> {
  const result: Record<string, { units: number; status: string }> = {};
  if (Array.isArray(rawStock)) {
    rawStock.forEach((entry: any) => {
      const bt = entry.bloodType || entry.bloodGroup;
      const units = Number(entry.units ?? 0);
      if (bt) {
        result[bt] = {
          units,
          status: units === 0 ? 'out-of-stock' : units <= 3 ? 'low' : 'in-stock',
        };
      }
    });
    return result;
  }
  if (rawStock && typeof rawStock === 'object') {
    Object.entries(rawStock).forEach(([bt, val]: [string, any]) => {
      const units = typeof val === 'number' ? val : Number(val?.units ?? 0);
      result[bt] = {
        units,
        status:
          (typeof val === 'object' && val?.status) ||
          (units === 0 ? 'out-of-stock' : units <= 3 ? 'low' : 'in-stock'),
      };
    });
    if (Object.keys(result).length > 0) return result;
  }
  BLOOD_TYPES.forEach((bt) => {
    result[bt] = { units: 0, status: 'out-of-stock' };
  });
  return result;
}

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

function PhoneCallIcon({ size = 16, color = '#B91C1C' }: { size?: number; color?: string }) {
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
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');
  const [hospitals, setHospitals] = useState<any[]>(MOCK_HOSPITALS);
  const [selectedHospital, setSelectedHospital] = useState<any>(MOCK_HOSPITALS[0]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHospitals = async () => {
    try {
      const res = await hospitalService.getHospitals();
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map((h: any, idx: number) => {
          const normalizedStock = normalizeHospitalStock(h.stock || h.inventory);
          const totalUnitsAvailable = Object.values(normalizedStock).reduce(
            (sum, s) => sum + (s.units || 0),
            0
          );
          return {
            ...h,
            id: h.id || `hosp-${idx}`,
            name: h.name || 'Emergency Center',
            address: h.address || 'Medical District',
            phone: h.contactPhone || h.phone || '+92 42 111-222-333',
            distance:
              typeof h.distanceKm === 'number'
                ? `${h.distanceKm.toFixed(1)} km away`
                : h.distance || `${(1.8 + idx).toFixed(1)} km away`,
            isVerified: h.isVerified !== false,
            totalUnitsAvailable,
            radarX: h.radarX || (idx === 0 ? 120 : idx === 1 ? 230 : 90),
            radarY: h.radarY || (idx === 0 ? 80 : idx === 1 ? 130 : 190),
            stock: normalizedStock,
          };
        });
        setHospitals(mapped);
        setSelectedHospital(mapped[0]);
      }
    } catch {
      // Keep mock fallback
    } finally {
      setRefreshing(false);
    }
  };

  // ─── Dual Staggered Pulse Waves & 360° Rotating Radar Sweep ───
  const radarWave1 = useRef(new Animated.Value(0)).current;
  const radarWave2 = useRef(new Animated.Value(0)).current;
  const radarSweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchHospitals();

    // Primary expanding wave
    Animated.loop(
      Animated.timing(radarWave1, {
        toValue: 1,
        duration: 2600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      })
    ).start();

    // Secondary staggered expanding wave
    const wave2Timer = setTimeout(() => {
      Animated.loop(
        Animated.timing(radarWave2, {
          toValue: 1,
          duration: 2600,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        })
      ).start();
    }, 1300);

    // Continuous 360° rotating radar sweep beam
    Animated.loop(
      Animated.timing(radarSweep, {
        toValue: 1,
        duration: 3400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    return () => clearTimeout(wave2Timer);
  }, []);

  const handleCall = (phone: string, name: string) => {
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {
      Alert.alert('Phone Dialer', `Call ${name} at ${phone}`);
    });
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.container}>
        {/* Top Header */}
        <View style={s.headerRow}>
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
              <Text style={s.screenTitle}>
                Life<Text style={{ color: '#B91C1C' }}>Link</Text>
              </Text>
              <Text style={s.screenSubtitle}>Hospitals & Blood Banks Radar</Text>
            </View>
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
          <View style={s.radarContainer}>
            {/* Radar Header Info Badge */}
            <View style={s.radarHeaderBadge}>
              <View style={s.radarLiveDot} />
              <Text style={s.radarHeaderText}>
                GPS BEACON ACTIVE • {hospitals.length} BLOOD CENTERS DETECTED
              </Text>
            </View>

            {/* Radar Circular Grid Display */}
            <View style={s.radarScreen}>
              {/* Animated Radar Scanning Ripple 1 */}
              <Animated.View
                pointerEvents="none"
                style={[
                  s.radarPulseWave,
                  {
                    transform: [
                      {
                        scale: radarWave1.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.2, 2.8],
                        }),
                      },
                    ],
                    opacity: radarWave1.interpolate({
                      inputRange: [0, 0.6, 1],
                      outputRange: [0.8, 0.25, 0],
                    }),
                  },
                ]}
              />

              {/* Animated Radar Scanning Ripple 2 (Staggered) */}
              <Animated.View
                pointerEvents="none"
                style={[
                  s.radarPulseWave,
                  {
                    transform: [
                      {
                        scale: radarWave2.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.2, 2.8],
                        }),
                      },
                    ],
                    opacity: radarWave2.interpolate({
                      inputRange: [0, 0.6, 1],
                      outputRange: [0.8, 0.25, 0],
                    }),
                  },
                ]}
              />

              {/* 360° Rotating Radar Sweep Arm */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: 270,
                  height: 270,
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [
                    {
                      rotate: radarSweep.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }),
                    },
                  ],
                }}
              >
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    width: 2.5,
                    height: 135,
                    backgroundColor: '#EF4444',
                    opacity: 0.9,
                    ...Platform.select({
                      web: {
                        boxShadow: '0 0 12px #EF4444, -14px 0 20px rgba(239, 68, 68, 0.45)',
                      },
                      default: {
                        shadowColor: '#EF4444',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.9,
                        shadowRadius: 8,
                        elevation: 5,
                      },
                    }),
                  }}
                />
              </Animated.View>

              {/* Radar concentric circles */}
              <View style={s.radarRing1} />
              <View style={s.radarRing2} />
              <View style={s.radarRing3} />
              {/* Crosshairs */}
              <View style={s.radarCrosshairH} />
              <View style={s.radarCrosshairV} />

              {/* User Center Pulse Location */}
              <View style={s.userBeaconPulse}>
                <View style={s.userBeaconDot} />
              </View>
              <Text style={s.userBeaconLabel}>You (Current GPS)</Text>

              {/* Hospital Interactive Radar Pins */}
              {hospitals.map((hosp, idx) => {
                const isSelected = selectedHospital?.id === hosp.id;
                // Pin layout coordinates relative to radar screen
                const posX = hosp.radarX || (idx === 0 ? 120 : idx === 1 ? 230 : 90);
                const posY = hosp.radarY || (idx === 0 ? 80 : idx === 1 ? 130 : 190);

                return (
                  <TouchableOpacity
                    key={hosp.id}
                    style={[
                      s.radarPin,
                      { left: posX, top: posY },
                      isSelected && s.radarPinSelected,
                    ]}
                    onPress={() => setSelectedHospital(hosp)}
                    activeOpacity={0.85}
                  >
                    <HospitalBadgeIcon size={14} color="#FFFFFF" />
                    <View style={s.radarPinLabel}>
                      <Text style={s.radarPinLabelText} numberOfLines={1}>
                        {hosp.name.split(' ')[0]}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Selected Hospital Live Info & Stock Drawer */}
            {selectedHospital && (
              <View style={s.selectedHospCard}>
                <View style={s.selectedHospTop}>
                  <View style={s.hospIconCircle}>
                    <HospitalBadgeIcon size={18} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.selectedHospName} numberOfLines={1}>
                      {selectedHospital.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <LocationPinIcon size={12} color="#B91C1C" />
                      <Text style={s.selectedHospAddr} numberOfLines={1}>
                        {selectedHospital.address}
                      </Text>
                    </View>
                  </View>
                  <View style={s.distPill}>
                    <Text style={s.distPillText}>{selectedHospital.distance}</Text>
                  </View>
                </View>

                {/* Stock Highlights */}
                <View style={s.miniStockRow}>
                  {Object.entries(selectedHospital.stock || {})
                    .slice(0, 4)
                    .map(([type, val]: [string, any]) => {
                      const isZero = val.units === 0;
                      return (
                        <View
                          key={type}
                          style={[
                            s.miniStockBadge,
                            isZero ? s.miniStockZero : s.miniStockAvail,
                          ]}
                        >
                          <Text style={[s.miniStockType, isZero && { color: '#991B1B' }]}>
                            {type}
                          </Text>
                          <Text style={[s.miniStockUnits, isZero && { color: '#B91C1C' }]}>
                            {val.units}u
                          </Text>
                        </View>
                      );
                    })}
                </View>

                {/* Quick Actions */}
                <View style={s.hospActionRow}>
                  <TouchableOpacity
                    style={s.callBtn}
                    onPress={() =>
                      handleCall(selectedHospital.phone, selectedHospital.name)
                    }
                    activeOpacity={0.8}
                  >
                    <PhoneCallIcon size={15} color="#B91C1C" />
                    <Text style={s.callBtnText}>Call</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={s.requestHereBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/request/new',
                        params: { hospitalName: selectedHospital.name },
                      })
                    }
                    activeOpacity={0.85}
                  >
                    <Text style={s.requestHereBtnText}>Request Blood Here</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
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
                tintColor="#B91C1C"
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
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <LocationPinIcon size={12} color="#B91C1C" />
                      <Text style={s.hospAddress}>{hosp.address}</Text>
                    </View>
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
                    <PhoneCallIcon size={15} color="#B91C1C" />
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
    backgroundColor: '#F9FAFB',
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
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 14,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 999,
  },
  toggleBtnActive: {
    backgroundColor: '#B91C1C',
  },
  toggleBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    gap: 14,
    paddingBottom: 20,
  },
  hospitalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)',
      },
    }),
  },
  hospTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hospIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hospName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  hospAddress: {
    fontSize: 11.5,
    color: '#6B7280',
    marginTop: 2,
  },
  distPill: {
    backgroundColor: '#FEF2F2',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  distPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#B91C1C',
  },
  stockTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#888888',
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
    backgroundColor: '#ECFDF5',
  },
  stockBadgeLow: {
    backgroundColor: '#FEF3C7',
  },
  stockBadgeOut: {
    backgroundColor: '#FEE2E2',
  },
  stockBadgeType: {
    fontSize: 12,
    fontWeight: '900',
    color: '#065F46',
  },
  stockBadgeUnits: {
    fontSize: 11,
    fontWeight: '600',
    color: '#047857',
  },
  hospActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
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
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  callBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  requestHereBtn: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#B91C1C',
  },
  requestHereBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  radarContainer: {
    flex: 1,
    paddingBottom: 90,
  },
  radarHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
    marginBottom: 12,
  },
  radarLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#B91C1C',
  },
  radarHeaderText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#B91C1C',
    letterSpacing: 0.5,
  },
  radarScreen: {
    width: '100%',
    height: 290,
    backgroundColor: '#0F172A',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 12px 30px rgba(0, 0, 0, 0.25)',
      },
    }),
  },
  radarPulseWave: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.65)',
    ...Platform.select({
      web: {
        boxShadow: '0 0 16px rgba(239, 68, 68, 0.4)',
      },
      default: {
        shadowColor: '#EF4444',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 3,
      },
    }),
  },
  radarRing1: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    borderColor: 'rgba(185, 28, 28, 0.4)',
  },
  radarRing2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: 'rgba(185, 28, 28, 0.25)',
  },
  radarRing3: {
    position: 'absolute',
    width: 270,
    height: 270,
    borderRadius: 135,
    borderWidth: 1,
    borderColor: 'rgba(185, 28, 28, 0.15)',
  },
  radarCrosshairH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(185, 28, 28, 0.2)',
  },
  radarCrosshairV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(185, 28, 28, 0.2)',
  },
  userBeaconPulse: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#60A5FA',
  },
  userBeaconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
  },
  userBeaconLabel: {
    position: 'absolute',
    top: 160,
    fontSize: 10,
    fontWeight: '700',
    color: '#93C5FD',
  },
  radarPin: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 10,
    ...Platform.select({
      web: {
        boxShadow: '0 4px 12px rgba(185, 28, 28, 0.6)',
      },
    }),
  },
  radarPinSelected: {
    backgroundColor: '#DC2626',
    borderColor: '#FEF08A',
    transform: [{ scale: 1.15 }],
  },
  radarPinLabel: {
    position: 'absolute',
    top: 36,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    maxWidth: 90,
  },
  radarPinLabelText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  selectedHospCard: {
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.05)',
      },
    }),
  },
  selectedHospTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  selectedHospName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#111827',
  },
  selectedHospAddr: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  miniStockRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  miniStockBadge: {
    flex: 1,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: 'center',
  },
  miniStockAvail: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  miniStockZero: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  miniStockType: {
    fontSize: 11,
    fontWeight: '900',
    color: '#166534',
  },
  miniStockUnits: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
});
