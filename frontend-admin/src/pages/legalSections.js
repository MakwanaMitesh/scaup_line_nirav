import { RICH_HINT } from '../components/ContentEditor';

// Editable sections shared by the Privacy & Policies and Terms & Conditions
// pages; both use the same layout on the website.
export const LEGAL_SECTIONS = [
  {
    key: 'page',
    label: 'Page heading',
    desc: 'The top of the page.',
    fields: [
      { name: 'eyebrow', label: 'Small heading' },
      { name: 'title', label: 'Main heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'intro', label: 'Introduction (optional)', type: 'textarea', rows: 3, hint: 'Shown under the heading. Leave empty to hide it.' },
      { name: 'lastUpdated', label: 'Last updated', placeholder: 'December 10, 2026', hint: 'Shown as “Last updated: …”. Change it when you change the text.' }
    ]
  },
  {
    key: 'policies',
    label: 'Sections',
    desc: 'Each section gets a number (I, II, III…) and appears in the contents list.',
    fields: [
      { name: 'items', label: 'Sections', type: 'items', itemLabel: 'Section', max: 30, itemFields: [
        { name: 'title', label: 'Title' },
        { name: 'text', label: 'Points', type: 'textarea', rows: 8, hint: 'One point per line. Start a line with “- ” to make it a sub-point of the line above. A single line is shown as a paragraph.' }
      ] }
    ]
  }
];
