import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Colors from '../../constants/Colors';
import { requestService } from '../../services/api';
import { showAlert } from '../../utils/alert';

const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

const PRESET_HOSPITALS = [
  'Mayo Hospital Emergency, Lahore',
  'Services Hospital Regional Blood Center, Lahore',
  'Jinnah Hospital Transfusion Center, Lahore',
  'General Hospital Trauma Center, Lahore',
  'Shaikh Zayed Hospital, Lahore',
];

export default function NewRequestScreen() {
  const router = useRouter();

  // Form State
  const [patientName, setPatientName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [unitsNeeded, setUnitsNeeded] = useState(2);
  const [urgency, setUrgency] = useState<'critical' | 'urgent' | 'normal'>('critical');
  const [locationName, setLocationName] = useState(PRESET_HOSPITALS[0]);
  const [notes, setNotes] = useState('');
  const [chatPermission, setChatPermission] = useState<'all' | 'accepted_only'>('all');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!patientName.trim()) {
      showAlert('Required Field', 'Please provide the patient name or case identifier.');
      return;
    }
    if (!locationName.trim()) {
      showAlert('Required Field', 'Please provide hospital or treatment location.');
      return;
    }

    setSubmitting(true);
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
        patientName: patientName.trim(),
        bloodGroup,
        unitsNeeded,
        urgency,
        locationName: locationName.trim(),
        notes: notes.trim() || undefined,
        chatPermission,
        latitude,
        longitude,
      });

      const matchedCount = res?.data?.matchedDonorsCount ?? 0;
      showAlert(
        'Emergency Broadcast Dispatched! 🚨',
        `Your request for ${unitsNeeded} unit(s) of ${bloodGroup} blood alerted ${matchedCount} nearby compatible donor(s).`,
        [
          {
            text: 'View Emergency Feed',
            onPress: () => router.replace('/(tabs)'),
          },
        ]
      );
    } catch (err: any) {
      if (err?.response?.status === 401) {
        showAlert('Sign In Required', 'Please sign in before dispatching an emergency blood request.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/login') },
        ]);
      } else {
        const msg = err?.response?.data?.message || err?.message || 'Unable to create blood request. Please sign in and try again.';
        showAlert('Broadcast Failed', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Blood Request</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Urgency Level Selector */}
          <View style={styles.section}>
            <Text style={styles.label}>Emergency Urgency Tier</Text>
            <View style={styles.urgencyRow}>
              <TouchableOpacity
                style={[
                  styles.urgencyPill,
                  urgency === 'critical' && styles.urgencyCriticalActive,
                ]}
                onPress={() => setUrgency('critical')}
              >
                <Text
                  style={[
                    styles.urgencyText,
                    urgency === 'critical' && styles.urgencyTextActive,
                  ]}
                >
                  🚨 Critical (Immediate)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.urgencyPill,
                  urgency === 'urgent' && styles.urgencyUrgentActive,
                ]}
                onPress={() => setUrgency('urgent')}
              >
                <Text
                  style={[
                    styles.urgencyText,
                    urgency === 'urgent' && styles.urgencyTextActive,
                  ]}
                >
                  ⚡ Urgent (24h)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.urgencyPill,
                  urgency === 'normal' && styles.urgencyNormalActive,
                ]}
                onPress={() => setUrgency('normal')}
              >
                <Text
                  style={[
                    styles.urgencyText,
                    urgency === 'normal' && styles.urgencyTextActive,
                  ]}
                >
                  🗓️ Scheduled
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Blood Group Picker */}
          <View style={styles.section}>
            <Text style={styles.label}>Required Blood Type</Text>
            <View style={styles.bloodGrid}>
              {BLOOD_GROUPS.map((bg) => {
                const active = bloodGroup === bg;
                return (
                  <TouchableOpacity
                    key={bg}
                    style={[styles.bloodChip, active && styles.bloodChipActive]}
                    onPress={() => setBloodGroup(bg)}
                  >
                    <Text style={[styles.bloodChipText, active && styles.bloodChipTextActive]}>
                      {bg}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Units Stepper */}
          <View style={styles.section}>
            <Text style={styles.label}>Units Required (Bags)</Text>
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setUnitsNeeded((prev) => Math.max(1, prev - 1))}
              >
                <Text style={styles.stepperBtnText}>−</Text>
              </TouchableOpacity>
              <View style={styles.stepperValueBox}>
                <Text style={styles.stepperValue}>{unitsNeeded}</Text>
                <Text style={styles.stepperUnitLabel}>Pints / Units</Text>
              </View>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setUnitsNeeded((prev) => Math.min(10, prev + 1))}
              >
                <Text style={styles.stepperBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Patient Details */}
          <View style={styles.section}>
            <Text style={styles.label}>Patient Name / Case ID</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Maryam Tariq (Trauma Ward)"
              placeholderTextColor="#94A3B8"
              value={patientName}
              onChangeText={setPatientName}
            />
          </View>

          {/* Location / Hospital */}
          <View style={styles.section}>
            <Text style={styles.label}>Hospital / Facility Location</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter facility or choose from list below"
              placeholderTextColor="#94A3B8"
              value={locationName}
              onChangeText={setLocationName}
            />
            {/* Quick hospital selector chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hospitalChipsScroll}
            >
              {PRESET_HOSPITALS.map((hosp) => (
                <TouchableOpacity
                  key={hosp}
                  style={[
                    styles.hospitalChip,
                    locationName === hosp && styles.hospitalChipActive,
                  ]}
                  onPress={() => setLocationName(hosp)}
                >
                  <Text
                    style={[
                      styles.hospitalChipText,
                      locationName === hosp && styles.hospitalChipTextActive,
                    ]}
                  >
                    {hosp.split(',')[0]}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Chat Privacy Setting */}
          <View style={styles.section}>
            <Text style={styles.label}>In-App Chat Messaging Policy</Text>
            <View style={styles.permissionToggleGroup}>
              <TouchableOpacity
                style={[
                  styles.permBtn,
                  chatPermission === 'all' && styles.permBtnActive,
                ]}
                onPress={() => setChatPermission('all')}
              >
                <Text
                  style={[
                    styles.permBtnText,
                    chatPermission === 'all' && styles.permBtnTextActive,
                  ]}
                >
                  🌐 Allow All Donors
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.permBtn,
                  chatPermission === 'accepted_only' && styles.permBtnActive,
                ]}
                onPress={() => setChatPermission('accepted_only')}
              >
                <Text
                  style={[
                    styles.permBtnText,
                    chatPermission === 'accepted_only' && styles.permBtnTextActive,
                  ]}
                >
                  🔒 Accepted Responders Only
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Medical Notes */}
          <View style={styles.section}>
            <Text style={styles.label}>Medical Notes & Specific Instructions (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g. Attendant contact number, bed number, cross-match status..."
              placeholderTextColor="#94A3B8"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Submit Action Button */}
          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            disabled={submitting}
            onPress={handleSubmit}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>🚨 Broadcast Emergency Request</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 24 : 12,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 18,
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  urgencyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  urgencyPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  urgencyCriticalActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  urgencyUrgentActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  urgencyNormalActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  urgencyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  urgencyTextActive: {
    color: '#FFFFFF',
  },
  bloodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bloodChip: {
    width: '23%',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bloodChipActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  bloodChipText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  bloodChipTextActive: {
    color: '#FFFFFF',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  stepperValueBox: {
    flex: 1,
    alignItems: 'center',
  },
  stepperValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#DC2626',
  },
  stepperUnitLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  hospitalChipsScroll: {
    gap: 8,
    marginTop: 6,
  },
  hospitalChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  hospitalChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  hospitalChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  hospitalChipTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
  },
  permissionToggleGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  permBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  permBtnActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  permBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  permBtnTextActive: {
    color: '#FFFFFF',
  },
  submitButton: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
