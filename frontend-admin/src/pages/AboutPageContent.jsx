import React from 'react';
import ContentEditor, { RICH_HINT } from '../components/ContentEditor';

const PARAGRAPH_HINT = 'Leave an empty line between paragraphs.';

// What each section of the About page lets the admin edit.
const SECTIONS = [
  {
    key: 'intro',
    label: 'Introduction',
    desc: 'The top of the About page.',
    fields: [
      { name: 'eyebrow', label: 'Small heading', placeholder: 'About SCAUP LINE' },
      { name: 'title', label: 'Main heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'text', label: 'Text', type: 'textarea', rows: 6, hint: PARAGRAPH_HINT },
      { name: 'statement', label: 'Highlighted line', type: 'textarea', rows: 2, hint: 'Shown in a larger font after the text above.' },
      { name: 'textAfter', label: 'Text after the highlighted line', type: 'textarea', rows: 4, hint: PARAGRAPH_HINT },
      { name: 'goalLead', label: 'Goal — first words', placeholder: 'Our goal is simple:' },
      { name: 'goal', label: 'Goal — gold text', type: 'textarea', rows: 2 }
    ]
  },
  {
    key: 'services',
    label: 'What We Do',
    desc: 'Numbered services (01, 02, 03).',
    toggle: true,
    fields: [
      { name: 'title', label: 'Heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'text', label: 'Text under the heading', type: 'textarea', rows: 2 },
      { name: 'items', label: 'Services', type: 'items', itemLabel: 'Service', max: 6, itemFields: [
        { name: 'title', label: 'Title' },
        { name: 'text', label: 'Text', type: 'textarea', rows: 3 }
      ] }
    ]
  },
  {
    key: 'onePlace',
    label: 'One Place',
    desc: 'Dark section: “One Place. Complete Solution.”',
    toggle: true,
    fields: [
      { name: 'title', label: 'Heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'text', label: 'Text', type: 'textarea', rows: 6, hint: PARAGRAPH_HINT }
    ]
  },
  {
    key: 'process',
    label: 'How We Work',
    desc: 'Numbered steps of the process.',
    toggle: true,
    fields: [
      { name: 'title', label: 'Heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'items', label: 'Steps', type: 'items', itemLabel: 'Step', max: 12, itemFields: [
        { name: 'title', label: 'Title' },
        { name: 'text', label: 'Text', type: 'textarea', rows: 2 }
      ] }
    ]
  },
  {
    key: 'commitment',
    label: 'Our Commitment',
    desc: 'Centred text section.',
    toggle: true,
    fields: [
      { name: 'title', label: 'Heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'text', label: 'Text', type: 'textarea', rows: 6, hint: PARAGRAPH_HINT }
    ]
  },
  {
    key: 'promise',
    label: 'Our Promise',
    desc: 'Large quote at the end of the page.',
    toggle: true,
    fields: [
      { name: 'eyebrow', label: 'Small heading' },
      { name: 'quote', label: 'Quote', type: 'textarea', rows: 3, hint: RICH_HINT },
      { name: 'signature', label: 'Line under the quote' }
    ]
  }
];

export default function AboutPageContent() {
  return (
    <ContentEditor
      contentKey="about"
      pageName="About Page"
      description="Change the text of the website's About page."
      websitePath="/about-us"
      sections={SECTIONS}
    />
  );
}
