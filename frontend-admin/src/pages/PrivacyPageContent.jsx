import React from 'react';
import ContentEditor from '../components/ContentEditor';
import { LEGAL_SECTIONS } from './legalSections';

export default function PrivacyPageContent() {
  return (
    <ContentEditor
      contentKey="privacy"
      pageName="Privacy & Policies"
      description="Change the text of the website's Privacy & Policies page."
      websitePath="/privacy-policy"
      sections={LEGAL_SECTIONS}
    />
  );
}
