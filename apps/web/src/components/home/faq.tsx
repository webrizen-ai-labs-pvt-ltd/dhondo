'use client';

import { Plus } from '@untitledui/icons';
import { BlurIn, BlurReveal } from '@/components/motion/blur-reveal';

const QUESTIONS = [
  {
    q: 'What is Dhondo?',
    a: 'A simple way to find trusted local help: plumbers, electricians, AC repair, house help, appliance repair, tailors and more. You tell us what needs doing, and verified people near you respond.',
  },
  {
    q: 'Which cities are you in?',
    a: "We're launching city by city rather than everywhere at once, so every city gets enough Captains to answer quickly. Create an account now and you'll be ready the day we open near you.",
  },
  {
    q: 'How are Captains checked?',
    a: 'Every Captain has their ID checked before their profile goes live. After each job, your rating helps the next neighbour choose.',
  },
  {
    q: 'What does it cost?',
    a: "Using Dhondo to find help is free. You'll see the Captain's visit fee before they come, so there are no surprises.",
  },
  {
    q: 'I fix things for a living. Can I join?',
    a: 'Yes, please. Sign up on the Captain app with your email. There is no commission on what you earn.',
  },
  {
    q: 'Is my account safe?',
    a: "You sign in with a one-time code sent to your email, so there's no password to steal. Every sign-in is protected by post-quantum cryptography (ML-DSA), the new standard built to stay secure for decades.",
  },
];

/** Questions, as frosted panels that open smoothly. */
export function Faq() {
  return (
    <section
      aria-labelledby="faq-title"
      data-stage="paper"
      className="mx-auto flex min-h-svh max-w-[1600px] items-center px-5 py-28 md:px-12 md:py-40"
    >
      <div className="grid w-full gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <div>
          <p className="eyebrow text-stage-accent">Questions</p>
          <BlurReveal
            id="faq-title"
            text="Good questions, straight answers."
            light="straight answers."
            className="headline text-display-sm text-stage-fg md:text-display-lg mt-3"
          />
        </div>
        <ul className="flex flex-col gap-3">
          {QUESTIONS.map(({ q, a }, i) => (
            <BlurIn as="li" key={q} delay={i * 0.05}>
              <details className="group surface-card rounded-[22px] [&_summary::-webkit-details-marker]:hidden">
                <summary className="outline-focus-ring flex cursor-pointer list-none items-center justify-between gap-4 rounded-[22px] px-6 py-5 focus-visible:outline-2">
                  <span className="font-display text-ink text-xl md:text-2xl">{q}</span>
                  <span className="bg-mist ring-mist-line group-open:bg-ink group-open:text-marigold flex size-9 shrink-0 items-center justify-center rounded-full ring-1 transition duration-300 group-open:rotate-45">
                    <Plus className="size-4" aria-hidden />
                  </span>
                </summary>
                <p className="text-tertiary px-6 pb-6">{a}</p>
              </details>
            </BlurIn>
          ))}
        </ul>
      </div>
    </section>
  );
}
