import {
  ArrowRight,
  Droplets01,
  Home02,
  MessageChatSquare,
  Scissors01,
  Snowflake01,
  Star01,
  Tool02,
  UserCheck01,
  Zap,
} from '@untitledui/icons';
import { Fragment } from 'react';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { SiteFooter } from '@dhondo/ui/dhondo/site-footer';
import { CaptainFeature } from '@/components/home/captain-feature';
import { Faq } from '@/components/home/faq';
import { HowItWorks } from '@/components/home/how-it-works';
import { Neighbourhood } from '@/components/home/neighbourhood';
import { PerspectiveWall } from '@/components/home/perspective-wall';
import { PHOTOS } from '@/components/home/photos';
import { ServicesRail, type RailService } from '@/components/home/services-rail';
import { VelocityMarquee } from '@/components/home/velocity-marquee';
import { MainCharacter } from '@/components/main-character/main-character';
import { StageController } from '@/components/motion/stage-controller';
import { SiteHeader } from '@/components/site-header';
import { auth } from '@/lib/auth';

const captainUrl = process.env.NEXT_PUBLIC_CAPTAIN_URL ?? 'http://localhost:3001';

const services: RailService[] = [
  {
    name: 'Plumber',
    hindi: 'प्लंबर',
    line: 'Leaks, blocked drains, new taps, tanks and motor fittings.',
    examples: ['Leaking tap', 'Blocked drain', 'Water tank'],
    photo: PHOTOS.plumber,
    icon: <Droplets01 />,
  },
  {
    name: 'Electrician',
    hindi: 'बिजली मिस्त्री',
    line: 'Wiring, switchboards, fans, lights and inverter set-ups.',
    examples: ['Fan install', 'Short circuit', 'New socket'],
    photo: PHOTOS.electrician,
    icon: <Zap />,
  },
  {
    name: 'AC repair',
    hindi: 'एसी मरम्मत',
    line: 'Servicing before summer, gas top-ups, installs and moves.',
    examples: ['Service', 'Gas refill', 'Install'],
    photo: PHOTOS.ac,
    icon: <Snowflake01 />,
  },
  {
    name: 'House help',
    hindi: 'घर का काम',
    line: 'Cooking, cleaning and daily chores, by the day or the month.',
    examples: ['Cook', 'Deep clean', 'Daily help'],
    photo: PHOTOS.cook,
    icon: <Home02 />,
  },
  {
    name: 'Appliance repair',
    hindi: 'मशीन मरम्मत',
    line: 'Washing machines, fridges, mixer-grinders, geysers and fans.',
    examples: ['Mixer-grinder', 'Fridge', 'Geyser'],
    photo: PHOTOS.appliance,
    icon: <Tool02 />,
  },
  {
    name: 'Tailor',
    hindi: 'दर्ज़ी',
    line: 'Stitching, alterations, fall-pico and fittings at home.',
    examples: ['Blouse stitching', 'Alterations', 'Fall-pico'],
    photo: PHOTOS.tailor,
    icon: <Scissors01 />,
  },
];

const steps = [
  {
    title: 'Tell us what needs fixing',
    body: 'Pick a service and add a line or a photo. "Kitchen tap leaking" is plenty.',
    icon: <MessageChatSquare />,
    photo: PHOTOS.plumber,
  },
  {
    title: 'A Captain nearby says yes',
    body: 'Verified people in your area see your request and respond, with their visit fee up front.',
    icon: <UserCheck01 />,
    photo: PHOTOS.portraitShop,
  },
  {
    title: 'Get it done, then rate them',
    body: 'The job gets done at your door. Your rating helps the next neighbour choose well.',
    icon: <Star01 />,
    photo: PHOTOS.workshop,
  },
];

export default async function HomePage() {
  const viewer = await auth.viewer();
  const startHref = viewer ? '/requests/new' : '/sign-in?next=%2Frequests%2Fnew';

  return (
    <>
      <SiteHeader />
      <StageController />
      <main className="overflow-x-clip">
        <MainCharacter
          bar={
            <div className="relative mx-auto flex w-[min(100%-1.5rem,920px)] flex-col gap-2 rounded-[26px] border border-white/80 bg-white/75 p-2 shadow-[0_24px_60px_-24px_rgb(21_22_46/0.45),inset_0_1px_0_#fff] backdrop-blur-xl md:flex-row md:items-center md:rounded-full">
              <ul
                aria-label="Popular services"
                className="scrollbar-hide flex flex-1 gap-1.5 overflow-x-auto px-1 md:px-2"
              >
                {services.slice(0, 5).map(({ name, icon }) => (
                  <li
                    key={name}
                    className="bg-mist/80 text-ink ring-mist-line inline-flex shrink-0 items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-sm ring-1 ring-inset"
                  >
                    <IconTile size="sm" className="size-7 rounded-full *:size-3.5">
                      {icon}
                    </IconTile>
                    {name}
                  </li>
                ))}
              </ul>
              <a
                href={startHref}
                className="group bg-ink text-paper outline-focus-ring hover:bg-ink-soft inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_20px_-8px_rgb(21_22_46/0.7)] transition focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {viewer ? 'Go to your account' : 'Find help near you'}
                <ArrowRight
                  className="text-marigold size-4 transition group-hover:translate-x-0.5"
                  aria-hidden
                />
              </a>
            </div>
          }
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-6 pt-10 text-center md:pt-12">
            <span className="text-paper/80 inline-flex items-center gap-2 rounded-full bg-white/[0.07] px-3 py-1 text-xs ring-1 ring-white/15 backdrop-blur ring-inset">
              <span className="bg-marigold size-1.5 animate-pulse rounded-full" aria-hidden />
              Now onboarding Captains · launching city by city
            </span>
            <h1 className="headline text-display-xs text-paper md:text-display-md mt-5 max-w-3xl">
              Trusted local help, <em className="text-marigold">found quickly.</em>
            </h1>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1600px] flex-col gap-4 px-6 pb-44 md:flex-row md:items-end md:justify-between md:px-12 md:pb-32">
            <p className="text-paper/70 hidden max-w-sm text-base md:block">
              Plumbers, electricians, house help, appliance repair, tailors and every fix in
              between. Verified people, clear prices, at your door within the hour.
            </p>
            <p className="hidden text-right md:block">
              <span lang="hi" className="text-display-xs text-marigold block">
                ढूंढो
              </span>
              <span className="text-paper/55 text-sm">(dhoondho) · go find</span>
            </p>
          </div>
        </MainCharacter>

        <div data-stage="mist" className="pt-24 md:pt-32">
          <ServicesRail services={services} />
        </div>
        <Neighbourhood />
        <PerspectiveWall />
        <HowItWorks steps={steps} />
        <CaptainFeature captainUrl={captainUrl} />
        <Faq />
        <VelocityMarquee
          rows={[
            <Fragment key="promise">
              Trusted local help <span className="text-marigold">✦</span>
              <span lang="hi">ढूंढो</span> <span className="text-marigold">✦</span> found quickly
              <span className="text-marigold">✦</span>
            </Fragment>,
            <Fragment key="services">
              Plumbers · Electricians · Tailors · House help · AC repair · Appliance repair ·
            </Fragment>,
          ]}
        />
        <p className="text-stage-muted mx-auto max-w-[1600px] px-5 pb-10 text-xs md:px-12">
          Photos from Unsplash. They show the kind of work Dhondo is for; they are not Dhondo
          Captains.
        </p>
      </main>
      <SiteFooter appLabel="Dhondo" version={process.env.NEXT_PUBLIC_APP_VERSION!} />
    </>
  );
}
