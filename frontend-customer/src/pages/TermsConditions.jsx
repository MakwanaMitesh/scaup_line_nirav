import React from 'react';
import LegalPage from '../theme3/LegalPage';
import TERMS_DEFAULTS from '../content/termsDefaults';

// Terms & Conditions page (/terms-and-conditions). The text is edited in the
// admin: Content Management → Terms & Conditions.
export default function TermsConditions() {
  return <LegalPage contentKey="terms" defaults={TERMS_DEFAULTS} navLabel="Terms" />;
}
