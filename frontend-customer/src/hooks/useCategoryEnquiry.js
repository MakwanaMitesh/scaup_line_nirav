import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../context/CartContext';

// Service options shown on the category form. The ids are what the backend
// stores (see normalizeServiceType in the enquiry controller).
export const SERVICE_TYPES = [
  { id: 'Only Printing', title: 'Printing Only – I Have My Design' },
  { id: 'Only Designing', title: 'Design Only' },
  { id: 'Design + Printing', title: 'Both Design & Printing' }
];

export const QUANTITY_PRESETS = ['100', '250', '500', '1000', '2500'];

export const PAPER_PREFERENCES = ['Standard', 'Premium', 'Need Guidance'];

// All state and behaviour of the category enquiry form, shared by every theme's
// category page so the form works identically whichever layout renders it.
export default function useCategoryEnquiry(slug) {
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [formValues, setFormValues] = useState({});
  const [attachments, setAttachments] = useState([]);
  const [notes, setNotes] = useState('');
  // '' until chosen; a preset ('100' … '2500') or 'custom' with customQuantity
  const [quantity, setQuantity] = useState('');
  const [customQuantity, setCustomQuantity] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [paperPreference, setPaperPreference] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactName, setContactName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    setLoading(true);
    axios.get(`/api/categories/${slug}`)
      .then(res => {
        if (res.data.success) {
          setCategory(res.data.data);
          setSelectedImageIndex(0);
          // All Project Specification fields are optional — start empty unless selected by user
          setFormValues({});
          setQuantity('');
          setCustomQuantity('');
          setServiceType('');
          setPaperPreference('');
          setErrorMessage('');
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [slug]);

  // Active images list from backend
  const activeImages = category
    ? (category.images && category.images.length > 0
        ? category.images
        : [
            {
              id: 'default',
              imageUrl: category.coverImage || "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80",
              title: category.name,
              caption: category.tagline
            }
          ])
    : [];

  const quantityValue = () => parseInt(quantity === 'custom' ? customQuantity : quantity) || 1;

  // Answers sent with the item. Paper Preference has no admin form field, so it
  // goes in as its own key; the WhatsApp message and admin panel list such keys
  // by name ("Paper Preference: Premium").
  const getCleanedFormValues = () => {
    const cleaned = paperPreference ? { paper_preference: paperPreference } : {};
    Object.entries(formValues || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0) && v !== false) {
        cleaned[k] = v;
      }
    });
    return cleaned;
  };

  const handleDirectSubmit = async (e) => {
    e.preventDefault();
    if (!category) return;

    if (!contactName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const digits = contactPhone.trim().replace(/\D/g, '');
    if (digits.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit WhatsApp mobile number.');
      return;
    }

    if (!serviceType) {
      setErrorMessage('Please select the service you need.');
      return;
    }

    if (quantity === 'custom' && !(parseInt(customQuantity) > 0)) {
      setErrorMessage('Please enter the custom quantity.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const cleanedSpecs = getCleanedFormValues();
      const payload = {
        customer: {
          name: contactName.trim(),
          phone: digits,
          companyName: companyName.trim() || undefined
        },
        items: [
          {
            categoryId: category.id,
            serviceType,
            quantity: quantityValue(),
            formValues: cleanedSpecs,
            specifications: notes.trim(),
            attachments
          }
        ],
        notes: notes.trim()
      };

      const res = await axios.post('/api/enquiries/submit', payload);

      if (res.data.success) {
        const enquiryNumber = res.data.enquiryNumber;
        const whatsappUrl = res.data.whatsappUrl;

        if (whatsappUrl) {
          try {
            window.open(whatsappUrl, '_blank');
          } catch (err) {
            console.log('Popup blocked, WhatsApp URL is available on confirmation page.');
          }
        }

        navigate(`/enquiry-confirmation/${enquiryNumber}`);
      } else {
        setErrorMessage(res.data.message || 'Failed to submit enquiry.');
      }
    } catch (err) {
      console.error('Direct enquiry submission error:', err);
      setErrorMessage(err.response?.data?.message || 'Error submitting enquiry. Please check your contact number and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToBrief = () => {
    if (!category) return;
    if (!serviceType) {
      setErrorMessage('Please select the service you need.');
      return;
    }

    addItem({
      categoryId: category.id,
      categoryName: category.name,
      categoryCover: activeImages[selectedImageIndex]?.imageUrl || category.coverImage,
      slug: category.slug,
      serviceType,
      quantity: quantityValue(),
      formValues: getCleanedFormValues(),
      specifications: notes,
      attachments
    });

    setAddedNotice(true);
    setTimeout(() => {
      setAddedNotice(false);
      navigate('/project-brief');
    }, 600);
  };

  return {
    category, loading, activeImages,
    selectedImageIndex, setSelectedImageIndex,
    formValues, setFormValues,
    attachments, setAttachments,
    notes, setNotes,
    quantity, setQuantity,
    customQuantity, setCustomQuantity,
    serviceType, setServiceType,
    paperPreference, setPaperPreference,
    companyName, setCompanyName,
    contactPhone, setContactPhone,
    contactName, setContactName,
    submitting, errorMessage, addedNotice,
    handleDirectSubmit, handleAddToBrief
  };
}
