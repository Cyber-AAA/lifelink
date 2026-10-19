import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { socketService } from '../services/socket';

// Prevent splash screen auto-hiding
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  // App-Wide Real-Time Emergency Alert Handler
  useEffect(() => {
    const socket = socketService.getSocket();
    if (socket) {
      socket.on('emergency:alert', (data: any) => {
        Alert.alert(
          `CRITICAL: ${data.request?.bloodGroup || 'Blood'} Needed!`,
          `Emergency at ${data.request?.hospitalName || 'Nearby Hospital'}. You are ${data.distanceKm || '1.2'} km away. Can you donate?`,
          [
            { text: 'Decline', style: 'cancel' },
            {
              text: 'View Request',
              onPress: () => router.push(`/request/${data.request?.id || 'REQ-101'}`),
            },
          ]
        );
      });

      socket.on('badge:earned', ({ message }: any) => {
        Alert.alert('🏅 Milestone Reached!', message || 'You earned a new LifeLink Donor badge!');
      });
    }

    return () => {
      socket?.off('emergency:alert');
      socket?.off('badge:earned');
    };
  }, []);

  if (!loaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#F9FAFB' },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="request/new" />
        <Stack.Screen name="request/[id]" />
        <Stack.Screen name="chat/[requestId]" />
        <Stack.Screen name="qr/display" />
        <Stack.Screen name="qr/scan" />
      </Stack>
    </>
  );
}
