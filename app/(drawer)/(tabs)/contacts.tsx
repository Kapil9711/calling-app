import React from 'react';
import { useRouter } from 'expo-router';
import { useResponsive } from 'react-native-fluid-styles';
import { ContactsListScreen } from '../../../src/features/contacts/ContactsListScreen';
import { useCrmStore } from '../../../src/shared/store/useCrmStore';

export default function ContactsRoute() {
  const router = useRouter();
  const r = useResponsive();
  const startCall = useCrmStore((s) => s.startCall);

  return (
    <ContactsListScreen
      embeddedInTablet={r.isTablet}
      onStartCall={(params) => {
        startCall(params);
        router.push('/active-call');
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
