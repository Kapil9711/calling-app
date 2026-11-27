import React from 'react';
import { useRouter } from 'expo-router';
import { useResponsive } from 'react-native-fluid-styles';
import { CallLogsScreen } from '../../../src/features/calls/CallLogsScreen';
import { TabletCallsSplitView } from '../../../src/features/calls/TabletCallsSplitView';
import { useCrmStore } from '../../../src/shared/store/useCrmStore';

export default function CallsRoute() {
  const r = useResponsive();
  const router = useRouter();
  const startCall = useCrmStore((s) => s.startCall);

  if (r.isTablet) {
    return (
      <TabletCallsSplitView
        onStartCall={(params) => {
          startCall(params);
        }}
      />
    );
  }

  return (
    <CallLogsScreen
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
      onStartCall={(params) => {
        startCall(params);
      }}
    />
  );
}
