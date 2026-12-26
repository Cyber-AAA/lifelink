import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Svg, { Path } from 'react-native-svg';
import { requestService } from '../../services/api';

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

const PRESET_HOSPITALS = [
  'NY Rajhansh Hospital',
  'Shifa International Hospital',
  'Combined Military Hospital (CMH)',
  'Pakistan Institute of Medical Sciences (PIMS)',
  'Ali Medical Centre',
];

function LifeLinkLogoMark({ size = 20 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#B91C1C',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
        <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
        <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export default function CreateBloodRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Mode: 'hospital' | 'independent'
  const [mode, setMode] = useState<'hospital' | 'independent'>('hospital');
  const [hospitalName, setHospitalName] = useState<string>(
    (params.hospitalName as string) || PRESET_HOSPITALS[0]
  );
  const [locationName, setLocationName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [unitsNeeded, setUnitsNeeded] = useState(2);
  const [urgency, setUrgency] = useState<'critical' | 'urgent' | 'normal'>('critical');
  const [patientName, setPatientName] = useState('');
  const [notes, setNotes] = useState('');
  const [chatPermission, setChatPermission] = useState<'all' | 'accepted_only'>('all');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!patientName.trim()) {
      Alert.alert('Required', 'Please enter the patient’s name.');
      return;
    }

    setLoading(true);

    try {
      let latitude = 31.5204;
      let longitude = 74.3587;
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          latitude = pos.coords.latitude;
          longitude = pos.coords.longitude;
        }
      } catch {
        // Fallback to default city coordinates if GPS unavailable
      }

      const res = await requestService.createRequest({
        locationName: mode === 'hospital' ? hospitalName : locationName.trim() || 'Independent Clinic',
        bloodGroup,
        unitsNeeded,
        urgency,
        patientName: patientName.trim(),
        notes: notes.trim() || undefined,
        chatPermission,
        latitude,
        longitude,
      });

      const newId = res?.data?.id;
      const matchedCount = res?.data?.matchedDonorsCount ?? 0;

      Alert.alert(
        'Emergency Request Dispatched!',
        `Alerted ${matchedCount} nearby compatible ${bloodGroup} donor(s).`,
        [
          {
            text: newId ? 'Track Live Status' : 'View Feed',
            onPress: () =>
              newId ? router.replace(`/request/${newId}`) : router.replace('/(tabs)'),
          },
        ]
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to create blood request. Please sign in and try again.';
      Alert.alert('Broadcast Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={s.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M19 12H5M12 19l-7-7 7-7"
                stroke="#111827"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <LifeLinkLogoMark size={20} />
            <Text style={s.topBarTitle}>
              Life<Text style={{ color: '#B91C1C' }}>Link</Text> • New Appeal
            </Text>
          </View>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Card */}
          <View style={s.card}>
            {/* Mode Toggle */}
            <View style={s.modeToggleRow}>
              <TouchableOpacity
                style={[s.modeBtn, mode === 'hospital' && s.modeBtnActive]}
                onPress={() => setMode('hospital')}
              >
                <Text style={[s.modeBtnText, mode === 'hospital' && s.modeBtnTextActive]}>
                  🏥 Certified Hospital
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.modeBtn, mode === 'independent' && s.modeBtnActive]}
                onPress={() => setMode('independent')}
              >
                <Text style={[s.modeBtnText, mode === 'independent' && s.modeBtnTextActive]}>
                  Home / Clinic
                </Text>
              </TouchableOpacity>
            </View>

            {/* Location Selector */}
            {mode === 'hospital' ? (
              <View style={{ marginBottom: 14 }}>
                <Text style={s.label}>SELECT HOSPITAL</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {PRESET_HOSPITALS.map((h) => (
                      <TouchableOpacity
                        key={h}
                        style={[s.hospChip, hospitalName === h && s.hospChipActive]}
                        onPress={() => setHospitalName(h)}
                      >
                        <Text style={[s.hospChipText, hospitalName === h && s.hospChipTextActive]}>
                          {h}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : (
              <View style={{ marginBottom: 14 }}>
                <Text style={s.label}>CLINIC / HOME ADDRESS</Text>
                <TextInput
                  style={s.input}
                  placeholder="e.g. Al-Shifa Trauma Clinic, Sector F-7"
                  placeholderTextColor="#A0A0A0"
                  value={locationName}
                  onChangeText={setLocationName}
                />
              </View>
            )}

            {/* Patient Name */}
            <Text style={s.label}>PATIENT FULL NAME</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. Tariq Mehmood"
              placeholderTextColor="#A0A0A0"
              value={patientName}
              onChangeText={setPatientName}
            />

            {/* Blood Group Grid */}
            <Text style={s.label}>REQUIRED BLOOD GROUP</Text>
            <View style={s.bloodGrid}>
              {BLOOD_GROUPS.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[s.bloodBtn, bloodGroup === bg && s.bloodBtnActive]}
                  onPress={() => setBloodGroup(bg)}
                >
                  <Text style={[s.bloodBtnText, bloodGroup === bg && s.bloodBtnTextActive]}>
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Units Needed Stepper */}
            <View style={s.stepperRow}>
              <View>
                <Text style={s.label}>UNITS (BAGS) NEEDED</Text>
                <Text style={s.subText}>Each unit provides ~450ml of red cells</Text>
              </View>
              <View style={s.stepperControls}>
                <TouchableOpacity
                  style={s.stepperBtn}
                  onPress={() => setUnitsNeeded((p) => Math.max(1, p - 1))}
                >
                  <Text style={s.stepperBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={s.unitsDisplay}>{unitsNeeded}</Text>
                <TouchableOpacity
                  style={s.stepperBtn}
                  onPress={() => setUnitsNeeded((p) => Math.min(10, p + 1))}
                >
                  <Text style={s.stepperBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Urgency Selector */}
            <Text style={s.label}>LEVEL OF URGENCY</Text>
            <View style={s.urgencyRow}>
              <TouchableOpacity
                style={[s.urgencyBtn, urgency === 'critical' && s.urgencyBtnCritical]}
                onPress={() => setUrgency('critical')}
              >
                <Text style={[s.urgencyBtnText, urgency === 'critical' && { color: '#B91C1C' }]}>
                  Critical
                </Text>
                <Text style={s.urgencySub}>Immediate / Surgery</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.urgencyBtn, urgency === 'urgent' && s.urgencyBtnUrgent]}
                onPress={() => setUrgency('urgent')}
              >
                <Text style={[s.urgencyBtnText, urgency === 'urgent' && { color: '#D97706' }]}>
                  Urgent
                </Text>
                <Text style={s.urgencySub}>Within 6 Hours</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.urgencyBtn, urgency === 'normal' && s.urgencyBtnNormal]}
                onPress={() => setUrgency('normal')}
              >
                <Text style={[s.urgencyBtnText, urgency === 'normal' && { color: '#2563EB' }]}>
                  Normal
                </Text>
                <Text style={s.urgencySub}>Scheduled Care</Text>
              </TouchableOpacity>
            </View>

            {/* Notes / Room */}
            <Text style={s.label}>ROOM / DIAGNOSIS NOTES (OPTIONAL)</Text>
            <TextInput
              style={[s.input, { height: 70, textAlignVertical: 'top', paddingTop: 10 }]}
              placeholder="e.g. ICU Ward 3, Bed 12. Doctor on standby."
              placeholderTextColor="#A0A0A0"
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            {/* Chat Privacy Toggle */}
            <Text style={s.label}>CHAT PRIVACY PREFERENCE</Text>
            <View style={s.chatPrivacyRow}>
              <TouchableOpacity
                style={[s.chatPrivacyBtn, chatPermission === 'all' && s.chatPrivacyBtnActive]}
                onPress={() => setChatPermission('all')}
              >
                <Text
                  style={[
                    s.chatPrivacyBtnText,
                    chatPermission === 'all' && s.chatPrivacyBtnTextActive,
                  ]}
                >
                  All nearby donors can chat
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  s.chatPrivacyBtn,
                  chatPermission === 'accepted_only' && s.chatPrivacyBtnActive,
                ]}
                onPress={() => setChatPermission('accepted_only')}
              >
                <Text
                  style={[
                    s.chatPrivacyBtnText,
                    chatPermission === 'accepted_only' && s.chatPrivacyBtnTextActive,
                  ]}
                >
                  Only accepted donors
                </Text>
              </TouchableOpacity>
            </View>

            {/* Submit CTA */}
            <TouchableOpacity
              style={[s.submitBtn, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.88}
            >
              <Text style={s.submitBtnText}>
                {loading ? 'Broadcasting Appeal...' : 'Dispatch Emergency Appeal'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 40,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)',
      },
    }),
  },
  modeToggleRow: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 999,
  },
  modeBtnActive: {
    backgroundColor: '#B91C1C',
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
  },
  modeBtnTextActive: {
    color: '#FFFFFF',
  },
  label: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#888888',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 8,
  },
  subText: {
    fontSize: 10.5,
    color: '#9CA3AF',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 13.5,
    color: '#111827',
    fontWeight: '500',
    marginBottom: 8,
  },
  hospChip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  hospChipActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  hospChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4B5563',
  },
  hospChipTextActive: {
    color: '#FFFFFF',
  },
  bloodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  bloodBtn: {
    width: '22%',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bloodBtnActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  bloodBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
  },
  bloodBtnTextActive: {
    color: '#FFFFFF',
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 14,
    marginVertical: 8,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#B91C1C',
  },
  unitsDisplay: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    minWidth: 24,
    textAlign: 'center',
  },
  urgencyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  urgencyBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  urgencyBtnCritical: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FDA4AF',
  },
  urgencyBtnUrgent: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  urgencyBtnNormal: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  urgencyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  urgencySub: {
    fontSize: 9.5,
    color: '#6B7280',
    marginTop: 2,
  },
  chatPrivacyRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  chatPrivacyBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  chatPrivacyBtnActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  chatPrivacyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B7280',
  },
  chatPrivacyBtnTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(185, 28, 28, 0.35)',
      },
    }),
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
});
