import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ContactDetailScreen } from '../../src/features/contacts/ContactDetailScreen';
import { useCrmStore } from '../../src/shared/store/useCrmStore';

export default function ContactDetailRoute() {
  const router = useRouter();
  const { id, phone, contactName } = useLocalSearchParams<{
    id: string;
    phone?: string;
    contactName?: string;
  }>();
  const startCall = useCrmStore((s) => s.startCall);

  return (
    <ContactDetailScreen
      contactId={id && id !== 'unknown' ? id : null}
      phone={phone}
      contactName={contactName}
      onBack={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/calls');
        }
      }}
      onStartCall={(params) => {
        startCall(params);
        router.push('/active-call');
      }}
    />
  );
}
