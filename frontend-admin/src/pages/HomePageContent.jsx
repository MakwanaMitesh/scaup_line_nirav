import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import ContentEditor, { RICH_HINT } from '../components/ContentEditor';

// What each section of the Home page lets the admin edit.
const SECTIONS = [
  {
    key: 'hero',
    label: 'Banner',
    desc: 'The large dark section at the top of the Home page.',
    toggle: true,
    fields: [
      { name: 'eyebrow', label: 'Small heading', placeholder: 'Bespoke Print & Packaging Atelier' },
      { name: 'title', label: 'Main heading', type: 'textarea', rows: 3, hint: RICH_HINT },
      { name: 'subtitle', label: 'Description', type: 'textarea', rows: 2 },
      { name: 'primaryButton', label: 'Main button text', hint: 'Scrolls down to the collection. Leave empty to hide.' },
      { name: 'secondaryButton', label: 'WhatsApp link text', hint: 'Opens WhatsApp. Leave empty to hide.' },
      { name: 'whatsappMessage', label: 'WhatsApp message', type: 'textarea', rows: 2, hint: 'Pre-filled message when the customer taps the WhatsApp link.' },
      { group: 'Large photo' },
      { name: 'mainImage', label: 'Photo', previewName: 'Large photo', type: 'image', hint: 'When empty, a category cover photo is shown.' },
      { name: 'mainCaption', label: 'Caption under the photo' },
      { name: 'mainLink', label: 'Photo link', placeholder: '/category/wedding-card', hint: 'A page of this site (e.g. /services) or a full web address.' },
      { group: 'Small photo' },
      { name: 'secondImage', label: 'Photo', previewName: 'Small photo', type: 'image', hint: 'When empty, a category cover photo is shown.' },
      { name: 'secondLink', label: 'Photo link', placeholder: '/category/visiting-card' }
    ]
  },
  {
    key: 'ribbon',
    label: 'Category Ribbon',
    desc: 'The moving strip of category names under the banner.',
    toggle: true,
    note: 'The names come from Business Management → Categories.',
    fields: []
  },
  {
    key: 'collection',
    label: 'Collection',
    desc: 'Heading above the list of categories.',
    note: 'The categories shown, with their photos, come from Business Management → Categories.',
    fields: [
      { name: 'eyebrow', label: 'Small heading' },
      { name: 'title', label: 'Heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'searchPlaceholder', label: 'Search box text' }
    ]
  },
  {
    key: 'philosophy',
    label: 'Our Philosophy',
    desc: 'Quote with numbered points.',
    toggle: true,
    fields: [
      { name: 'eyebrow', label: 'Small heading' },
      { name: 'quote', label: 'Quote', type: 'textarea', rows: 3, hint: RICH_HINT },
      { name: 'items', label: 'Points', type: 'items', itemLabel: 'Point', max: 8, itemFields: [
        { name: 'title', label: 'Title' },
        { name: 'text', label: 'Text', type: 'textarea', rows: 2 }
      ] }
    ]
  },
  {
    key: 'parent',
    label: 'Parent Company',
    desc: 'SCAUP LINE is a part of Samarpan Design.',
    toggle: true,
    fields: [
      { name: 'title', label: 'Big heading' },
      { name: 'tagline', label: 'Line under the heading' },
      { name: 'lead', label: 'Text before the company name', placeholder: 'SCAUP LINE is a part of' },
      { name: 'companyName', label: 'Company name' },
      { name: 'text', label: 'Description' },
      { name: 'buttonText', label: 'Link text', hint: 'Leave empty to hide the link.' },
      { name: 'url', label: 'Link address', placeholder: 'https://www.samarpandesign.com' }
    ]
  },
  {
    key: 'cta',
    label: 'Call to Action',
    desc: '“Begin your commission” block above the footer.',
    toggle: true,
    note: 'This block is shown at the bottom of every page, not only the Home page.',
    fields: [
      { name: 'eyebrow', label: 'Small heading' },
      { name: 'title', label: 'Heading', type: 'textarea', rows: 2, hint: RICH_HINT },
      { name: 'text', label: 'Description', type: 'textarea', rows: 2 },
      { name: 'primaryButton', label: 'Main button text', hint: 'Leave empty to hide.' },
      { name: 'primaryLink', label: 'Main button link', placeholder: '/project-brief' },
      { name: 'secondaryButton', label: 'WhatsApp button text', hint: 'Leave empty to hide.' },
      { name: 'whatsappMessage', label: 'WhatsApp message', type: 'textarea', rows: 2 }
    ]
  },
  {
    key: 'footer',
    label: 'Footer',
    desc: 'Text next to the logo at the bottom of every page.',
    note: 'Address, phone, email and logo come from Reports & Settings → Settings.',
    fields: [
      { name: 'tagline', label: 'Tagline', type: 'textarea', rows: 2 }
    ]
  }
];

export default function HomePageContent() {
  const [categories, setCategories] = useState([]);

  // Active categories, to show which photos the Banner uses when none is uploaded
  // (same rule as the website: 2nd category large, 1st category small).
  useEffect(() => {
    axios.get('/api/categories').then((res) => setCategories(res.data.data || [])).catch(() => {});
  }, []);
  const fallbacks = useMemo(() => {
    const cover = (c) => c && (c.coverImage || c.images?.[0]?.imageUrl);
    const main = categories[1] || categories[0];
    const second = categories[0];
    return {
      hero: {
        mainImage: cover(main) ? { src: cover(main), label: `${main.name} category photo` } : null,
        secondImage: second && second !== main && cover(second) ? { src: cover(second), label: `${second.name} category photo` } : null
      }
    };
  }, [categories]);

  return (
    <ContentEditor
      contentKey="home"
      pageName="Home Page"
      description="Change the text, photos and buttons of the website's Home page."
      websitePath="/"
      sections={SECTIONS}
      fallbacks={fallbacks}
    />
  );
}
