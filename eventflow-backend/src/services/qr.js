const jwt = require('jsonwebtoken');
const supabase = require('../lib/supabase');

/**
 * Generates a signed QR token and saves the QR code record.
 * Returns the qr_code row.
 */
const generateQRCode = async (registrationId, eventId) => {
  // Create a signed JWT as the QR payload
  // This means even without DB lookup, we can verify the token is from us
  const token = jwt.sign(
    {
      registrationId,
      eventId,
      type: 'eventflow_qr',
    },
    process.env.JWT_SECRET,
    { expiresIn: '365d' }   // QR codes are valid for 1 year
  );

  // Persist before rendering the email attachment.
  const { data: qrCode, error } = await supabase.from('qr_codes')
    .insert({ registration_id: registrationId, event_id: eventId, token }).select().single();
  if (error?.code === '23505') {
    const existing = await supabase.from('qr_codes').select('*').eq('registration_id', registrationId).single();
    if (existing.data) return existing.data;
  }
  if (error) throw error;
  return qrCode;
};

module.exports = { generateQRCode };
