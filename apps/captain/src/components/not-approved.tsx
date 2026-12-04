import { ArrowRight, Hourglass01 } from '@untitledui/icons';
import type { CaptainStatus } from '@dhondo/shared';
import { Button } from '@dhondo/ui/base/buttons/button';
import { IconTile } from '@dhondo/ui/dhondo/icon-tile';

/** Shown on job pages before our team has approved the Captain. */
export function NotApproved({
  status,
  message,
}: {
  status: CaptainStatus | null;
  message?: string;
}) {
  const draft = status === 'draft' || status === 'changes_requested';
  return (
    <section className="surface-card flex flex-col items-start gap-4 rounded-3xl p-6 sm:p-8">
      <IconTile tone="ink">
        <Hourglass01 />
      </IconTile>
      <div>
        <h2 className="text-primary text-lg font-semibold">
          Requests show up once you're approved
        </h2>
        <p className="text-md text-tertiary mt-1">
          {message ??
            (draft
              ? 'Finish your profile and send it to our team. Once they approve it, requests near you appear here.'
              : status === 'submitted'
                ? "Our team is checking your profile. We'll email you as soon as you're approved."
                : "Your account can't take jobs right now. See the note on your home page.")}
        </p>
      </div>
      <Button
        size="xl"
        color="primary"
        href={draft ? '/onboarding' : '/'}
        iconTrailing={<ArrowRight data-icon="trailing" className="size-5 shrink-0" />}
      >
        {draft ? 'Finish my profile' : 'Go home'}
      </Button>
    </section>
  );
}
