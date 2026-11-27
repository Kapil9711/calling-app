import React from 'react';
import { useRouter } from 'expo-router';
import { ActiveCallScreen } from '../src/features/calls/ActiveCallScreen';

export default function ActiveCallRoute() {
  const router = useRouter();

  return (
    <ActiveCallScreen
      onCallEnded={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/');
        }
      }}
    />
  );
}
