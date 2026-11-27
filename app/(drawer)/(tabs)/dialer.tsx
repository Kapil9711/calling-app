import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useResponsive } from 'react-native-fluid-styles';
import { DialerScreen } from '../../../src/features/dialer/DialerScreen';
import { useCrmStore } from '../../../src/shared/store/useCrmStore';

export default function DialerRoute() {
  const router = useRouter();
  const r = useResponsive();
  const { prefillPhone } = useLocalSearchParams<{ prefillPhone?: string }>();
  const startCall = useCrmStore((s) => s.startCall);

  return (
    <DialerScreen
      embeddedInTablet={r.isTablet}
      prefillPhone={prefillPhone}
      onStartCall={(params) => {
        startCall(params);
        router.push('/active-call');
      }}
    />
  );
}
