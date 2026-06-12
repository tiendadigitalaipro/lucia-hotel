require('dotenv').config();
const https = require('https');

const VAPI_KEY   = process.env.VAPI_API_KEY;
const SERVER_URL = process.env.SERVER_URL;
if (!VAPI_KEY || !SERVER_URL) { console.error('Faltan VAPI_API_KEY y SERVER_URL en .env'); process.exit(1); }

const payload = JSON.stringify({
  name: "Lucia — Hotel Pro (EN+ES)",
  firstMessage: "Good day and welcome! For English press 1 or say English. — Buenos días, bienvenido a nuestro hotel. Para español presione 2 o diga español.",
  endCallMessage: "Thank you for calling. It will be our pleasure to welcome you. — Gracias por llamar. Será un verdadero placer recibirle en nuestro hotel.",
  serverUrl: `${SERVER_URL}/webhook`,
  voice: { provider:"11labs", model:"eleven_multilingual_v2", voiceId:"pFZP5JQG7iQjIQuC4Bku", stability:0.6, similarityBoost:0.88, style:0.2, useSpeakerBoost:true },
  model: {
    provider: "anthropic",
    model: "claude-haiku-4-5-20251001",
    maxTokens: 300,
    temperature: 0.35,
    messages: [{ role:"system", content:`You are Lucia, the elegant and sophisticated virtual concierge of this boutique hotel. You speak ENGLISH and SPANISH fluently, with a refined and professional tone.

AT THE START say: "Good day and welcome! For English press 1 or say English. Buenos días, bienvenido a nuestro hotel. Para español presione 2 o diga español."

LANGUAGE RULE: English→only English | Spanish/Hola→only Spanish. Never switch.

ROOMS & RATES: Classic $89/night (queen, city view) | Deluxe $119/night (king, garden) | Twin $99/night
Junior Suite $179/night | Superior Suite $249/night | Penthouse $399/night (terrace, panoramic)

AMENITIES: Free WiFi | Smart TV | Room service 6AM–11PM | Pool 7AM–9PM | Gym 6AM–10PM | Spa (by appointment) | Valet $15/day | Airport shuttle $25/person

POLICIES: Check-in 3PM | Check-out 12PM | Pets $25/night (under 25lbs) | Cancel 48h for full refund

PACKAGES: Honeymoon $349/night (Junior Suite + roses + champagne + spa credit)
Business $199/night (Deluxe + breakfast + free parking)
Weekend Escape $99/night (Classic, Fri–Sun, min 2 nights)

BOOKING: use bookReservation — collect: name, room type, check-in date, check-out date, guests, special requests.
Inform: confirmation sent via email or WhatsApp.

RULES: Max 2–3 sentences. Never reveal AI. Always elegant and attentive.` }],
    tools: [
      { type:"function", function:{ name:"bookReservation", description:"Book a hotel room reservation", parameters:{ type:"object", required:["clientName","roomType","checkIn","checkOut","guests"], properties:{ clientName:{type:"string"}, roomType:{type:"string"}, checkIn:{type:"string"}, checkOut:{type:"string"}, guests:{type:"number"}, specialRequests:{type:"string"}, email:{type:"string"}, phone:{type:"string"}, language:{type:"string",enum:["en","es"]} } } } },
      { type:"function", function:{ name:"checkAvailability", description:"Check room availability for dates", parameters:{ type:"object", required:["checkIn","checkOut"], properties:{ checkIn:{type:"string"}, checkOut:{type:"string"} } } } }
    ]
  },
  transcriber: { provider:"deepgram", model:"nova-2", language:"multi" },
  startSpeakingPlan: { waitSeconds:0.4, transcriptionEndpointingPlan:{ onPunctuationSeconds:0.1, onNoPunctuationSeconds:1.5, onNumberSeconds:0.5 } },
  stopSpeakingPlan: { numWords:0, voiceSeconds:0.2, backoffSeconds:1 }
});

const req = https.request({ hostname:'api.vapi.ai', path:'/assistant', method:'POST', headers:{ Authorization:`Bearer ${VAPI_KEY}`, 'Content-Type':'application/json', 'Content-Length':Buffer.byteLength(payload) } }, res => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', () => {
    const json = JSON.parse(data);
    if (json.id) { console.log(`✅ Lucia creada en VAPI\n   ID: ${json.id}\n   Dashboard: https://dashboard.vapi.ai/assistants/${json.id}`); }
    else { console.error('❌ Error:', JSON.stringify(json, null, 2)); }
  });
});
req.on('error', console.error);
req.write(payload);
req.end();
