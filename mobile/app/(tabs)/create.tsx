import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

export default function CreateTabPlaceholder() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/request/new');
  }, []);

  return <View style={{ flex: 1, backgroundColor: '#FFF9F9' }} />;
}
