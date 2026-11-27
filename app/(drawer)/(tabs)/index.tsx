import React from 'react';
import { useRouter } from 'expo-router';
import { useResponsive } from 'react-native-fluid-styles';
import { DashboardScreen } from '../../../src/features/dashboard/DashboardScreen';
import { useCrmStore } from '../../../src/shared/store/useCrmStore';

export default function DashboardRoute() {
  const router = useRouter();
  const r = useResponsive();
  const startCall = useCrmStore((s) => s.startCall);

  const handleNavigateTab = (tab: 'Dashboard' | 'Calls' | 'Dialer' | 'Contacts' | 'Callbacks') => {
    switch (tab) {
      case 'Dashboard':
        router.navigate('/');
        break;
      case 'Calls':
        router.navigate('/calls');
        break;
      case 'Callbacks':
        router.navigate('/callbacks');
        break;
      case 'Dialer':
        router.navigate('/dialer');
        break;
      case 'Contacts':
        router.navigate('/contacts');
        break;
    }
  };

  return (
    <DashboardScreen
      embeddedInTablet={r.isTablet}
      onNavigateTab={handleNavigateTab}
      onStartCall={(params) => {
        startCall(params);
      }}
      onOpenContactDetail={(params) => {
        router.push({
          pathname: '/contact/[id]',
          params: {
            id: params.contactId ?? 'unknown',
            phone: params.phone ?? '',
            contactName: params.contactName ?? '',
          },
        });
      }}
    />
  );
}
