import React from 'react';
import { useRouter } from 'expo-router';
import { CallbacksScreen } from '../../../src/features/callbacks/CallbacksScreen';
import { useCrmStore } from '../../../src/shared/store/useCrmStore';

export default function CallbacksRoute() {
  const router = useRouter();
  const startCall = useCrmStore((s) => s.startCall);

  return (
    <CallbacksScreen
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
