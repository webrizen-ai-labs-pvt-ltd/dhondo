import type { Metadata } from 'next';
import type { Catalog } from '@dhondo/shared';
import { AdminShell } from '@/components/admin-shell';
import { CitiesEditor, ServicesEditor } from '@/components/catalog-editor';
import { PageHeading, Panel } from '@/components/page-parts';
import { auth } from '@/lib/auth';

export const metadata: Metadata = { title: 'Catalog' };

export default async function CatalogPage() {
  await auth.requireViewer();
  const catalog = await auth.api<Catalog>('/v1/admin/catalog');
  const liveCities = catalog.cities.filter((c) => c.active).length;
  const activeServices = catalog.services.filter((s) => s.active).length;

  return (
    <AdminShell>
      <PageHeading
        eyebrow="Catalog"
        title="What we offer, and where"
        description="Nothing here is ever deleted, because requests and Captain profiles point at it. Switch something off instead: it disappears for customers and new Captains, and everything already using it keeps working."
      />

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Panel
          title="Cities"
          description={`${liveCities} live of ${catalog.cities.length}. Customers can only post requests in live cities.`}
        >
          <CitiesEditor cities={catalog.cities} />
        </Panel>
        <Panel
          title="Services"
          description={`${activeServices} switched on of ${catalog.services.length}. Captains pick these as skills.`}
        >
          <ServicesEditor services={catalog.services} />
        </Panel>
      </div>
    </AdminShell>
  );
}
