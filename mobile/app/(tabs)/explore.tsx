import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

/* ─── Mock Donor Data ─── */
const DONORS = [
  { id: '1', name: 'Dr. Sana Akhtar', blood: 'O-', city: 'Lahore', distance: '1.2 km', donations: 14, verified: true },
  { id: '2', name: 'Kamran Yousaf', blood: 'A+', city: 'Lahore', distance: '2.5 km', donations: 8, verified: true },
  { id: '3', name: 'Zainab Bibi', blood: 'B+', city: 'Islamabad', distance: '3.8 km', donations: 22, verified: true },
  { id: '4', name: 'Rizwan Haider', blood: 'AB-', city: 'Karachi', distance: '5.0 km', donations: 5, verified: false },
  { id: '5', name: 'Hina Rasheed', blood: 'O+', city: 'Lahore', distance: '0.8 km', donations: 31, verified: true },
  { id: '6', name: 'Bilal Ahmed', blood: 'B-', city: 'Rawalpindi', distance: '6.2 km', donations: 3, verified: true },
  { id: '7', name: 'Asma Tariq', blood: 'A-', city: 'Faisalabad', distance: '4.1 km', donations: 10, verified: false },
  { id: '8', name: 'Faizan Shah', blood: 'AB+', city: 'Multan', distance: '7.5 km', donations: 17, verified: true },
];

const BLOOD_GROUPS = ['All', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function ExploreScreen() {
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('All');

  const filtered = DONORS.filter((d) => {
    const matchesGroup = selectedGroup === 'All' || d.blood === selectedGroup;
    const matchesSearch =
      !search.trim() ||
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.city.toLowerCase().includes(search.toLowerCase());
    return matchesGroup && matchesSearch;
  });

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Explore Donors</Text>
        <Text style={s.headerSub}>
          {DONORS.length} verified donors available nearby
        </Text>
      </View>

      {/* Search Bar */}
      <View style={s.searchWrap}>
        <Text style={s.searchIcon}>🔍</Text>
        <TextInput
          style={s.searchInput}
          placeholder="Search donors by name or city…"
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={s.clearBtn}>
            <Text style={s.clearTxt}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Blood group filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterRow}
      >
        {BLOOD_GROUPS.map((bg) => {
          const on = selectedGroup === bg;
          return (
            <TouchableOpacity
              key={bg}
              style={[s.filterPill, on && s.filterPillOn]}
              onPress={() => setSelectedGroup(bg)}
              activeOpacity={0.8}
            >
              <Text style={[s.filterPillTxt, on && s.filterPillTxtOn]}>
                {bg}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Results */}
      <ScrollView
        style={s.flex}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 && (
          <View style={s.emptyWrap}>
            <Text style={s.emptyEmoji}>😔</Text>
            <Text style={s.emptyTxt}>No donors found for this filter.</Text>
          </View>
        )}

        {filtered.map((donor) => (
          <View key={donor.id} style={s.card}>
            <View style={s.cardRow}>
              {/* Avatar */}
              <View style={s.donorAvatar}>
                <Text style={s.donorInitial}>
                  {donor.name.charAt(0)}
                </Text>
              </View>

              {/* Info */}
              <View style={s.donorInfo}>
                <View style={s.nameRow}>
                  <Text style={s.donorName}>{donor.name}</Text>
                  {donor.verified && (
                    <Text style={s.verifiedBadge}>✓</Text>
                  )}
                </View>
                <Text style={s.donorMeta}>
                  📍 {donor.city}  •  {donor.distance}
                </Text>
                <Text style={s.donorStats}>
                  {donor.donations} donations completed
                </Text>
              </View>

              {/* Blood badge */}
              <View style={s.bloodBadge}>
                <Text style={s.bloodTxt}>{donor.blood}</Text>
              </View>
            </View>

            {/* Contact button */}
            <TouchableOpacity style={s.contactBtn} activeOpacity={0.85}>
              <Text style={s.contactTxt}>Contact Donor</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={s.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const ACCENT = '#991B1B';

const s = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: '#FAFAFA' },

  /* Header */
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: { fontSize: 22, fontWeight: '900', color: ACCENT, letterSpacing: -0.3 },
  headerSub: { fontSize: 13, color: '#6B7280', marginTop: 2 },

  /* Search */
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    paddingVertical: 0,
  },
  clearBtn: { padding: 4 },
  clearTxt: { fontSize: 14, color: '#9CA3AF', fontWeight: '700' },

  /* Filter pills */
  filterRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  filterPillOn: {
    backgroundColor: ACCENT,
    borderColor: ACCENT,
  },
  filterPillTxt: { fontSize: 13, fontWeight: '700', color: '#374151' },
  filterPillTxtOn: { color: '#FFFFFF' },

  /* List */
  list: { paddingHorizontal: 16, paddingTop: 4 },

  /* Empty */
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyEmoji: { fontSize: 40, marginBottom: 10 },
  emptyTxt: { fontSize: 15, color: '#6B7280' },

  /* Card */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center' },

  /* Avatar */
  donorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  donorInitial: { fontSize: 18, fontWeight: '800', color: ACCENT },

  /* Info */
  donorInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  donorName: { fontSize: 15, fontWeight: '800', color: '#111827' },
  verifiedBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    backgroundColor: '#059669',
    borderRadius: 10,
    width: 18,
    height: 18,
    textAlign: 'center',
    lineHeight: 18,
    marginLeft: 6,
    overflow: 'hidden',
  },
  donorMeta: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  donorStats: { fontSize: 11, color: '#9CA3AF', marginTop: 1 },

  /* Blood badge */
  bloodBadge: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 8,
  },
  bloodTxt: { fontSize: 14, fontWeight: '900', color: ACCENT },

  /* Contact button */
  contactBtn: {
    backgroundColor: ACCENT,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  contactTxt: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  bottomSpacer: { height: 20 },
});
