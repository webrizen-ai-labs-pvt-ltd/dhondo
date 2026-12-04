import { ArrowLeft, ImageX, Star01 } from '@untitledui/icons';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApiRequestError } from '@dhondo/auth-kit';
import {
  CAPTAIN_DECISIONS_FROM,
  CAPTAIN_STATUS_LABELS,
  ID_TYPE_LABELS,
  type CaptainProfile,
  type PublicUser,
} from '@dhondo/shared';
import { Avatar } from '@dhondo/ui/base/avatar/avatar';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { Button } from '@dhondo/ui/base/buttons/button';
import { initialsOf } from '@dhondo/ui/dhondo/initials';
import { AdminShell } from '@/components/admin-shell';
import { CaptainDecisionPanel } from '@/components/captain-decision-panel';
import { Detail, Panel } from '@/components/page-parts';
import { auth } from '@/lib/auth';
import { adminCatalog } from '@/lib/catalog';
import { dateTime, shortDate, waitingFor } from '@/lib/format';
import { captainStatusColor } from '@/lib/status';

export const metadata: Metadata = { title: 'Captain' };

async function load(id: string) {
  if (!/^[0-9a-f]{24}$/i.test(id)) notFound();
  try {
    return await auth.api<{ profile: CaptainProfile; user: PublicUser }>(
      `/v1/admin/captains/${id}`,
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) notFound();
    throw error;
  }
}

