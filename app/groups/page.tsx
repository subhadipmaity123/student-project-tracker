'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ClipboardCheck, ClipboardList, Plus, Trash2, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GroupForm } from '@/components/group-form';
import { VisitDialog } from '@/components/visit-dialog';
import { getGroups, getStudents, getGroupMembers, getVisits, createGroup, deleteGroup, getAssignedStudentIds, logVisit } from '@/lib/db';
import { Group, Student, StudentVisitParticipation, GroupFormData } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { useAuthMode } from '@/components/auth-mode';

interface GroupCard {
  group: Group;
  memberCount: number;
  students: Student[];
  visitCount: number;
  lastVisit?: string;
}

export default function GroupsPage() {
  const { isGuest, requestSignIn } = useAuthMode();
  const [groups, setGroups] = useState<GroupCard[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [visitTarget, setVisitTarget] = useState<{ id: string; name: string; students: Student[] } | null>(null);

  function load() {
    const allStudents = getStudents();
    const allGroups = getGroups();
    const allVisits = getVisits();
    const assignedIds = getAssignedStudentIds();
    setStudents(allStudents.filter(student => !assignedIds.includes(student.id)));

    const cards: GroupCard[] = allGroups.map(group => {
      const members = getGroupMembers(group.id);
      const groupStudents = members.map(member => allStudents.find(student => student.id === member.student_id)).filter((student): student is Student => Boolean(student));
      const visits = allVisits.filter(visit => visit.group_id === group.id).sort(
        (a, b) => new Date(b.visited_at).getTime() - new Date(a.visited_at).getTime()
      );
      return {
        group,
        memberCount: members.length,
        students: groupStudents,
        visitCount: visits.length,
        lastVisit: visits[0]?.visited_at,
      };
    });
    setGroups(cards);
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  function handleDelete(group: Group) {
    if (isGuest) { requestSignIn(); return; }
    const confirmed = confirm(`Delete “${group.group_name}”? This also deletes its member assignments and visit history. This cannot be undone.`);
    if (!confirmed) return;
    deleteGroup(group.id);
    load();
  }

  function handleCreate(data: GroupFormData) {
    if (isGuest) { requestSignIn(); return; }
    createGroup(data);
    load();
    setCreateOpen(false);
  }

  function handleLogVisit(notes: string, participation: StudentVisitParticipation[]) {
    if (isGuest) { requestSignIn(); return; }
    if (!visitTarget) return;
    logVisit(visitTarget.id, notes, participation);
    load();
    setVisitTarget(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Groups</h1>
          <p className="text-gray-500 text-sm mt-1">{groups.length} project groups</p>
        </div>
        <Button onClick={() => isGuest ? requestSignIn() : setCreateOpen(true)} className="gap-2">
          <Plus size={16} /> Create Group
        </Button>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="pt-16 pb-16 text-center text-gray-500">
            <ClipboardList className="mx-auto mb-3 text-gray-300" size={40} />
            <p>No groups yet. Create your first project group.</p>
            <Button className="mt-4" onClick={() => isGuest ? requestSignIn() : setCreateOpen(true)}>Create Group</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map(({ group, memberCount, students: groupStudents, visitCount, lastVisit }) => (
            <Card key={group.id} className="h-full">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/groups/${group.id}`} className="group/link">
                      <CardTitle className="text-base transition-colors group-hover/link:text-blue-600">
                        {group.group_name}
                      </CardTitle>
                    </Link>
                    <p className="mt-1 text-sm text-gray-500">{group.project_title}</p>
                  </div>
                  <div className="grid size-[68px] shrink-0 place-content-center rounded-full border-[5px] border-teal-400/80 bg-teal-400/5 text-center shadow-[0_0_22px_rgba(63,225,214,0.12)]">
                    <span className="text-xl font-bold leading-none">{visitCount}</span>
                    <span className="mt-1 text-[9px] uppercase tracking-wide text-gray-500">{visitCount === 1 ? 'visit' : 'visits'}</span>
                  </div>
                </div>
                <p className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                  <Users size={15} />
                  {memberCount} member{memberCount !== 1 ? 's' : ''}
                  <span aria-hidden="true">·</span>
                  {lastVisit ? `Last seen ${formatDate(lastVisit)}` : 'Not visited yet'}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex min-h-8 items-center gap-2 overflow-x-auto pb-1" aria-label={`${visitCount} visit marks`}>
                  {visitCount === 0 ? (
                    <span className="text-xs text-gray-500">No visit marks yet</span>
                  ) : Array.from({ length: visitCount }, (_, index) => (
                    <span
                      key={`${group.id}-visit-${index + 1}`}
                      title={`Visit ${index + 1}`}
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-pink-400 text-slate-950 shadow-sm"
                    >
                      <Check size={16} strokeWidth={3} />
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => isGuest ? requestSignIn() : setVisitTarget({ id: group.id, name: group.group_name, students: groupStudents })}
                    className="flex-1 gap-2 rounded-full bg-teal-400 text-slate-950 hover:bg-teal-300 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300"
                  >
                    <ClipboardCheck size={16} /> Log Visit
                  </Button>
                  <Link href={`/groups/${group.id}`} className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-muted">
                    Details <ArrowRight size={14} />
                  </Link>
                  {!isGuest && (
                    <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${group.group_name}`} title="Delete group" className="shrink-0 text-gray-500 hover:text-red-600" onClick={() => handleDelete(group)}>
                      <Trash2 size={16} />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <GroupForm
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreate}
        students={students}
      />
      {visitTarget && (
        <VisitDialog
          key={visitTarget.id}
          open={!!visitTarget}
          onClose={() => setVisitTarget(null)}
          onLog={handleLogVisit}
          groupName={visitTarget.name}
          students={visitTarget.students}
        />
      )}
    </div>
  );
}