import type { ClientApp } from '@dhondo/shared';
import { escapeHtml, layout, type RenderedEmail } from './layout.ts';

const MESSAGES: Record<ClientApp, { en: string; hi: string }> = {
  customer: {
    en: 'Find trusted local professionals for repairs, cleaning, tailoring and more, right when you need them.',
    hi: 'मरम्मत, सफ़ाई, सिलाई और बहुत कुछ के लिए भरोसेमंद लोकल कारीगर ढूंढें, जब भी ज़रूरत हो।',
  },
  captain: {
    en: 'Complete your profile and verification to start getting jobs near you. Dhondo takes no commission on your earnings.',
    hi: 'अपने पास काम पाना शुरू करने के लिए अपनी प्रोफ़ाइल और वेरिफ़िकेशन पूरा करें। Dhondo आपकी कमाई पर कोई कमीशन नहीं लेता।',
  },
  admin: {
    en: 'Your Dhondo admin access is ready.',
    hi: 'आपका Dhondo एडमिन एक्सेस तैयार है।',
  },
};

export function welcomeEmail({
  name,
  app,
}: {
  name: string | null;
  app: ClientApp;
}): RenderedEmail {
  const greetingEn = name ? `Welcome to Dhondo, ${name}!` : 'Welcome to Dhondo!';
  const greetingHi = 'Dhondo में आपका स्वागत है!';
  const message = MESSAGES[app];

  const html = layout(`
    <h1 style="margin:0 0 4px;font-size:20px;">${escapeHtml(greetingEn)}</h1>
    <p style="margin:0 0 16px;font-size:18px;">${greetingHi}</p>
    <p style="margin:0 0 8px;">${message.en}</p>
    <p style="margin:0;">${message.hi}</p>
  `);

  const text = [greetingEn, greetingHi, '', message.en, message.hi].join('\n');

  return { subject: 'Welcome to Dhondo / Dhondo में आपका स्वागत है', html, text };
}
