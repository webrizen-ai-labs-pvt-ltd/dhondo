import { AlertCircle, CheckCircle, Edit05 } from '@untitledui/icons';
import type { ReactNode } from 'react';
import { ID_TYPE_LABELS, type CaptainProfile, type Catalog, type ProfileGap } from '@dhondo/shared';
import { ServiceIcon } from '@dhondo/ui/dhondo/service-icon';
import { STEPS } from '@/lib/captain';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:gap-4">
      <dt className="text-tertiary text-sm sm:w-40 sm:shrink-0">{label}</dt>
      <dd className="text-md text-primary min-w-0 break-words">{children}</dd>
    </div>
  );
}

const missing = <span className="text-quaternary">Not added yet</span>;

function Section({
  step,
  title,
  editable,
  children,
}: {
  step: ProfileGap['step'];
  title: string;
  editable: boolean;
  children: ReactNode;
}) {
  return (
    <section className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-md text-primary font-semibold">{title}</h3>
        {editable && (
          <a
            href={`/onboarding?step=${step}`}
            className="text-secondary hover:bg-primary_hover inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold"
          >
            <Edit05 className="size-4" aria-hidden /> Edit
          </a>
        )}
      </div>
      <dl className="divide-secondary mt-1 divide-y">{children}</dl>
    </section>
  );
}

/** Everything the Captain filled in, in one place. */
export function ProfileSummary({
  profile,
  catalog,
  editable,
}: {
  profile: CaptainProfile;
  catalog: Catalog;
  editable: boolean;
}) {
  const city = catalog.cities.find((c) => c.id === profile.cityId);
  const services = profile.serviceIds.map(
    (id) =>
      catalog.services.find((s) => s.id === id) ?? {
        id,
        name: 'A skill we no longer list',
        icon: 'tool',
      },
  );
  const doc = profile.idDocument;

  return (
    <div className="divide-secondary divide-y">
      <Section step="about" title="About you" editable={editable}>
        <Row label="Photo">
          {profile.photoFileId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/files/${profile.photoFileId}`}
              alt=""
              className="size-16 rounded-full object-cover"
            />
          ) : (
            missing
          )}
        </Row>
        <Row label="Name">{profile.name ?? missing}</Row>
        <Row label="Mobile">{profile.phone ?? missing}</Row>
        <Row label="About your work">
          {profile.bio ? <span className="whitespace-pre-line">{profile.bio}</span> : missing}
        </Row>
        <Row label="Experience">
          {profile.experienceYears === null
            ? missing
            : profile.experienceYears === 1
              ? '1 year'
              : `${profile.experienceYears} years`}
        </Row>
        <Row label="Languages">
          {profile.languages.length ? profile.languages.join(', ') : missing}
        </Row>
      </Section>

      <Section step="skills" title="Skills" editable={editable}>
        <Row label="You do">
          {services.length ? (
            <ul className="flex flex-wrap gap-2">
              {services.map((s) => (
                <li
                  key={s.id}
                  className="bg-secondary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm"
                >
                  <ServiceIcon name={s.icon} className="text-fg-brand-primary size-4" />
                  {s.name}
                </li>
              ))}
            </ul>
          ) : (
            missing
          )}
        </Row>
      </Section>

      <Section step="area" title="Where you work" editable={editable}>
        <Row label="City">
          {city ? `${city.name}, ${city.state}${city.active ? '' : ' (coming soon)'}` : missing}
        </Row>
        <Row label="Area">{profile.area ?? missing}</Row>
      </Section>

      <Section step="id" title="ID check" editable={editable}>
        <Row label="ID">{doc ? `${ID_TYPE_LABELS[doc.type]} ending ${doc.last4}` : missing}</Row>
        <Row label="Photos">
          {doc
            ? doc.frontFileId && doc.selfieFileId
              ? 'ID photo and selfie added'
              : 'Checked and deleted'
            : missing}
        </Row>
      </Section>
    </div>
  );
}

/** What is still missing, each with a link to the step that fixes it. */
export function GapList({ gaps }: { gaps: ProfileGap[] }) {
  if (!gaps.length) {
    return (
      <p className="bg-success-primary text-success-primary flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium">
        <CheckCircle className="size-5 shrink-0" aria-hidden />
        Everything's filled in. You're ready to send it.
      </p>
    );
  }
  const label = (step: ProfileGap['step']) => STEPS.find((s) => s.id === step)?.label ?? step;
  return (
    <div className="bg-warning-primary rounded-2xl p-4">
      <p className="text-warning-primary flex items-center gap-2 text-sm font-semibold">
        <AlertCircle className="size-5 shrink-0" aria-hidden />
        Still to do before you can send
      </p>
      <ul className="mt-2 flex flex-col">
        {gaps.map((gap) => (
          <li key={gap.message}>
            <a
              href={`/onboarding?step=${gap.step}`}
              className="text-primary hover:bg-primary/60 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-sm"
            >
              <span>{gap.message}</span>
              <span className="text-secondary shrink-0 font-semibold underline underline-offset-2">
                {label(gap.step)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
