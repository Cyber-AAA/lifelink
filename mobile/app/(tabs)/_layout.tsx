import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

function HomeNavIcon({ color = '#9CA3AF' }: { color?: string }) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 10.2L12 3.5l8.5 6.7V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-8.8Z"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 14v4"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function DonorsNavIcon({ color = '#9CA3AF' }: { color?: string }) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="9" cy="7" r="4" stroke={color} strokeWidth="1.9" />
      <Path
        d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function HospitalNavIcon({ color = '#9CA3AF' }: { color?: string }) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <Path
        d="M9 10h6M12 7v6"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function ProfileNavIcon({ color = '#9CA3AF' }: { color?: string }) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth="1.9" />
    </Svg>
  );
}

function CustomFloatingDock({ state }: any) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const currentRoute = state.routes[state.index]?.name;

  return (
    <View
      style={[styles.dockWrapper, { bottom: Math.max(insets.bottom + 8, 16) }]}
      pointerEvents="box-none"
    >
      <View style={styles.dockContainer}>
        {/* 1. Home */}
        <TouchableOpacity
          style={styles.tabSlot}
          onPress={() => router.push('/(tabs)')}
          activeOpacity={0.75}
        >
          <HomeNavIcon color={currentRoute === 'index' ? '#B91C1C' : '#9CA3AF'} />
          <Text style={[styles.tabLabel, currentRoute === 'index' && styles.tabLabelFocused]}>
            Home
          </Text>
        </TouchableOpacity>

        {/* 2. Donors */}
        <TouchableOpacity
          style={styles.tabSlot}
          onPress={() => router.push('/(tabs)/donors')}
          activeOpacity={0.75}
        >
          <DonorsNavIcon color={currentRoute === 'donors' ? '#B91C1C' : '#9CA3AF'} />
          <Text style={[styles.tabLabel, currentRoute === 'donors' && styles.tabLabelFocused]}>
            Donors
          </Text>
        </TouchableOpacity>

        {/* 3. Center + (Emergency Request) */}
        <TouchableOpacity
          style={styles.centerSlot}
          onPress={() => router.push('/request/new')}
          activeOpacity={0.88}
        >
          <View style={styles.centerBtn}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path
                d="M12 5v14M5 12h14"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        </TouchableOpacity>

        {/* 4. Hospitals */}
        <TouchableOpacity
          style={styles.tabSlot}
          onPress={() => router.push('/(tabs)/hospitals')}
          activeOpacity={0.75}
        >
          <HospitalNavIcon color={currentRoute === 'hospitals' ? '#B91C1C' : '#9CA3AF'} />
          <Text style={[styles.tabLabel, currentRoute === 'hospitals' && styles.tabLabelFocused]}>
            Hospitals
          </Text>
        </TouchableOpacity>

        {/* 5. Profile */}
        <TouchableOpacity
          style={styles.tabSlot}
          onPress={() => router.push('/(tabs)/profile')}
          activeOpacity={0.75}
        >
          <ProfileNavIcon color={currentRoute === 'profile' ? '#B91C1C' : '#9CA3AF'} />
          <Text style={[styles.tabLabel, currentRoute === 'profile' && styles.tabLabelFocused]}>
            Profile
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomFloatingDock {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="donors" options={{ title: 'Donors' }} />
      <Tabs.Screen name="hospitals" options={{ title: 'Hospitals' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      <Tabs.Screen name="create" options={{ href: null }} />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    bottom: 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '92%',
    maxWidth: 420,
    height: 64,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ECECEC',
    paddingHorizontal: 8,
    ...Platform.select({
      web: {
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04)',
      },
      default: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 14,
        elevation: 8,
      },
    }),
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: '100%',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    textAlign: 'center',
  },
  tabLabelFocused: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  centerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        boxShadow: '0 6px 16px rgba(185, 28, 28, 0.38)',
        cursor: 'pointer',
      },
      default: {
        shadowColor: '#B91C1C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.38,
        shadowRadius: 8,
        elevation: 6,
      },
    }),
  },
});
