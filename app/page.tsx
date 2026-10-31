'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, UsersRound, CalendarCheck, ArrowRight, Check, ClipboardCheck, ClipboardList } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  getStudents,
  getGroups,
  getGroupMembers,
  getVisits,
  getStudentProgress,
  logVisit,
} from '@/lib/db';
import { Group, Student, StudentVisitParticipation } from '@/lib/types';
import { formatDate, isToday } from '@/lib/utils';
import { VisitDialog } from '@/components/visit-dialog';
import { useAuthMode } from '@/components/auth-mode';

interface GroupCard {
  group: Group;
  memberCount: number;
  students: Student[];
  visitCount: number;
  lastVisit?: string;
}

export default function DashboardPage() {
  const { isGuest, requestSignIn } = useAuthMode();
  const [groups, setGroups] = useState<GroupCard[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [studentStatusCounts, setStudentStatusCounts] = useState({ notStarted: 0, inProgress: 0, completed: 0 });
  const [todayVisits, setTodayVisits] = useState(0);
  const [visitTarget, setVisitTarget] = useState<{ id: string; name: string; students: Student[] } | null>(null);

  function load() {
    const allStudents = getStudents();
    const groupList = getGroups();
    const allVisits = getVisits();

    setStudentCount(allStudents.length);
    const progressByStudent = new Map(getStudentProgress().map(record => [record.student_id, record.status]));
    const statusCounts = { notStarted: 0, inProgress: 0, completed: 0 };
    allStudents.forEach(student => {
      const status = progressByStudent.get(student.id) || 'Not started';
      if (status === 'Completed') statusCounts.completed += 1;
      else if (status === 'In progress') statusCounts.inProgress += 1;
      else statusCounts.notStarted += 1;
    });
    setStudentStatusCounts(statusCounts);
    setTodayVisits(allVisits.filter(v => isToday(v.visited_at)).length);

    const cards: GroupCard[] = groupList.map(g => {
      const members = getGroupMembers(g.id);
      const groupStudents = members.map(member => allStudents.find(student => student.id === member.student_id)).filter((student): student is Student => Boolean(student));
      const visits = allVisits.filter(v => v.group_id === g.id).sort(
        (a, b) => new Date(b.visited_at).getTime() - new Date(a.visited_at).getTime()
      );
      return {
        group: g,
        memberCount: members.length,
        students: groupStudents,
        visitCount: visits.length,
        lastVisit: visits[0]?.visited_at,
      };
    });
    setGroups(cards);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    window.addEventListener('tracker-data-ready', load);
    return () => window.removeEventListener('tracker-data-ready', load);
  }, []);

  function handleLogVisit(groupId: string, groupName: string, students: Student[]) {
    if (isGuest) { requestSignIn(); return; }
    setVisitTarget({ id: groupId, name: groupName, students });
  }

  function handleSaveVisit(notes: string, participation: StudentVisitParticipation[]) {
    if (!visitTarget) return;
    logVisit(visitTarget.id, notes, participation);
    load();
    setVisitTarget(null);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Overview of all student project groups</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-xl">
                <Users className="text-blue-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Students</p>
                <p className="text-2xl font-bold">{studentCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-xl">
                <UsersRound className="text-purple-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Groups</p>
                <p className="text-2xl font-bold">{groups.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-xl">
                <CalendarCheck className="text-green-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Visits Today</p>
                <p className="text-2xl font-bold">{todayVisits}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Students not started</p><p className="mt-1 text-2xl font-bold">{studentStatusCounts.notStarted}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Students in progress</p><p className="mt-1 text-2xl font-bold">{studentStatusCounts.inProgress}</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">Students completed</p><p className="mt-1 text-2xl font-bold">{studentStatusCounts.completed}</p></CardContent></Card>
      </div>

      {/* Group cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">Project Groups</h2>
          <Link href="/groups">
            <Button variant="ghost" size="sm" className="gap-1 text-blue-600">
              View all <ArrowRight size={14} />
            </Button>
          </Link>
        </div>

        {groups.length === 0 ? (
          <Card>
            <CardContent className="pt-12 pb-12 text-center text-gray-500">
              <ClipboardList className="mx-auto mb-3 text-gray-300" size={40} />
              <p>No groups yet. Create your first group.</p>
              <Link href="/groups">
                <Button className="mt-4">Create Group</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups.map(({ group, memberCount, students: groupStudents, visitCount, lastVisit }) => (
              <Card key={group.id} className="h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="text-base">{group.group_name}</CardTitle>
                      <p className="mt-1 text-sm text-gray-500">{group.project_title}</p>
                    </div>
                    <div className="grid size-[68px] shrink-0 place-content-center rounded-full border-[5px] border-teal-400/80 bg-teal-400/5 text-center shadow-[0_0_22px_rgba(63,225,214,0.12)]">
                      <span className="text-xl font-bold leading-none">{visitCount}</span>
                      <span className="mt-1 text-[9px] uppercase tracking-wide text-gray-500">{visitCount === 1 ? 'visit' : 'visits'}</span>
                    </div>
                  </div>
                  <p className="mt-3 flex items-center gap-2 text-sm text-gray-600">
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
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 gap-2 rounded-full bg-teal-400 text-slate-950 hover:bg-teal-300 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300"
                      onClick={() => handleLogVisit(group.id, group.group_name, groupStudents)}
                    >
                      <ClipboardCheck size={15} /> Log Visit
                    </Button>
                    <Link href={`/groups/${group.id}`} className="flex-1">
                      <Button size="sm" className="w-full gap-1 rounded-full">
                        View <ArrowRight size={13} />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {visitTarget && (
        <VisitDialog
          key={visitTarget.id}
          open={!!visitTarget}
          onClose={() => setVisitTarget(null)}
          onLog={handleSaveVisit}
          groupName={visitTarget.name}
          students={visitTarget.students}
        />
      )}
    </div>
  );
}
