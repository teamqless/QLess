require('dotenv').config();
const { generateQRCode } = require('./src/services/qr');
const { sendQREmail } = require('./src/services/email');

async function test() {
  try {
    const regId = 'test-reg-123';
    const eventId = 'test-event-123';
    
    console.log('Generating QR...');
    const qrCode = await generateQRCode(regId, eventId);
    console.log('QR Generated:', qrCode);
    
    console.log('Sending Email...');
    await sendQREmail({
      registration: { id: regId, attendee_email: 'team.qless@gmail.com', attendee_name: 'Test Attendee' },
      event: { id: eventId, title: 'Test Event', theme_color: '#ff0000', event_date: new Date().toISOString(), venue: 'Test Venue', clubs: { name: 'Test Club' } },
      qrCode: qrCode
    });
    console.log('Done!');
  } catch (err) {
    console.error('TEST ERROR:', err);
  }
}

test();
