import { Anek_Devanagari, Geist, Geist_Mono, Stoke } from 'next/font/google';

/**
 * Fonts (all SIL Open Font License), self-hosted by next/font.
 *   Stoke: headings and display type (a wide, chiselled serif; light 300 and regular 400, no italics)
 *   Geist: body text, UI and the logo wordmark
 *   Anek Devanagari: Hindi and Marathi
 */

const stoke = Stoke({ subsets: ['latin'], weight: ['300', '400'], variable: '--font-stoke', display: 'swap' });
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });
const anekDevanagari = Anek_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '600'],
  variable: '--font-anek-devanagari',
  display: 'swap',
});

/** Put on <html> so every font variable is available. */
export const fontVariables = [stoke.variable, geist.variable, geistMono.variable, anekDevanagari.variable].join(' ');