export default async function CaptainPage({ params }: PageProps<'/captains/[id]'>) {
  await auth.requireViewer();
  const { id } = await params;
  const [{ profile, user }, catalog] = await Promise.all([load(id), adminCatalog()]);
  const name = profile.name ?? user.name ?? profile.email;
  const idDoc = profile.idDocument;
  const history = [...profile.history].reverse();

  return (
    <AdminShell>
      <Button
        href={`/captains?status=${profile.status}`}
        color="link-gray"
        iconLeading={<ArrowLeft data-icon="leading" className="size-5 shrink-0" />}
      >
        {CAPTAIN_STATUS_LABELS[profile.status]}
      </Button>

      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar
          size="2xl"
          src={profile.photoFileId ? `/files/${profile.photoFileId}` : undefined}
          alt=""
          initials={initialsOf({ name: profile.name, email: profile.email })}
          contentClassName="bg-marigold/20 text-ink"
        />
        <div className="min-w-0">
          <p className="eyebrow text-brand-secondary">Captain</p>
          <h1 className="headline text-display-sm text-primary mt-1">{name}</h1>
          <div className="text-tertiary mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Badge type="pill-color" size="md" color={captainStatusColor[profile.status]}>
              {CAPTAIN_STATUS_LABELS[profile.status]}
            </Badge>
            {profile.status === 'submitted' && <span>{waitingFor(profile.submittedAt)}</span>}
            {profile.status === 'approved' && (
              <span className="flex items-center gap-1">
                <Star01 className="text-marigold size-4" aria-hidden />
                {profile.rating.count > 0
                  ? `${profile.rating.average.toFixed(1)} from ${profile.rating.count} reviews`
                  : 'No reviews yet'}
                {' · '}
                {profile.jobsDone} jobs done
              </span>
            )}
          </div>
        </div>
      </div>

      {profile.latestNote && profile.status !== 'approved' && (
        <p className="surface-card text-secondary mt-6 rounded-2xl p-4 text-sm">
          <span className="text-primary font-semibold">Latest note to the Captain: </span>
          {profile.latestNote}
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Profile">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Email">
                <a href={`mailto:${profile.email}`} className="break-all hover:underline">
                  {profile.email}
                </a>
              </Detail>
              <Detail label="Mobile">
                {profile.phone ? (
                  <a href={`tel:+91${profile.phone}`} className="hover:underline">
                    +91 {profile.phone}
                  </a>
                ) : (
                  <Missing />
                )}
              </Detail>
              <Detail label="City and area">
                {[catalog.cityName(profile.cityId), profile.area].filter(Boolean).join(' · ') || (
                  <Missing />
                )}
              </Detail>
              <Detail label="Experience">
                {profile.experienceYears === null ? (
                  <Missing />
                ) : (
                  `${profile.experienceYears} year${profile.experienceYears === 1 ? '' : 's'}`
                )}
              </Detail>
              <Detail label="Languages">{profile.languages.join(', ') || <Missing />}</Detail>
              <Detail label="Joined">{shortDate(profile.createdAt)}</Detail>
              <div className="sm:col-span-2">
                <Detail label="Skills">
                  {profile.serviceIds.length === 0 ? (
                    <Missing />
                  ) : (
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {profile.serviceIds.map((sid) => (
                        <Badge key={sid} type="pill-color" size="md" color="gray">
                          {catalog.serviceName(sid)}
                        </Badge>
                      ))}
                    </span>
                  )}
                </Detail>
              </div>
              <div className="sm:col-span-2">
                <Detail label="About their work">
                  {profile.bio ? (
                    <span className="whitespace-pre-line">{profile.bio}</span>
                  ) : (
                    <Missing />
                  )}
                </Detail>
              </div>
            </dl>
          </Panel>

          <Panel
            title="ID check"
            description={
              idDoc ? `${ID_TYPE_LABELS[idDoc.type]}, ending ${idDoc.last4}` : 'No ID uploaded yet.'
            }
          >
            {idDoc && (
              <div className="grid gap-4 sm:grid-cols-2">
                <IdPhoto label="ID photo" fileId={idDoc.frontFileId} />
                <IdPhoto label="Selfie" fileId={idDoc.selfieFileId} />
              </div>
            )}
            {profile.photoFileId && idDoc?.selfieFileId && (
              <p className="text-tertiary mt-3 text-sm">
                Compare the selfie with the profile photo at the top.
              </p>
            )}
          </Panel>

          <Panel title="History">
            {history.length === 0 ? (
              <p className="text-tertiary text-sm">Nothing has happened yet.</p>
            ) : (
              <ol className="border-secondary relative flex flex-col gap-5 border-l pl-5">
                {history.map((event, i) => (
                  <li key={`${event.at}-${i}`} className="relative">
                    <span
                      aria-hidden
                      className="bg-marigold ring-primary absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4"
                    />
                    <p className="text-primary text-sm font-semibold">
                      {CAPTAIN_STATUS_LABELS[event.status]}
                      <span className="text-tertiary font-normal">
                        {' '}
                        by {event.by === 'admin' ? 'an admin' : 'the Captain'} ·{' '}
                        {dateTime(event.at)}
                      </span>
                    </p>
                    {event.note && (
                      <p className="text-secondary mt-1 text-sm whitespace-pre-line">
                        “{event.note}”
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <Panel
            title="Your decision"
            description={
              CAPTAIN_DECISIONS_FROM[profile.status].length > 0
                ? 'The Captain gets an email either way.'
                : undefined
            }
          >
            <CaptainDecisionPanel
              key={`${profile.userId}-${profile.status}`}
              captainId={profile.userId}
              captainName={name}
              decisions={CAPTAIN_DECISIONS_FROM[profile.status]}
              showChecklist={profile.status === 'submitted'}
            />
          </Panel>
        </aside>
      </div>
    </AdminShell>
  );
}

function Missing() {
  return <span className="text-quaternary">Not filled in</span>;
}

function IdPhoto({ label, fileId }: { label: string; fileId: string | null }) {
  return (
    <figure>
      <figcaption className="text-primary mb-2 text-sm font-semibold">{label}</figcaption>
      {fileId ? (
        <a href={`/files/${fileId}`} target="_blank" rel="noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element -- private photo streamed by our own route */}
          <img
            src={`/files/${fileId}`}
            alt={label}
            className="bg-secondary ring-secondary aspect-[4/3] w-full rounded-2xl object-contain ring-1"
          />
        </a>
      ) : (
        <div className="bg-secondary text-tertiary ring-secondary flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl text-sm ring-1">
          <ImageX className="text-fg-quaternary size-6" aria-hidden />
          Deleted after review
        </div>
      )}
    </figure>
  );
}
