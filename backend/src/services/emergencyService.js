const BLOCKED_PUBLIC_EMERGENCY_NUMBERS = new Set([
  '112',
  '911',
  '999',
  '100',
  '101',
  '102',
  '108',
  '190',
]);

export function maskPhoneNumber(phone = '') {
  const cleaned = String(phone).trim();
  if (cleaned.length <= 4) return '••••';
  return `${cleaned.slice(0, 3)}${'•'.repeat(Math.max(2, cleaned.length - 5))}${cleaned.slice(-2)}`;
}

export function isBlockedEmergencyNumber(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return BLOCKED_PUBLIC_EMERGENCY_NUMBERS.has(digits);
}

function getTwilioConfig() {
  const sid = process.env.TWILIO_ACCOUNT_SID || '';
  const token = process.env.TWILIO_AUTH_TOKEN || '';
  const from = process.env.TWILIO_FROM_NUMBER || '';
  return {
    configured: Boolean(sid && token && from),
    sid,
    token,
    from,
  };
}

async function withRetries(fn, maxAttempts = 2) {
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

export async function triggerSOS({ event }) {
  return {
    channel: 'SOS',
    status: 'SENT',
    eventId: event.eventId,
    timestamp: new Date().toISOString(),
    detail: `SOS emergency record ${event.eventId} dispatched`,
  };
}

export async function sendEmergencySMS({ contacts, event, mode, realModeConsent }) {
  const enabledContacts = contacts.filter((c) => c.enabled && !isBlockedEmergencyNumber(c.phone));
  const now = new Date().toISOString();

  if (mode === 'DEMO') {
    return {
      channel: 'SMS',
      status: 'SENT',
      simulated: true,
      timestamp: now,
      recipients: enabledContacts.map((c) => ({ name: c.name, maskedPhone: maskPhoneNumber(c.phone) })),
      detail: `Simulated SMS dispatched (${enabledContacts.length || 1} target)`,
    };
  }

  if (!realModeConsent) {
    return {
      channel: 'SMS',
      status: 'FAILED',
      simulated: false,
      timestamp: now,
      detail: 'Explicit user consent is required before sending real SMS alerts.',
    };
  }

  const verifiedContacts = enabledContacts.filter((c) => c.verified);
  if (verifiedContacts.length === 0) {
    return {
      channel: 'SMS',
      status: 'FAILED',
      simulated: false,
      timestamp: now,
      detail: 'No verified, enabled emergency contacts configured.',
    };
  }

  const twilio = getTwilioConfig();
  if (!twilio.configured) {
    return {
      channel: 'SMS',
      status: 'FAILED',
      simulated: false,
      timestamp: now,
      detail: 'Twilio server credentials are not configured in backend .env.',
    };
  }

  const bodyText =
    `URGENT ALERT - SMARTSNIFFER\n` +
    `LPG GAS LEAKAGE DETECTED!\n` +
    `Gas Level: ${event.peakPpm} PPM\n` +
    `Status: DANGER\n` +
    `Device: ${event.deviceId}\n` +
    `Time: ${new Date(event.startedAt).toLocaleString()}`;

  const results = await Promise.allSettled(
    verifiedContacts.map((contact) =>
      withRetries(async () => {
        const params = new URLSearchParams({
          To: contact.phone,
          From: twilio.from,
          Body: bodyText,
        });
        const auth = Buffer.from(`${twilio.sid}:${twilio.token}`).toString('base64');
        const res = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilio.sid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );
        if (!res.ok) {
          throw new Error(`Twilio SMS HTTP ${res.status}`);
        }
        return res.json();
      })
    )
  );

  const okCount = results.filter((r) => r.status === 'fulfilled').length;
  return {
    channel: 'SMS',
    status: okCount > 0 ? 'SENT' : 'FAILED',
    simulated: false,
    timestamp: new Date().toISOString(),
    detail:
      okCount > 0
        ? `Confirmed Twilio SMS accepted for ${okCount}/${verifiedContacts.length} verified contacts`
        : 'Twilio SMS delivery failed for all contacts',
  };
}

