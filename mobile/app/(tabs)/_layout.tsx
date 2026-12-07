import React from 'react';
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View, Platform } from 'react-native';
import Colors from '../../constants/Colors';

function TabIcon({ label, emoji, focused }: { label: string; emoji: string; focused: boolean }) {
  return (
    <View style={styles.tabIcon}>
      <Text style={[styles.emoji, focused && styles.emojiFocused]}>{emoji}</Text>
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>{label}</Text>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.bar,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🩸" label="Home" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="donors"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="👥" label="Directory" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="hospitals"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🏥" label="Hospitals" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="👤" label="Profile" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: Platform.OS === 'ios' ? 88 : 74,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: 'rgba(122, 0, 16, 0.08)',
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    shadowColor: 'rgba(122, 0, 16, 0.1)',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 21,
    marginBottom: 3,
    opacity: 0.45,
  },
  emojiFocused: {
    opacity: 1,
    transform: [{ scale: 1.12 }],
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#718096',
    letterSpacing: -0.2,
  },
  tabLabelActive: {
    color: '#7A0010',
    fontWeight: '900',
  },
});
