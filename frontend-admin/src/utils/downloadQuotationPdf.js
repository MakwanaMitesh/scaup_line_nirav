import axios from 'axios';

/**
 * Downloads a quotation PDF using an authenticated API request so the JWT token
 * is sent in the Authorization header, then triggers a browser file download.
 */
export async function downloadQuotationPdf(quotationId, quotationNumber = '') {
  const token = localStorage.getItem('nirav_admin_token');
  const apiBase = import.meta.env.VITE_API_BASE_URL || '';

  try {
    const res = await axios.get(`${apiBase}/api/admin/quotations/${quotationId}/pdf`, {
      responseType: 'blob',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    const blob = new Blob([res.data], { type: 'application/pdf' });
    const blobUrl = window.URL.createObjectURL(blob);

    const safeNumber = quotationNumber ? quotationNumber.replace(/[^a-zA-Z0-9_-]/g, '_') : quotationId;
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `Quotation_${safeNumber}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  } catch (err) {
    let message = 'Failed to download quotation PDF.';
    if (err.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const parsed = JSON.parse(text);
        if (parsed.message) message = parsed.message;
      } catch {
        // Fallback to default message if blob is not JSON
      }
    } else if (err.response?.data?.message) {
      message = err.response.data.message;
    }
    alert(message);
  }
}
