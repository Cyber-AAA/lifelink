import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

/* ─── Mock Data ─── */
const REQUESTS = [
  {
    id: '1',
    patient: 'Ahmad Raza',
    bloodType: 'O-',
    hospital: 'Jinnah Hospital, Lahore',
    urgency: 'Critical',
    units: 3,
    timeAgo: '12 min ago',
  },
  {
    id: '2',
    patient: 'Fatima Noor',
    bloodType: 'B+',
    hospital: 'Shifa Intl., Islamabad',
    urgency: 'Urgent',
    units: 2,
    timeAgo: '28 min ago',
  },
  {
    id: '3',
    patient: 'Ali Hassan',
    bloodType: 'A+',
    hospital: 'Aga Khan, Karachi',
    urgency: 'Moderate',
    units: 1,
    timeAgo: '1 hr ago',
  },
  {
    id: '4',
    patient: 'Sara Malik',
    bloodType: 'AB-',
    hospital: 'CMH, Rawalpindi',
    urgency: 'Critical',
    units: 4,
    timeAgo: '5 min ago',
  },
  {
    id: '5',
    patient: 'Usman Ghani',
    bloodType: 'O+',
    hospital: 'Services Hospital, Lahore',
    urgency: 'Urgent',
    units: 2,
    timeAgo: '45 min ago',
  },
];

const URGENCY_COLORS: Record<string, { bg: string; text: string }> = {
  Critical: { bg: '#FEE2E2', text: '#991B1B' },
  Urgent: { bg: '#FEF3C7', text: '#92400E' },
  Moderate: { bg: '#DBEAFE', text: '#1E40AF' },
};

export default function HomeScreen() {
  return (
    <SafeAreaView style={s.safe}>
      {/* Top bar */}
      <View style={s.topBar}>
        <View>
          <Text style={s.greeting}>LifeLink</Text>
          <Text style={s.greetingSub}>Urgent blood requests near you</Text>
        </View>
        <View style={s.avatar}>
          <Text style={s.avatarTxt}>U</Text>
        </View>
      </View>

      {/* Live banner */}
      <View style={s.liveBanner}>
        <View style={s.liveDot} />
        <Text style={s.liveText}>
          {REQUESTS.length} active requests in your area
        </Text>
      </View>

      <ScrollView
        style={s.flex}
        contentContainerStyle={s.listPad}
        showsVerticalScrollIndicator={false}
      >
        {REQUESTS.map((req) => {
          const uc = URGENCY_COLORS[req.urgency] ?? URGENCY_COLORS.Moderate;
          return (
            <View key={req.id} style={s.card}>
              {/* Top row: blood badge + urgency */}
              <View style={s.cardTop}>
                <View style={s.bloodBadge}>
                  <Text style={s.bloodBadgeTxt}>{req.bloodType}</Text>
                </View>
                <View style={[s.urgencyBadge, { backgroundColor: uc.bg }]}>
                  <Text style={[s.urgencyTxt, { color: uc.text }]}>
                    {req.urgency}
                  </Text>
                </View>
              </View>

              {/* Patient + hospital */}
              <Text style={s.patientName}>{req.patient}</Text>
              <Text style={s.hospital}>🏥  {req.hospital}</Text>

              {/* Units + time */}
              <View style={s.metaRow}>
                <Text style={s.metaTxt}>{req.units} unit(s) needed</Text>
                <Text style={s.metaTime}>{req.timeAgo}</Text>
              </View>

              {/* CTA */}
              <TouchableOpacity style={s.donateBtn} activeOpacity={0.85}>
                <Text style={s.donateTxt}>Donate Now  →</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <View style={s.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const ACCENT = '#991B1B';

const s = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: '#FAFAFA' },

  /* Top bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  greeting: { fontSize: 22, fontWeight: '900', color: ACCENT, letterSpacing: -0.3 },
  greetingSub: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTxt: { fontSize: 15, fontWeight: '800', color: ACCENT },

  /* Live banner */
  liveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    marginRight: 8,
  },
  liveText: { fontSize: 13, fontWeight: '600', color: '#991B1B' },

  /* List */
  listPad: { padding: 16 },

  /* Card */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  bloodBadge: {
    backgroundColor: ACCENT,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bloodBadgeTxt: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  urgencyBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  urgencyTxt: { fontSize: 12, fontWeight: '700' },

  patientName: { fontSize: 17, fontWeight: '800', color: '#111827', marginBottom: 4 },
  hospital: { fontSize: 13, color: '#6B7280', marginBottom: 10 },

  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  metaTxt: { fontSize: 13, fontWeight: '600', color: '#374151' },
  metaTime: { fontSize: 12, color: '#9CA3AF' },

  donateBtn: {
    backgroundColor: ACCENT,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  donateTxt: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  bottomSpacer: { height: 20 },
});
