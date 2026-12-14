import React from 'react';
import ContentEditor from '../components/ContentEditor';

// What the admin can edit on the website's Our Work page (/our-work).
const SECTIONS = [
  {
    key: 'page',
    label: 'Page & visibility',
    desc: 'Turn the whole Our Work page on or off, and edit its heading.',
    toggle: true,
    note: 'When this is off, the Our Work page is hidden: its links are removed from the menu and footer, and anyone opening the page address is sent to the home page.',
    fields: [
      { name: 'eyebrow', label: 'Small heading', placeholder: 'Portfolio & Archives' },
      { name: 'title', label: 'Main heading', placeholder: 'Selected Work' },
      { name: 'text', label: 'Text under the heading', type: 'textarea', rows: 3 },
      { name: 'allLabel', label: '“All” filter button', placeholder: 'All Works', hint: 'The filter buttons are made from the projects’ categories. They show when there are two or more categories.' }
    ]
  },
  {
    key: 'projects',
    label: 'Projects',
    desc: 'The work shown on the page. Use the arrows to change the order.',
    fields: [
      { name: 'items', label: 'Projects', type: 'items', itemLabel: 'Project', max: 60, itemFields: [
        { name: 'image', label: 'Photo', type: 'image' },
        { name: 'title', label: 'Project name' },
        { name: 'category', label: 'Category', placeholder: 'Packaging', hint: 'Projects with the same category are grouped under one filter button. Type it the same way each time.' },
        { name: 'client', label: 'Client (optional)' },
        { name: 'year', label: 'Year (optional)', placeholder: '2026' },
        { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
        { name: 'specs', label: 'Specifications', type: 'textarea', rows: 4, hint: 'One per line, e.g. “2mm Kappa Board”. Shown as small tags.' }
      ] }
    ]
  },
  {
    key: 'cta',
    label: 'Bottom banner',
    desc: 'The dark box at the end of the page, and the button in a project’s popup.',
    toggle: true,
    fields: [
      { name: 'title', label: 'Heading' },
      { name: 'text', label: 'Text', type: 'textarea', rows: 3 },
      { name: 'buttonText', label: 'Button text' },
      { name: 'buttonLink', label: 'Button link', placeholder: '/project-brief', hint: 'A page of this website (e.g. /contact) or a full web address.' },
      { name: 'projectButtonText', label: 'Button in a project’s popup', placeholder: 'Request Similar Project' }
    ]
  }
];

export default function OurWorkContent() {
  return (
    <ContentEditor
      contentKey="ourWork"
      pageName="Our Work"
      description="Manage the projects on the website's Our Work page, or hide the page."
      websitePath="/our-work"
      sections={SECTIONS}
    />
  );
}
