import { Check, Hourglass01, Mail01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  CAPTAIN_STATUS_LABELS,
  captainProfileGaps,
  isCaptainEditable,
  type ProfileGap,
} from '@dhondo/shared';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';
import { cx } from '@dhondo/ui/utils/cx';
import { CaptainShell } from '@/components/captain-shell';
import { AboutForm, AreaForm, IdForm, SendForReview, SkillsForm } from '@/components/profile-forms';
import { GapList, ProfileSummary } from '@/components/profile-summary';
import { TeamNote } from '@/components/team-note';
import { auth } from '@/lib/auth';
import { firstGapStep, getCatalog, getProfile, isStepId, STEPS, type StepId } from '@/lib/captain';

export const metadata: Metadata = { title: 'Your profile' };

function StepNav({ current, gaps }: { current: StepId; gaps: ProfileGap[] }) {
  const index = STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Steps" className="mt-6">
      <p className="text-tertiary text-sm">
        Step {index + 1} of {STEPS.length} ·{' '}
        <span className="text-primary font-semibold">{STEPS[index]!.label}</span>
      </p>
      <div className="bg-mist-deep mt-2 h-1.5 overflow-hidden rounded-full">
        <div
          className="bg-marigold h-full rounded-full"
          style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
        />
      </div>
      <ol className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {STEPS.map((step, i) => {
          const done = step.id !== 'review' && !gaps.some((g) => g.step === step.id);
          const active = step.id === current;
          return (
            <li key={step.id} className="shrink-0">
              <a
                href={`/onboarding?step=${step.id}`}
                aria-current={active ? 'step' : undefined}
                className={cx(
                  'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 ring-inset',
                  active
                    ? 'bg-ink text-paper ring-ink'
                    : 'bg-primary text-secondary ring-primary hover:bg-primary_hover',
                )}
              >
                <span
                  className={cx(
                    'flex size-5 items-center justify-center rounded-full text-xs',
                    done ? 'bg-marigold text-ink' : active ? 'bg-white/15' : 'bg-secondary',
                  )}
                >
                  {done ? <Check className="size-3.5" aria-label="done" /> : i + 1}
                </span>
                {step.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  await auth.requireViewer();
  const [profile, catalog, { step: rawStep }] = await Promise.all([
    getProfile(),
    getCatalog(),
    searchParams,
  ]);
  if (profile.status === 'approved') redirect('/profile');

  const gaps = captainProfileGaps(profile);
  const editable = isCaptainEditable(profile.status);
  const step: StepId = isStepId(rawStep) ? rawStep : firstGapStep(gaps);
  const nextOf = (id: StepId) => STEPS[STEPS.findIndex((s) => s.id === id) + 1]?.id;

  return (
    <CaptainShell>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-display-sm text-primary">
            Your Captain <em>profile</em>
          </h1>
          <Badge
            type="pill-color"
            size="sm"
            color={profile.status === 'changes_requested' ? 'warning' : 'gray'}
          >
            {CAPTAIN_STATUS_LABELS[profile.status]}
          </Badge>
        </div>

        {profile.status === 'changes_requested' && (
          <div className="mt-6">
            <TeamNote title="Our team asked for a few changes" note={profile.latestNote}>
              <p className="text-tertiary text-sm">
                Fix what they asked for below, then send it again from the last step.
              </p>
            </TeamNote>
          </div>
        )}

        {editable ? (
          <>
            <StepNav current={step} gaps={gaps} />
            <div className="mt-6">
              {step === 'about' && <AboutForm profile={profile} next={nextOf('about')} />}
              {step === 'skills' && (
                <SkillsForm profile={profile} catalog={catalog} next={nextOf('skills')} />
              )}
              {step === 'area' && (
                <AreaForm profile={profile} catalog={catalog} next={nextOf('area')} />
              )}
              {step === 'id' && <IdForm profile={profile} next={nextOf('id')} />}
              {step === 'review' && (
                <section className="surface-card rounded-3xl p-5 sm:p-8">
                  <h2 className="headline text-display-xs text-primary">Review &amp; send</h2>
                  <p className="text-md text-tertiary mt-2">
                    Check everything once. Our team will see exactly this.
                  </p>
                  <div className="mt-6">
                    <GapList gaps={gaps} />
                  </div>
                  <div className="mt-6">
                    <ProfileSummary profile={profile} catalog={catalog} editable />
                  </div>
                  <div className="border-secondary mt-8 border-t pt-6">
                    <SendForReview disabled={gaps.length > 0} />
                  </div>
                </section>
              )}
            </div>
          </>
        ) : (
          <div className="mt-6 flex flex-col gap-6">
            {profile.status === 'submitted' && (
              <section className="surface-card flex items-start gap-4 rounded-3xl p-5 sm:p-7">
                <IconTile tone="ink" size="sm">
                  <Hourglass01 />
                </IconTile>
                <div>
                  <h2 className="text-primary text-lg font-semibold">With our team</h2>
                  <p className="text-md text-tertiary mt-1">
                    We're checking your details and ID, usually within two working days. You can't
                    edit while we look, and we'll email you as soon as there's news.
                  </p>
                </div>
              </section>
            )}
            {(profile.status === 'rejected' || profile.status === 'suspended') && (
              <TeamNote
                title={
                  profile.status === 'rejected'
                    ? "We couldn't approve your profile"
                    : 'Your Captain account is paused'
                }
                note={profile.latestNote}
              >
                <p className="text-tertiary flex items-start gap-2 text-sm">
                  <Mail01 className="mt-0.5 size-4 shrink-0" aria-hidden />
                  Think we got it wrong, or fixed the problem? Reply to our email and our team will
                  take another look.
                </p>
              </TeamNote>
            )}
            <section className="surface-card rounded-3xl p-5 sm:p-8">
              <h2 className="headline text-display-xs text-primary">What you sent</h2>
              <div className="mt-6">
                <ProfileSummary profile={profile} catalog={catalog} editable={false} />
              </div>
            </section>
          </div>
        )}
      </div>
    </CaptainShell>
  );
}
