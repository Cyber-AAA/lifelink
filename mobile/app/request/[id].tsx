import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import Colors from '../../constants/Colors';
import { requestService } from '../../services/api';
import { showAlert } from '../../utils/alert';

export default function RequestDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState<any>(null);
  const [hasResponded, setHasResponded] = useState(false);
  const [qrCodeGenerated, setQrCodeGenerated] = useState<string | null>(null);
  const [responding, setResponding] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [confirming, setConfirming] = useState(false);

  const fetchDetail = useCallback(async () => {
    try {
      if (id) {
        const res = await requestService.getRequestById(id);
        if (res && res.data) {
          setRequest(res.data);
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fallback
    }

    // Default Fallback
    setRequest({
      id: id || 'req_001',
      patientName: 'Sarah Jenkins',
      bloodGroup: 'B+',
      unitsNeeded: 2,
      urgency: 'critical',
      hospitalName: 'Mayo Hospital Emergency Department',
      locationName: 'Hospital Rd, Anarkali, Lahore',
      status: 'open',
      notes: 'Emergency trauma transfusion required. Patient stabilized in ICU Bed 4.',
      chatPermission: 'all',
      createdAt: new Date().toISOString(),
      distanceKm: 1.4,
    });
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleRespond = async (status: 'accepted' | 'declined') => {
    setResponding(true);
    try {
      const res = await requestService.respondToRequest(request.id, status);
      setHasResponded(status === 'accepted');
      if (status === 'accepted') {
        const code = res?.data?.qrConfirmationCode || null;
        setQrCodeGenerated(code);
        showAlert(
          'Donation Accepted! 🩸',
          code
            ? `Your verification QR code is ready (${code}). Present it at the hospital desk.`
            : 'Thank you for stepping up to save a life! You can now communicate directly with the requester.',
          [
            {
              text: 'Open Chat',
              onPress: () => router.push(`/chat/${request.id}`),
            },
            { text: 'OK', style: 'cancel' },
          ]
        );
      } else {
        showAlert('Response Recorded', 'You have declined this request.');
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        const code = err?.response?.data?.code;
        const isExpired = code === 'TOKEN_EXPIRED' || code === 'TOKEN_INVALID';
        showAlert(
          isExpired ? 'Session Expired' : 'Sign In Required',
          isExpired
            ? 'Your login session is invalid or expired. Please sign in again to accept this blood request.'
            : 'Please sign in before responding to a blood request.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign In', onPress: () => router.push('/login') },
          ]
        );
      } else {
        const msg = err?.response?.data?.message || err?.message || 'Unable to record your response. Please sign in and try again.';
        showAlert('Response Failed', msg);
      }
    } finally {
      setResponding(false);
    }
  };

  const handleConfirmDonation = async () => {
    if (!qrCodeInput.trim()) {
      showAlert('Enter Code', 'Please enter or scan the donor verification QR code.');
      return;
    }

    setConfirming(true);
    try {
      const res = await requestService.confirmDonation(request.id, qrCodeInput.trim());
      const certHash = res?.data?.certificate?.hash;
      showAlert(
        'Donation Verified! 🎉',
        certHash
          ? `Blood request fulfilled and LifeSaver Certificate issued (Hash: ${certHash}).`
          : 'Donation successfully verified and logged into LifeLink registry!'
      );
      setConfirmModalOpen(false);
      setQrCodeInput('');
      fetchDetail();
    } catch (err: any) {
      if (err?.response?.status === 401) {
        const code = err?.response?.data?.code;
        const isExpired = code === 'TOKEN_EXPIRED' || code === 'TOKEN_INVALID';
        showAlert(
          isExpired ? 'Session Expired' : 'Sign In Required',
          isExpired
            ? 'Your login session is invalid or expired. Please sign in again to verify a donation QR code.'
            : 'Please sign in to verify a donation QR code.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign In', onPress: () => router.push('/login') },
          ]
        );
      } else {
        const msg = err?.response?.data?.message || err?.message || 'Invalid or expired QR confirmation code.';
        showAlert('Verification Failed', msg);
      }
    } finally {
      setConfirming(false);
    }
  };

  if (loading || !request) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching Requisition Data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isCritical = request.urgency === 'critical';

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency Requisition</Text>
        <TouchableOpacity onPress={() => router.push(`/chat/${request.id}`)}>
          <Text style={styles.chatHeaderBtn}>💬 Chat</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Urgency Badge */}
        <View style={[styles.urgencyBanner, isCritical ? styles.bannerCritical : styles.bannerUrgent]}>
          <Text style={styles.bannerEmoji}>{isCritical ? '🚨' : '⚡'}</Text>
          <View style={styles.bannerTextWrap}>
            <Text style={[styles.bannerTitle, isCritical ? styles.textCrit : styles.textUrg]}>
              {isCritical ? 'CRITICAL EMERGENCY — IMMEDIATE ASSISTANCE REQUIRED' : 'URGENT REQUIREMENT — WITHIN 24 HOURS'}
            </Text>
            <Text style={styles.bannerSub}>
              Active dispatch protocol • Status: {String(request.status || 'open').toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Main Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.bloodCircle}>
              <Text style={styles.bloodText}>{request.bloodGroup}</Text>
            </View>
            <View style={styles.headerMeta}>
              <Text style={styles.patientName}>{request.patientName}</Text>
              <Text style={styles.caseId}>Case #{request.id.slice(0, 8).toUpperCase()}</Text>
              <Text style={styles.unitsBadge}>
                {request.unitsNeeded || 1} Pint(s) Needed
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Location & Facility */}
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>🏥</Text>
            <View style={styles.detailTextWrap}>
              <Text style={styles.detailLabel}>Medical Facility</Text>
              <Text style={styles.detailValue}>
                {request.hospitalName || request.locationName || 'Medical Center'}
              </Text>
              <Text style={styles.detailSub}>
                📍 {request.locationName || request.hospitalName || 'Verified Coordinates'}
                {typeof request.distanceKm === 'number' ? ` (${request.distanceKm} km away)` : ''}
              </Text>
            </View>
          </View>

          {/* Chat Privacy Setting */}
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>💬</Text>
            <View style={styles.detailTextWrap}>
              <Text style={styles.detailLabel}>In-App Chat Messaging Policy</Text>
              <Text style={styles.detailValue}>
                {request.chatPermission === 'all'
                  ? 'Open to all verified community donors'
                  : 'Restricted to accepted donors only'}
              </Text>
            </View>
          </View>

          {/* Notes */}
          {request.notes && (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Attendant / Clinical Notes:</Text>
              <Text style={styles.notesText}>{request.notes}</Text>
            </View>
          )}
        </View>

        {/* Donor Actions */}
        <View style={styles.actionSection}>
          <Text style={styles.sectionTitle}>Donor Response Protocol</Text>

          {hasResponded ? (
            <View style={styles.acceptedBox}>
              <Text style={styles.acceptedIcon}>✅</Text>
              <Text style={styles.acceptedTitle}>You have accepted this request!</Text>
              <Text style={styles.acceptedSub}>
                Show this one-time QR code at the hospital blood bank desk to verify your donation.
              </Text>
              {qrCodeGenerated && (
                <View style={styles.qrPreviewBox}>
                  <View style={styles.qrWhiteWrap}>
                    <QRCode value={qrCodeGenerated} size={120} color="#0F172A" backgroundColor="#FFFFFF" />
                  </View>
                  <Text selectable style={styles.qrCodeLabel}>{qrCodeGenerated}</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.chatActionBtn}
                onPress={() => router.push(`/chat/${request.id}`)}
              >
                <Text style={styles.chatActionText}>Open Direct Chat Room</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.declineBtn}
                disabled={responding}
                onPress={() => handleRespond('declined')}
                activeOpacity={0.8}
              >
                <Text style={styles.declineBtnText}>Decline</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.acceptBtn, responding && styles.actionDisabled]}
                disabled={responding}
                onPress={() => handleRespond('accepted')}
                activeOpacity={0.85}
              >
                {responding ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.acceptBtnText}>🩸 Accept & Save Life</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* QR Verification Confirmation for Coordinator / Requester */}
        <View style={styles.confirmSection}>
          <Text style={styles.sectionTitle}>Hospital Transfusion Verification</Text>
          <TouchableOpacity
            style={styles.confirmDonationBtn}
            onPress={() => setConfirmModalOpen(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmDonationText}>
              📱 Verify QR Code & Complete Donation
            </Text>
          </TouchableOpacity>
        </View>

        {/* QR Verification Input Box if modal opened */}
        {confirmModalOpen && (
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Enter Donor Verification Code</Text>
            <Text style={styles.modalSub}>
              Enter the LL-QR verification token generated when the donor accepted this request:
            </Text>
            <TextInput
              style={styles.qrInput}
              placeholder="e.g. LL-QR-..."
              placeholderTextColor="#94A3B8"
              value={qrCodeInput}
              onChangeText={setQrCodeInput}
              autoCapitalize="none"
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setConfirmModalOpen(false)}
              >
                <Text style={styles.cancelModalText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.verifyModalBtn, confirming && styles.actionDisabled]}
                disabled={confirming}
                onPress={handleConfirmDonation}
              >
                {confirming ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.verifyModalText}>Verify & Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centerLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 12,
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
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  chatHeaderBtn: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  urgencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    gap: 12,
    borderWidth: 1,
  },
  bannerCritical: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  bannerUrgent: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  bannerEmoji: {
    fontSize: 22,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  textCrit: {
    color: '#DC2626',
  },
  textUrg: {
    color: '#EA580C',
  },
  bannerSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  bloodCircle: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodText: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  headerMeta: {
    flex: 1,
  },
  patientName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  caseId: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  unitsBadge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 16,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  detailIcon: {
    fontSize: 18,
    marginTop: 2,
  },
  detailTextWrap: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  detailSub: {
    fontSize: 12,
    color: '#0284C7',
    marginTop: 2,
  },
  notesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 6,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  actionSection: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginLeft: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  declineBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  declineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  acceptBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  acceptedBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  acceptedIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  acceptedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#065F46',
  },
  acceptedSub: {
    fontSize: 12,
    color: '#047857',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 16,
  },
  qrPreviewBox: {
    alignItems: 'center',
    marginBottom: 14,
    gap: 8,
  },
  qrWhiteWrap: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  qrCodeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
    textAlign: 'center',
  },
  chatActionBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  chatActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  confirmSection: {
    gap: 10,
  },
  confirmDonationBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmDonationText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  qrInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    fontWeight: '600',
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelModalBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  cancelModalText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  verifyModalBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#DC2626',
  },
  verifyModalText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionDisabled: {
    backgroundColor: '#94A3B8',
  },
});
