import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

// ─── Illustration 1: Blood Donation Scene with Recliner Lounge Chair & Doctor (Become a donor) ───
function DonationSceneArt() {
  return (
    <View style={artStyles.wrap}>
      <Svg width={300} height={250} viewBox="0 0 300 250" fill="none">
        <Circle cx="150" cy="130" r="100" fill="#FEE2E2" opacity={0.7} />

        {/* IV Pole & Blood Bag */}
        <Line x1="120" y1="35" x2="120" y2="190" stroke="#7A8B99" strokeWidth="3" />
        <Line x1="100" y1="45" x2="140" y2="45" stroke="#7A8B99" strokeWidth="2" />
        {/* Blood wall art */}
        <Rect x="65" y="50" width="34" height="28" rx="3" stroke="#4A5568" strokeWidth="1.8" fill="#FFFFFF" />
        <Path d="M78 68C78 68 74 63 74 60C74 58 76 56 78 56C80 56 82 58 82 60C82 63 78 68 78 68Z" fill="#B91C1C" />
        <Path d="M86 68C86 68 83 64 83 62C83 60.5 84.5 59 86 59C87.5 59 89 60.5 89 62C89 64 86 68 86 68Z" fill="#B91C1C" />

        {/* IV Blood Bag with Dark Red fluid */}
        <Rect x="110" y="55" width="20" height="28" rx="4" fill="#FFFFFF" stroke="#4A5568" strokeWidth="1.5" />
        <Rect x="112" y="63" width="16" height="18" rx="2" fill="#B91C1C" />
        <Rect x="116" y="68" width="8" height="3" fill="#FFFFFF" />
        <Path d="M120 83C120 115 135 130 130 148" stroke="#B91C1C" strokeWidth="2.2" strokeLinecap="round" />

        {/* Medical Reclining Lounge Chair */}
        <Rect x="110" y="185" width="46" height="28" rx="6" fill="#5A6578" />
        <Rect x="95" y="210" width="76" height="10" rx="5" fill="#475569" />
        <Path
          d="M50 135C60 120 78 113 90 130L145 165C165 175 205 175 230 165L238 180C200 200 155 195 130 180L75 147C60 137 52 143 50 135Z"
          fill="#68C4B4"
        />

        {/* Patient Resting */}
        <Path d="M130 165L190 173L225 167L228 181L185 185L125 175Z" fill="#2B4C7E" />
        <Rect x="222" y="165" width="16" height="18" rx="4" fill="#5D4037" />
        <Path d="M95 150C100 140 118 147 135 160L125 177L90 163Z" fill="#F472B6" />
        <Path d="M105 151L135 147" stroke="#E2B19F" strokeWidth="7" strokeLinecap="round" />
        <Circle cx="88" cy="130" r="10" fill="#E2B19F" />
        <Path d="M80 127C78 119 85 115 95 119C95 119 90 130 80 127Z" fill="#7C2D12" />

        {/* Doctor in Blue Scrubs giving Thumbs Up */}
        <Rect x="180" y="140" width="15" height="48" rx="4" fill="#38BDF8" />
        <Rect x="198" y="140" width="15" height="48" rx="4" fill="#38BDF8" />
        <Path d="M172 90L215 90L218 143L170 143Z" fill="#0EA5E9" />
        <Path d="M172 103L152 113L154 107" stroke="#F1C2AF" strokeWidth="6" strokeLinecap="round" />
        <Circle cx="152" cy="107" r="4" fill="#F1C2AF" />
        <Line x1="152" y1="105" x2="152" y2="99" stroke="#F1C2AF" strokeWidth="3" strokeLinecap="round" />
        <Circle cx="196" cy="75" r="12" fill="#F1C2AF" />
        <Path d="M186 73C186 63 196 61 206 67C208 75 196 77 186 73Z" fill="#1E293B" />
      </Svg>
    </View>
  );
}

