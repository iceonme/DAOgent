import QRCode from 'qrcode';
import { nanoid } from 'nanoid';

/**
 * Generate a unique short slug for signature links
 */
export function generateSlug(): string {
  return nanoid(12); // 12 character random string
}

/**
 * Generate the full signature URL
 */
export function generateSignatureUrl(slug: string): string {
  const baseUrl = process.env.REPLIT_DEV_DOMAIN 
    ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
    : "http://localhost:5000";
  
  return `${baseUrl}/sign/${slug}`;
}

/**
 * Generate QR code as data URL for a given signature link
 */
export async function generateQRCode(url: string): Promise<string> {
  try {
    // Generate QR code as data URL (base64 encoded PNG)
    const qrDataUrl = await QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      type: 'image/png',
      width: 300,
      margin: 2,
    });
    
    return qrDataUrl;
  } catch (error) {
    console.error('[QR Code] Generation failed:', error);
    throw new Error('Failed to generate QR code');
  }
}

/**
 * Create expiration date (default: 24 hours from now)
 */
export function createExpirationDate(hours: number = 24): Date {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + hours);
  return expiry;
}
