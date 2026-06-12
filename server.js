// ══════════════════════════════════════════════════════════
// LUCIA — Recepcionista AI para Hoteles
// A2K Digital Studio | VAPI + Claude + ElevenLabs
// ══════════════════════════════════════════════════════════
const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const reservations = [];
let counter = 1000;

app.get('/', (_req, res) => res.json({
  agent: 'Lucia — Hotel Pro',
  status: 'online',
  by: 'A2K Digital Studio',
  reservations: reservations.length
}));

app.post('/webhook', (req, res) => {
  const { message } = req.body;
  if (!message) return res.json({ result: 'ok' });

  if (message.type === 'function-call') {
    const fn     = message.functionCall?.name;
    const params = message.functionCall?.parameters || {};
    console.log(`[LUCIA][FUNCTION] ${fn}`, params);

    if (fn === 'bookReservation') {
      const id = `HTL-${++counter}`;
      const nights = calculateNights(params.checkIn, params.checkOut);
      reservations.push({ id, nights, createdAt: new Date().toISOString(), ...params });
      console.log(`[RESERVA HOTEL] ${id} — ${nights} noches`);
      const es = params.language === 'es';
      return res.json({
        result: es
          ? `Excelente. Su reservación está confirmada con el código ${id} por ${nights} noche(s). Recibirá confirmación por correo o WhatsApp.`
          : `Wonderful. Your reservation is confirmed with code ${id} for ${nights} night(s). A confirmation will be sent to your email or WhatsApp.`
      });
    }

    if (fn === 'checkAvailability') {
      return res.json({
        result: `Rooms available from ${params.checkIn}: Classic $89/night ✓ | Deluxe $119/night ✓ | Junior Suite $179/night ✓`
      });
    }
  }

  if (message.type === 'end-of-call-report') {
    console.log(`[LUCIA][CALL ENDED] Duration: ${message.durationSeconds}s`);
  }

  return res.json({ result: 'ok' });
});

function calculateNights(checkIn, checkOut) {
  try {
    const ms = new Date(checkOut) - new Date(checkIn);
    return Math.max(1, Math.round(ms / 86400000));
  } catch { return 1; }
}

app.get('/reservations', (_req, res) => res.json({ total: reservations.length, reservations }));

app.listen(PORT, () => console.log(`✅ Lucia (Hotel) online — puerto ${PORT}`));
