import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { api, MOCK_DONORS } from '../../services/api';

const BLOOD_GROUPS = ['All', 'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

function SearchIcon({ size = 18, color = '#9CA3AF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="8" stroke={color} strokeWidth="2" />
      <Path d="m21 21-4.35-4.35" stroke={color} strokeWidth="2" strokeLinecap="round" />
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
      const q = selectedGroup !== 'All' ? `?bloodGroup=${selectedGroup}` : '';
      const res = await api.get(`/donors${q}`);
      if (res.data?.data && Array.isArray(res.data.data)) {
        setDonors(res.data.data);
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
    const matchQuery =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.bloodGroup.toLowerCase().includes(searchQuery.toLowerCase());
    return matchGroup && matchQuery;
  });

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Header */}
        <View style={s.headerRow}>
          <View>
            <Text style={s.screenTitle}>P2P Donor Directory</Text>
            <Text style={s.screenSubtitle}>Verified volunteer donors ready for direct life dispatch</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={s.searchBarWrapper}>
          <SearchIcon size={18} color="#E11D48" />
          <TextInput
            style={s.searchInput}
            placeholder="Search by donor name, sector, or blood group..."
            placeholderTextColor="#9C7D85"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Blood Group Chips */}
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
              <Text style={[s.chipText, selectedGroup === bg && s.chipTextActive]}>{bg}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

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
              tintColor="#E11D48"
            />
          }
        >
          <Text style={s.resultCount}>
            Found <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>{filteredDonors.length}</Text> nearby donors
          </Text>

          {filteredDonors.map((donor) => (
            <View key={donor.id} style={s.donorCard}>
              <View style={s.cardTopRow}>
                {/* Blood Group Squircle */}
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
                  <Text style={s.distanceText}>📍 {donor.distance}</Text>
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
                    Donations: <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>{donor.totalDonations} lives</Text>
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
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#260B12',
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#3D131F',
    gap: 10,
    marginBottom: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  chipsScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 10,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
  },
  chipActive: {
    backgroundColor: '#6B1B2A',
    borderColor: '#882236',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingTop: 8,
    gap: 12,
  },
  resultCount: {
    fontSize: 12,
    color: '#D1B8BE',
    marginBottom: 4,
  },
  donorCard: {
    backgroundColor: '#230B12',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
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
    borderRadius: 14,
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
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
    fontWeight: '800',
    color: '#FFFFFF',
  },
  verifiedTag: {
    backgroundColor: '#140509',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  verifiedTagText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#10B981',
  },
  distanceText: {
    fontSize: 11.5,
    color: '#D1B8BE',
    marginTop: 2,
    fontWeight: '500',
  },
  scoreBox: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F59E0B',
  },
  scoreSub: {
    fontSize: 9.5,
    color: '#9C7D85',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#38121D',
  },
  metaCol: {
    gap: 2,
  },
  metaText: {
    fontSize: 11.5,
    color: '#D1B8BE',
  },
  metaSub: {
    fontSize: 10,
    color: '#9C7D85',
  },
  contactBtn: {
    backgroundColor: '#6B1B2A',
    borderWidth: 1,
    borderColor: '#882236',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
