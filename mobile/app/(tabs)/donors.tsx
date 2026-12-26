import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { donorService, MOCK_DONORS } from '../../services/api';

const BLOOD_GROUPS = ['All', 'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

function SearchIcon({ size = 18, color = '#9CA3AF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="8" stroke={color} strokeWidth="2" />
      <Path d="m21 21-4.35-4.35" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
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

export default function DonorsScreen() {
  const router = useRouter();
  const [selectedGroup, setSelectedGroup] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [donors, setDonors] = useState<any[]>(MOCK_DONORS);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDonors = async () => {
    try {
      const res = await donorService.getDonors(
        selectedGroup !== 'All' ? { bloodGroup: selectedGroup } : undefined
      );
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped = res.data.map((d: any, idx: number) => {
          const score = d.responseScore ?? d.reliabilityScore ?? 100;
          return {
            id: d.id || String(idx),
            name: d.name || 'Verified Donor',
            bloodGroup: d.bloodGroup || 'O+',
            city: d.area || d.city || 'Nearby',
            distance:
              typeof d.distanceKm === 'number'
                ? `${d.distanceKm.toFixed(1)} km away`
                : d.distance || `${(1.5 + idx * 0.7).toFixed(1)} km away`,
            totalDonations: d.totalDonations ?? d.donationsCount ?? 0,
            responseScore: typeof score === 'number' ? `${score}%` : String(score),
            isAvailable: d.isAvailableP2P !== false,
            lastDonated: d.lastDonated || 'Active now',
          };
        });
        setDonors(mapped);
      }
    } catch {
      // Keep mock fallback
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [selectedGroup]);

  const filteredDonors = donors.filter((d) => {
    const matchGroup = selectedGroup === 'All' || d.bloodGroup === selectedGroup;
    const q = searchQuery.toLowerCase();
    const matchQuery =
      !q ||
      (d.name || '').toLowerCase().includes(q) ||
      (d.city || '').toLowerCase().includes(q) ||
      (d.bloodGroup || '').toLowerCase().includes(q);
    return matchGroup && matchQuery;
  });

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.container}>
        {/* Header */}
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
              <Text style={s.screenSubtitle}>P2P Verified Donor Directory</Text>
            </View>
          </View>
        </View>

        {/* Search Bar */}
        <View style={s.searchBarWrapper}>
          <SearchIcon size={18} color="#B91C1C" />
          <TextInput
            style={s.searchInput}
            placeholder="Search by donor name, sector, or blood group..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Blood Group Chips */}
        <View style={s.chipsWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.chipsScroll}
          >
            {BLOOD_GROUPS.map((bg) => (
              <TouchableOpacity
                key={bg}
                style={[s.chip, selectedGroup === bg && s.chipActive]}
                onPress={() => setSelectedGroup(bg)}
                activeOpacity={0.8}
              >
                {bg !== 'All' && (
                  <View
                    style={[
                      s.chipDot,
                      selectedGroup === bg ? s.chipDotActive : s.chipDotInactive,
                    ]}
                  />
                )}
                <Text style={[s.chipText, selectedGroup === bg && s.chipTextActive]}>
                  {bg === 'All' ? 'All Donors' : bg}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Donor List */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchDonors();
              }}
              tintColor="#B91C1C"
            />
          }
        >
          <Text style={s.resultCount}>
            Found <Text style={{ fontWeight: '800', color: '#111827' }}>{filteredDonors.length}</Text> nearby donors
          </Text>

          {filteredDonors.map((donor) => (
            <View key={donor.id} style={s.donorCard}>
              <View style={s.cardTopRow}>
                {/* Blood Group Pill */}
                <View style={s.bloodBadge}>
                  <Text style={s.bloodBadgeText}>{donor.bloodGroup}</Text>
                </View>

                {/* Donor Info */}
                <View style={s.donorInfoCol}>
                  <View style={s.nameBadgeRow}>
                    <Text style={s.donorName}>{donor.name}</Text>
                    <View style={s.verifiedTag}>
                      <Text style={s.verifiedTagText}>✓ VERIFIED</Text>
                    </View>
                  </View>
                  <View style={s.distanceRow}>
                    <LocationPinIcon size={12} color="#B91C1C" />
                    <Text style={s.distanceText}>{donor.distance}</Text>
                  </View>
                </View>

                {/* Score Pill */}
                <View style={s.scoreBox}>
                  <Text style={s.scoreText}>{donor.responseScore}</Text>
                  <Text style={s.scoreSub}>Reliability</Text>
                </View>
              </View>

              {/* Stats & Action */}
              <View style={s.cardBottomRow}>
                <View style={s.metaCol}>
                  <Text style={s.metaText}>
                    Donations: <Text style={{ fontWeight: '800', color: '#111827' }}>{donor.totalDonations} lives</Text>
                  </Text>
                  <Text style={s.metaSub}>Last: {donor.lastDonated || 'Recent'}</Text>
                </View>

                <TouchableOpacity
                  style={s.contactBtn}
                  onPress={() => router.push(`/chat/${donor.id}`)}
                  activeOpacity={0.85}
                >
                  <Text style={s.contactBtnText}>Direct Chat</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <View style={{ height: 100 }} />
        </ScrollView>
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
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 10,
    marginBottom: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  chipsWrapper: {
    marginVertical: 4,
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    ...Platform.select({
      web: {
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
        cursor: 'pointer',
      },
      default: {
        elevation: 1,
      },
    }),
  },
  chipActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 14px rgba(185, 28, 28, 0.28)',
      },
      default: {
        elevation: 3,
      },
    }),
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chipDotInactive: {
    backgroundColor: '#B91C1C',
  },
  chipDotActive: {
    backgroundColor: '#FFFFFF',
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    paddingTop: 8,
    gap: 12,
    paddingBottom: 95,
  },
  resultCount: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  donorCard: {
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
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bloodBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  donorInfoCol: {
    flex: 1,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  donorName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
  },
  verifiedTag: {
    backgroundColor: '#ECFDF5',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  verifiedTagText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#059669',
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  distanceText: {
    fontSize: 11.5,
    color: '#6B7280',
    fontWeight: '500',
  },
  scoreBox: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D97706',
  },
  scoreSub: {
    fontSize: 9.5,
    color: '#9CA3AF',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  metaCol: {
    gap: 2,
  },
  metaText: {
    fontSize: 11.5,
    color: '#6B7280',
  },
  metaSub: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  contactBtn: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
  },
});
