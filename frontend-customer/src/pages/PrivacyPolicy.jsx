import React from 'react';
import LegalPage from '../theme3/LegalPage';
import PRIVACY_DEFAULTS from '../content/privacyDefaults';

// Privacy & Policies page (/privacy-policy, /policies). The text is edited in
// the admin: Content Management → Privacy & Policies.
export default function PrivacyPolicy() {
  return <LegalPage contentKey="privacy" defaults={PRIVACY_DEFAULTS} navLabel="Policies" />;
}
