import React from 'react';
import {
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

function BloodDropVector({ size = 52 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.15} viewBox="0 0 32 38" fill="none">
      <Path
        d="M16 2.5 C16 2.5 5 15.8 5 24.2 C5 30.5 9.9 35.5 16 35.5 C22.1 35.5 27 30.5 27 24.2 C27 15.8 16 2.5 16 2.5 Z"
        fill="#DC2626"
        stroke="#23080F"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 22.5 C9.5 18 13 11 15 8"
        stroke="rgba(255, 255, 255, 0.45)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <Path
        d="M10.5 26.5 C11 29.5 13.5 32 16 32.5"
        stroke="rgba(255, 255, 255, 0.25)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function GoogleIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <Path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <Path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </Svg>
  );
}

function PhoneIcon({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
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

export default function AuthChoiceScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Brand Hero */}
        <View style={s.heroSection}>
          <View style={s.iconGlowBadge}>
            <BloodDropVector size={48} />
          </View>
          <Text style={s.brandTitle}>LifeLink</Text>
          <Text style={s.brandSlogan}>Real-Time Blood Emergency Network</Text>
          <Text style={s.brandSubtitle}>
            Connecting blood donors and hospitals across Pakistan with instant GPS matching.
          </Text>
        </View>

        {/* Auth CTA Actions */}
        <View style={s.actionsCard}>
          {/* Sign in with Google */}
          <TouchableOpacity
            style={s.googleBtn}
            onPress={() => router.replace('/(tabs)')}
            activeOpacity={0.85}
          >
            <GoogleIcon size={20} />
            <Text style={s.googleBtnText}>Sign in with Google</Text>
          </TouchableOpacity>

          {/* Continue with Phone OTP */}
          <TouchableOpacity
            style={s.phoneBtn}
            onPress={() => router.push('/(auth)/phone-otp')}
            activeOpacity={0.88}
          >
            <PhoneIcon size={19} color="#FFFFFF" />
            <Text style={s.phoneBtnText}>Continue with Phone Number</Text>
          </TouchableOpacity>

          {/* Divider */}
          <View style={s.dividerRow}>
            <View style={s.dividerLine} />
            <Text style={s.dividerText}>or</Text>
            <View style={s.dividerLine} />
          </View>

          {/* Email / Password / Hero Registration */}
          <TouchableOpacity
            style={s.emailBtn}
            onPress={() => router.push('/login')}
            activeOpacity={0.85}
          >
            <Text style={s.emailBtnText}>Sign in with Email & Password</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <Text style={s.footerNote}>
          By continuing, you agree to LifeLink's Terms of Humanitarian Service.
        </Text>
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
    paddingHorizontal: 22,
    justifyContent: 'space-between',
    paddingVertical: 20,
    maxWidth: 420,
    alignSelf: 'center',
    width: '100%',
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 40,
  },
  iconGlowBadge: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#6B1B2A',
    borderWidth: 1.5,
    borderColor: '#882236',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
      },
    }),
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  brandSlogan: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E11D48',
    letterSpacing: 0.5,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#D1B8BE',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 16,
    lineHeight: 18,
  },
  actionsCard: {
    backgroundColor: '#230B12',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#38121D',
    ...Platform.select({
      web: {
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#260B12',
    borderWidth: 1.2,
    borderColor: '#3D131F',
    borderRadius: 999,
    paddingVertical: 14,
    gap: 12,
    marginBottom: 12,
  },
  googleBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  phoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E11D48',
    borderRadius: 999,
    paddingVertical: 14,
    gap: 10,
    ...Platform.select({
      web: {
        boxShadow: '0 6px 18px rgba(225, 29, 72, 0.3)',
      },
    }),
  },
  phoneBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#38121D',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 11,
    color: '#9C7D85',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  emailBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#260B12',
    borderWidth: 1,
    borderColor: '#3D131F',
  },
  emailBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#D1B8BE',
  },
  footerNote: {
    fontSize: 11,
    color: '#9C7D85',
    textAlign: 'center',
    lineHeight: 15,
  },
});