// ─── Illustration 2: Clean Two Hands Blood Stream Motif (Screen 2: Everyone Could Be A Hero) ───
function HelpingHandsHeroArt() {
  return (
    <View style={artStyles.wrap}>
      <Svg width={300} height={250} viewBox="0 0 300 250" fill="none">
        <Circle cx="150" cy="130" r="95" fill="#FEE2E2" opacity={0.7} />

        {/* Upper Hand with Red Vein */}
        <Path
          d="M35 70C50 82 78 105 95 118C108 126 120 120 125 110C128 100 115 88 100 78C82 62 60 52 45 42L35 70Z"
          fill="#E7C7BB"
        />
        <Path
          d="M40 55C60 70 85 92 110 108C118 112 124 110 128 105"
          stroke="#B91C1C"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Blood Brick being placed */}
        <Rect x="120" y="102" width="34" height="24" rx="4" fill="#B91C1C" />

        {/* Lower Receiving Hand with Red Vein */}
        <Path
          d="M265 145C250 133 222 110 205 97C192 89 180 95 175 105C172 115 185 127 200 137C218 153 240 163 255 173L265 145Z"
          fill="#DFBFB2"
        />
        <Path
          d="M260 160C240 145 215 123 190 107C182 103 176 105 172 110"
          stroke="#B91C1C"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Receiving Blood Brick */}
        <Rect x="146" y="124" width="34" height="24" rx="4" fill="#991B1B" />
      </Svg>
    </View>
  );
}

const artStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
});

