'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { PublicUser, Role, UpdateUserBody } from '@dhondo/shared';
import { TableCard, Table } from '@dhondo/ui/application/table/table';
import { Avatar } from '@dhondo/ui/base/avatar/avatar';
import { Badge } from '@dhondo/ui/base/badges/badges';
import { Dropdown } from '@dhondo/ui/base/dropdown/dropdown';
import { initialsOf } from '@dhondo/ui/dhondo/initials';
import { updateUser } from '@/app/actions';

const roleColor: Record<Role, 'brand' | 'blue' | 'error'> = {
  customer: 'blue',
  captain: 'brand',
  admin: 'error',
};

const shortDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Never';

function toggle(roles: Role[], role: Role): Role[] {
  return roles.includes(role) ? roles.filter((r) => r !== role) : [...roles, role];
}

export function SquadTable({
  users,
  total,
  viewerId,
}: {
  users: PublicUser[];
  total: number;
  viewerId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const apply = (user: PublicUser, change: UpdateUserBody, success: string) => {
    if (
      change.status === 'blocked' &&
      !window.confirm(`Block ${user.email}? They'll be signed out everywhere.`)
    )
      return;
    if (change.roles && !change.roles.includes('admin') && user.roles.includes('admin')) {
      if (!window.confirm(`Remove admin access from ${user.email}?`)) return;
    }
    startTransition(async () => {
      const result = await updateUser(user.id, change);
      setNotice(result.ok ? { ok: true, text: success } : { ok: false, text: result.message });
      if (result.ok) router.refresh();
    });
  };

  return (
    <>
      {notice && (
        <p
          role="status"
          className={
            notice.ok ? 'text-success-primary mb-4 text-sm' : 'text-error-primary mb-4 text-sm'
          }
        >
          {notice.text}
        </p>
      )}
      <TableCard.Root>
        <TableCard.Header
          title="People"
          badge={`${total.toLocaleString('en-IN')}`}
          description={pending ? 'Saving…' : 'Newest first.'}
        />
        <Table aria-label="People on Dhondo">
          <Table.Header>
            <Table.Head id="person" label="Person" isRowHeader className="w-full" />
            <Table.Head id="roles" label="Roles" />
            <Table.Head id="status" label="Status" />
            <Table.Head id="joined" label="Joined" />
            <Table.Head id="last" label="Last sign-in" />
            <Table.Head id="actions" />
          </Table.Header>
          <Table.Body
            items={users}
            renderEmptyState={() => (
              <p className="text-tertiary p-6 text-center">Nobody here yet.</p>
            )}
          >
            {(user) => {
              const isSelf = user.id === viewerId;
              return (
                <Table.Row id={user.id}>
                  <Table.Cell>
                    <div className="flex items-center gap-3">
                      <Avatar
                        size="sm"
                        initials={initialsOf(user)}
                        contentClassName="bg-marigold/20 text-ink"
                      />
                      <div className="min-w-0">
                        <p className="text-primary truncate text-sm font-semibold">
                          {user.name ?? 'No name yet'}
                          {isSelf && <span className="text-tertiary ml-1 font-normal">(you)</span>}
                        </p>
                        <p className="text-tertiary truncate text-sm">{user.email}</p>
                      </div>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex flex-wrap gap-1">
                      {user.roles.map((role) => (
                        <Badge key={role} type="pill-color" size="sm" color={roleColor[role]}>
                          {role}
                        </Badge>
                      ))}
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge
                      type="pill-color"
                      size="sm"
                      color={user.status === 'active' ? 'success' : 'gray'}
                    >
                      {user.status}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell className="whitespace-nowrap">{shortDate(user.createdAt)}</Table.Cell>
                  <Table.Cell className="whitespace-nowrap">
                    {shortDate(user.lastSignInAt)}
                  </Table.Cell>
                  <Table.Cell>
                    <Dropdown.Root>
                      <Dropdown.DotsButton aria-label={`Actions for ${user.email}`} />
                      <Dropdown.Popover className="w-56">
                        <Dropdown.Menu
                          disabledKeys={isSelf ? ['admin', 'status'] : []}
                          onAction={(key) => {
                            if (key === 'status') {
                              const status = user.status === 'active' ? 'blocked' : 'active';
                              apply(
                                user,
                                { status },
                                status === 'blocked' ? 'Blocked and signed out.' : 'Unblocked.',
                              );
                              return;
                            }
                            const role = key as Role;
                            apply(user, { roles: toggle(user.roles, role) }, 'Roles updated.');
                          }}
                        >
                          <Dropdown.Item
                            id="customer"
                            label={
                              user.roles.includes('customer') ? 'Remove customer' : 'Make customer'
                            }
                          />
                          <Dropdown.Item
                            id="captain"
                            label={
                              user.roles.includes('captain') ? 'Remove Captain' : 'Make Captain'
                            }
                          />
                          <Dropdown.Item
                            id="admin"
                            label={user.roles.includes('admin') ? 'Remove admin' : 'Make admin'}
                          />
                          <Dropdown.Separator />
                          <Dropdown.Item
                            id="status"
                            label={user.status === 'active' ? 'Block' : 'Unblock'}
                          />
                        </Dropdown.Menu>
                      </Dropdown.Popover>
                    </Dropdown.Root>
                  </Table.Cell>
                </Table.Row>
              );
            }}
          </Table.Body>
        </Table>
      </TableCard.Root>
    </>
  );
}
