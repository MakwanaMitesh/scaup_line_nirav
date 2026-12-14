import React from 'react';
import ContentEditor from '../components/ContentEditor';
import { LEGAL_SECTIONS } from './legalSections';

export default function TermsPageContent() {
  return (
    <ContentEditor
      contentKey="terms"
      pageName="Terms & Conditions"
      description="Change the text of the website's Terms & Conditions page."
      websitePath="/terms-and-conditions"
      sections={LEGAL_SECTIONS}
    />
  );
}