// ─── Minimal Dark Red Startup Motion Animation ───
function StartupMotionSplash({ onFinish }: { onFinish: () => void }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringScale1 = useRef(new Animated.Value(0.9)).current;
  const ringOpacity1 = useRef(new Animated.Value(0.8)).current;
  const ringScale2 = useRef(new Animated.Value(0.9)).current;
  const ringOpacity2 = useRef(new Animated.Value(0.8)).current;
  const ecgOpacity = useRef(new Animated.Value(0)).current;
  const splashFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Subtle Heartbeat pulse
    const heartbeat = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.1, duration: 180, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 180, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 160, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 220, useNativeDriver: true }),
        Animated.delay(1000),
      ])
    );

    // 2. Pulse Rings
    const ring1 = Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale1, { toValue: 2.5, duration: 2000, useNativeDriver: true }),
        Animated.timing(ringOpacity1, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ])
    );

    const ring2Timeout = setTimeout(() => {
      Animated.loop(
        Animated.parallel([
          Animated.timing(ringScale2, { toValue: 2.5, duration: 2000, useNativeDriver: true }),
          Animated.timing(ringOpacity2, { toValue: 0, duration: 2000, useNativeDriver: true }),
        ])
      ).start();
    }, 700);

    // 3. ECG Line appearance
    Animated.timing(ecgOpacity, { toValue: 1, duration: 600, delay: 300, useNativeDriver: true }).start();

    heartbeat.start();
    ring1.start();

    // Auto dismiss after 2.2 seconds
    const dismissTimer = setTimeout(() => {
      Animated.timing(splashFade, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        onFinish();
      });
    }, 2200);

    return () => {
      clearTimeout(ring2Timeout);
      clearTimeout(dismissTimer);
      heartbeat.stop();
      ring1.stop();
    };
  }, []);

  const handleTap = () => {
    Animated.timing(splashFade, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      onFinish();
    });
  };

  return (
    <Animated.View style={[splashStyles.container, { opacity: splashFade }]}>
      <TouchableOpacity
        style={splashStyles.touchArea}
        activeOpacity={1}
        onPress={handleTap}
      >
        <Animated.View
          style={[
            splashStyles.pulseRing,
            { transform: [{ scale: ringScale1 }], opacity: ringOpacity1 },
          ]}
        />
        <Animated.View
          style={[
            splashStyles.pulseRing,
            { transform: [{ scale: ringScale2 }], opacity: ringOpacity2 },
          ]}
        />

        <Animated.View
          style={[
            splashStyles.iconBadge,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
            <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
            <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
          </Svg>
        </Animated.View>

        <Text style={splashStyles.brandTitle}>
          Life<Text style={{ color: '#B91C1C' }}>Link</Text>
        </Text>

        <Animated.View style={[splashStyles.ecgContainer, { opacity: ecgOpacity }]}>
          <Svg width={140} height={24} viewBox="0 0 140 24">
            <Path
              d="M 0 12 L 45 12 L 55 4 L 63 20 L 73 2 L 83 18 L 90 12 L 140 12"
              stroke="#B91C1C"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();

  // Startup Motion Splash State
  const [showSplash, setShowSplash] = useState(true);

  // Slide 0: Become a donor (Screen 1)
  // Slide 1: EVERYONE COULD BE A HERO / Login (Screen 2)
  const [slide, setSlide] = useState<0 | 1>(0);

  const handleNext = () => {
    if (slide === 0) {
      setSlide(1);
    } else {
      router.replace('/login');
    }
  };

  const handleSkip = () => {
    router.replace('/login');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {showSplash && (
          <StartupMotionSplash onFinish={() => setShowSplash(false)} />
        )}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {/* Top App Brand & Navigation Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                if (slide > 0) setSlide(0);
              }}
              disabled={slide === 0}
            >
              <Text style={[styles.backIcon, slide === 0 && { opacity: 0 }]}>❮</Text>
            </TouchableOpacity>

            {/* LifeLink Brand Name */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: '#B91C1C',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                  <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" fill="#FFFFFF" />
                  <Path d="M10 8.5a2.5 2.5 0 0 0-2 2.4" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
                </Svg>
              </View>
              <Text style={styles.brandTitle}>
                Life<Text style={styles.brandTitleRuby}>Link</Text>
              </Text>
            </View>

            <TouchableOpacity onPress={handleSkip}>
              <Text style={styles.skipButtonText}>Skip</Text>
            </TouchableOpacity>
          </View>

          {/* Center Illustration Artwork */}
          <View style={styles.centerArtContainer}>
            {slide === 0 ? <DonationSceneArt /> : <HelpingHandsHeroArt />}
          </View>

          {/* Content Section */}
          <View style={styles.contentSection}>
            {slide === 0 ? (
              <>
                <Text style={styles.headlineText}>Your blood can{'\n'}save lives</Text>
                <Text style={styles.subtitleText}>
                  Connecting certified volunteer donors with patients in urgent need within 15 minutes.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.heroAllCapsTitle}>EVERYONE COULD{'\n'}BE A HERO</Text>
                <Text style={styles.subtitleText}>
                  Saving lives, spreading smiles. Every drop counts in emergency care.
                </Text>
              </>
            )}

            {/* Indicator Dots Bar */}
            <View style={styles.dotsBar}>
              <View style={[styles.dotPill, slide === 0 ? styles.dotPillActive : styles.dotPillInactive]} />
              <View style={[styles.dotPill, slide === 1 ? styles.dotPillActive : styles.dotPillInactive]} />
            </View>
          </View>

          {/* Bottom Action Button matching User Screenshot */}
          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={styles.primaryRubyButton}
              onPress={handleNext}
              activeOpacity={0.88}
            >
              <Text style={styles.primaryRubyButtonText}>
                {slide === 0 ? 'Become a donor' : 'Login'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backButton: {
    padding: 6,
    minWidth: 40,
  },
  backIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333333',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: -0.5,
  },
  brandTitleRuby: {
    color: '#B91C1C',
  },
  skipButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
    minWidth: 40,
    textAlign: 'right',
  },

  centerArtContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  contentSection: {
    paddingHorizontal: 28,
    alignItems: 'center',
    marginBottom: 20,
  },
  headlineText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    lineHeight: 33,
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  heroAllCapsTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#B91C1C',
    textAlign: 'center',
    lineHeight: 31,
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  subtitleText: {
    fontSize: 13.5,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 12,
    marginBottom: 24,
  },

  dotsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dotPill: {
    height: 5,
    borderRadius: 3,
  },
  dotPillActive: {
    width: 26,
    backgroundColor: '#B91C1C',
  },
  dotPillInactive: {
    width: 7,
    backgroundColor: '#E5E7EB',
  },

  bottomBar: {
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
  primaryRubyButton: {
    backgroundColor: '#B91C1C',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 20px rgba(185, 28, 28, 0.35)',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
    }),
  },
  primaryRubyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

const splashStyles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F9FAFB',
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchArea: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(185, 28, 28, 0.12)',
  },
  iconBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 10px 24px rgba(185, 28, 28, 0.28)',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 12,
        elevation: 6,
      },
    }),
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: -0.5,
    marginTop: 18,
  },
  ecgContainer: {
    width: 140,
    height: 24,
    marginTop: 14,
  },
});