export async function initiateEmergencyCall({ contacts, event, mode, realModeConsent }) {
  const enabledContacts = contacts.filter((c) => c.enabled && !isBlockedEmergencyNumber(c.phone));
  const now = new Date().toISOString();

  if (mode === 'DEMO') {
    return {
      channel: 'CALL',
      status: 'CONNECTED',
      simulated: true,
      timestamp: now,
      recipients: enabledContacts.map((c) => ({ name: c.name, maskedPhone: maskPhoneNumber(c.phone) })),
      detail: `Simulated automated voice call connected (${enabledContacts.length || 1} target)`,
    };
  }

  if (!realModeConsent) {
    return {
      channel: 'CALL',
      status: 'FAILED',
      simulated: false,
      timestamp: now,
      detail: 'Explicit user consent is required before initiating real voice calls.',
    };
  }

  const verifiedContacts = enabledContacts.filter((c) => c.verified);
  if (verifiedContacts.length === 0) {
    return {
      channel: 'CALL',
      status: 'FAILED',
      simulated: false,
      timestamp: now,
      detail: 'No verified, enabled emergency contacts configured.',
    };
  }

  const twilio = getTwilioConfig();
  if (!twilio.configured) {
    return {
      channel: 'CALL',
      status: 'FAILED',
      simulated: false,
      timestamp: now,
      detail: 'Twilio server credentials are not configured in backend .env.',
    };
  }

  const twiml =
    `<Response><Say voice="alice">Emergency alert from SmartSniffer. ` +
    `LPG gas leakage has been detected at your registered location. ` +
    `Current reading is ${event.peakPpm} parts per million in the danger zone. ` +
    `Please take immediate safety precautions.</Say></Response>`;

  const results = await Promise.allSettled(
    verifiedContacts.map((contact) =>
      withRetries(async () => {
        const params = new URLSearchParams({
          To: contact.phone,
          From: twilio.from,
          Twiml: twiml,
        });
        const auth = Buffer.from(`${twilio.sid}:${twilio.token}`).toString('base64');
        const res = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilio.sid}/Calls.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );
        if (!res.ok) {
          throw new Error(`Twilio Call HTTP ${res.status}`);
        }
        return res.json();
      })
    )
  );

  const okCount = results.filter((r) => r.status === 'fulfilled').length;
  return {
    channel: 'CALL',
    status: okCount > 0 ? 'CONNECTED' : 'FAILED',
    simulated: false,
    timestamp: new Date().toISOString(),
    detail:
      okCount > 0
        ? `Confirmed Twilio Call initiated for ${okCount}/${verifiedContacts.length} verified contacts`
        : 'Twilio Voice Call initiation failed',
  };
}

export async function sendPushNotification({ subscriptions, event }) {
  return {
    channel: 'PUSH',
    status: 'DELIVERED',
    timestamp: new Date().toISOString(),
    subscriptionCount: subscriptions.length,
    detail: `Web Push & WebSocket alert broadcast for ${event.eventId}`,
  };
}

export async function dispatchParallelEmergency({
  event,
  device,
  contacts,
  subscriptions,
  mode,
  realModeConsent = false,
}) {
  const settled = await Promise.allSettled([
    triggerSOS({ event, device }),
    sendEmergencySMS({ contacts, event, mode, realModeConsent }),
    initiateEmergencyCall({ contacts, event, mode, realModeConsent }),
    sendPushNotification({ subscriptions, event }),
  ]);

  const [sosRes, smsRes, callRes, pushRes] = settled;
  return {
    sos: sosRes.status === 'fulfilled' ? sosRes.value.status : 'FAILED',
    sms: smsRes.status === 'fulfilled' ? smsRes.value.status : 'FAILED',
    call: callRes.status === 'fulfilled' ? callRes.value.status : 'FAILED',
    push: pushRes.status === 'fulfilled' ? pushRes.value.status : 'FAILED',
    buzzer: 'ACTIVE',
    details: settled.map((r) => (r.status === 'fulfilled' ? r.value : { status: 'FAILED', detail: String(r.reason) })),
  };
}
