'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Pencil, Check, X, Plus, Trash2, CalendarCheck, UserMinus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { VisitDialog } from '@/components/visit-dialog';
import {
  getGroupById,
  updateGroup,
  getGroupMembers,
  getStudents,
  getVisits,
  getStudentProgress,
  updateStudentProgress,
  logVisit,
  addGroupMembers,
  removeGroupMember,
  deleteGroup,
  getAssignedStudentIds,
  updateGroupProgress,
} from '@/lib/db';
import { Group, Student, Visit, ProjectStatus, StudentVisitParticipation, EffortRating, StudentProgress, StudentWorkStatus } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';
import { useAuthMode } from '@/components/auth-mode';

const EFFORT_LABELS: Record<EffortRating, string> = {
  'not-rated': 'Not rated',
  'needs-support': 'Needs support',
  developing: 'Developing',
  consistent: 'Consistent contribution',
  strong: 'Strong contribution',
};

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isGuest, requestSignIn } = useAuthMode();
  const groupId = params.id as string;

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<Student[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [studentProgress, setStudentProgress] = useState<StudentProgress[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);

  const [editingName, setEditingName] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [nameVal, setNameVal] = useState('');
  const [titleVal, setTitleVal] = useState('');

  const [visitDialogOpen, setVisitDialogOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedNewMembers, setSelectedNewMembers] = useState<string[]>([]);

  function load() {
    const g = getGroupById(groupId);
    if (!g) {
      router.push('/groups');
      return;
    }

    setGroup(g);
    setNameVal(g.group_name);
    setTitleVal(g.project_title);

    const memberIds = getGroupMembers(groupId).map(member => member.student_id);
    const students = getStudents();

    setAllStudents(students);
    setMembers(students.filter(student => memberIds.includes(student.id)));

    const groupVisits = getVisits(groupId).sort(
      (a, b) => new Date(b.visited_at).getTime() - new Date(a.visited_at).getTime()
    );

    setVisits(groupVisits);
    setStudentProgress(getStudentProgress(groupId));
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => {
    load();
  }, [groupId]);

  function saveName() {
    if (isGuest) {
      requestSignIn();
      return;
    }

    if (nameVal.trim()) {
      updateGroup(groupId, { group_name: nameVal });
      load();
    }

    setEditingName(false);
  }

  function saveTitle() {
    if (isGuest) {
      requestSignIn();
      return;
    }

    if (titleVal.trim()) {
      updateGroup(groupId, { project_title: titleVal });
      load();
    }

    setEditingTitle(false);
  }

  function handleDeleteGroup() {
    if (!confirm('Delete this group, its visit history, and member links?')) return;

    deleteGroup(groupId);
    router.push('/groups');
  }

  function handleStatusChange(status: ProjectStatus) {
    if (isGuest) {
      requestSignIn();
      return;
    }

    updateGroupProgress(groupId, { status });
    load();
  }

  function handleStudentProgressChange(studentId: string, changes: Partial<Pick<StudentProgress, 'status' | 'marks' | 'submitted'>>) {
    if (isGuest) { requestSignIn(); return; }
    updateStudentProgress(groupId, studentId, changes);
    setStudentProgress(getStudentProgress(groupId));
  }

  function toggleSubmissionTracking() {
    if (isGuest) { requestSignIn(); return; }
    updateGroupProgress(groupId, { submissions_enabled: !group?.submissions_enabled });
    load();
  }

  function handleLogVisit(notes: string, participation: StudentVisitParticipation[]) {
    if (isGuest) {
      requestSignIn();
      return;
    }

    logVisit(groupId, notes, participation);
    load();
    setVisitDialogOpen(false);
  }

  function handleRemoveMember(studentId: string) {
    if (isGuest) {
      requestSignIn();
      return;
    }

    if (confirm('Remove this student from the group?')) {
      removeGroupMember(groupId, studentId);
      load();
    }
  }

  function handleAddMembers() {
    if (isGuest) {
      requestSignIn();
      return;
    }

    if (selectedNewMembers.length === 0) {
      setAddMemberOpen(false);
      return;
    }

    addGroupMembers(groupId, selectedNewMembers);
    setSelectedNewMembers([]);
    setMemberSearch('');
    setAddMemberOpen(false);
    load();
  }

  const alreadyMemberIds = members.map(member => member.id);
  const assignedElsewhere = new Set(getAssignedStudentIds(groupId));

  const availableStudents = allStudents.filter(student =>
    !alreadyMemberIds.includes(student.id) &&
    !assignedElsewhere.has(student.id) &&
    `${student.name} ${student.roll_no}`.toLowerCase().includes(memberSearch.toLowerCase())
  );

  const participationSummary = members.map(student => {
    const records = visits.flatMap(visit =>
      (visit.participation || []).filter(record => record.student_id === student.id)
    );

    return {
      student,
      records,
      attendedCount: records.filter(record => record.attended).length,
      ratedCount: records.filter(record => record.effort_rating !== 'not-rated').length,
      latest: records[0],
    };
  });

  const progressByStudent = new Map(studentProgress.map(record => [record.student_id, record]));
  const workStatusCounts = members.reduce((counts, student) => {
    const status = progressByStudent.get(student.id)?.status || 'Not started';
    counts[status] += 1;
    return counts;
  }, { 'Not started': 0, 'In progress': 0, Completed: 0 });

  if (!group) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/groups')}>
          <ArrowLeft size={20} />
        </Button>

        <div className="min-w-0 flex-1">
          {editingName ? (
            <div className="flex items-center gap-2">
              <Input
                value={nameVal}
                onChange={event => setNameVal(event.target.value)}
                className="h-9 w-60 text-xl font-bold"
              />
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveName}>
                <Check size={16} />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingName(false)}>
                <X size={16} />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{group.group_name}</h1>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-gray-400"
                onClick={() => isGuest ? requestSignIn() : setEditingName(true)}
              >
                <Pencil size={14} />
              </Button>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="text-sm text-gray-500" htmlFor="project-status">Project status</label>
            <label className="text-sm text-gray-500" htmlFor="project-due-date">Due date</label>

            <input
              id="project-due-date"
              type="date"
              value={group.due_date || ''}
              onChange={event => {
                if (isGuest) {
                  requestSignIn();
                  return;
                }
                updateGroupProgress(groupId, { due_date: event.target.value });
                load();
              }}
              className="h-9 rounded-md border border-gray-200 bg-white px-3 text-sm shadow-sm"
            />

            <select
              id="project-status"
              value={group.status || 'Not started'}
              onChange={event => handleStatusChange(event.target.value as ProjectStatus)}
              className="h-9 rounded-md border border-gray-200 bg-white px-3 text-sm shadow-sm"
            >
              {(['Not started', 'In progress', 'Needs attention', 'Completed'] as ProjectStatus[]).map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {editingTitle ? (
            <div className="mt-1 flex items-center gap-2">
              <Input
                value={titleVal}
                onChange={event => setTitleVal(event.target.value)}
                className="h-8 w-72 text-sm"
              />
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={saveTitle}>
                <Check size={14} />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingTitle(false)}>
                <X size={14} />
              </Button>
            </div>
          ) : (
            <div className="mt-1 flex items-center gap-2">
              <p className="text-sm text-gray-500">{group.project_title}</p>
              <Button
                size="icon"
                variant="ghost"
                className="h-6 w-6 text-gray-400"
                onClick={() => isGuest ? requestSignIn() : setEditingTitle(true)}
              >
                <Pencil size={12} />
              </Button>
            </div>
          )}
        </div>

        <Button
          className="shrink-0 gap-2"
          onClick={() => isGuest ? requestSignIn() : setVisitDialogOpen(true)}
        >
          <CalendarCheck size={16} />
          Mark Visit Today
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Members ({members.length})</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1"
                  onClick={() => isGuest ? requestSignIn() : setAddMemberOpen(true)}
                >
                  <Plus size={14} /> Add
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-2">
              {members.length === 0 && (
                <p className="py-4 text-center text-sm text-gray-400">No members yet</p>
              )}

              {members.map(member => (
                <div key={member.id} className="flex items-start justify-between rounded-lg bg-gray-50 p-3">
                  <div>
                    <p className="text-sm font-medium">{member.name}</p>
                    <p className="text-xs text-gray-500">
                      {member.roll_no} · {member.branch} S{member.semester}
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0 text-gray-400 hover:text-red-500"
                    onClick={() => handleRemoveMember(member.id)}
                  >
                    <UserMinus size={14} />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Visit History ({visits.length})</CardTitle>
                <Badge variant="outline">
                  {visits.length} total visit{visits.length !== 1 ? 's' : ''}
                </Badge>
              </div>
            </CardHeader>

            <CardContent>
              {visits.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  <CalendarCheck className="mx-auto mb-2 text-gray-200" size={36} />
                  <p className="text-sm">No visits logged yet.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => isGuest ? requestSignIn() : setVisitDialogOpen(true)}
                  >
                    Log First Visit
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {visits.map(visit => (
                    <div key={visit.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                          {visit.visit_number}
                        </div>
                        <div className="mt-1 w-px flex-1 bg-gray-200" />
                      </div>

                      <div className="flex-1 pb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">Visit #{visit.visit_number}</span>
                          <span className="text-xs text-gray-400">{formatDateTime(visit.visited_at)}</span>
                        </div>

                        {visit.notes ? (
                          <p className="mt-1 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-600">{visit.notes}</p>
                        ) : (
                          <p className="mt-1 text-sm italic text-gray-400">No notes</p>
                        )}

                        {visit.participation?.length ? (
                          <div className="mt-3 rounded-md border p-3">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                              Individual attendance & effort
                            </p>
                            <div className="space-y-2">
                              {visit.participation.map(record => (
                                <div key={record.student_id} className="flex flex-wrap items-start justify-between gap-2 text-sm">
                                  <div>
                                    <span className="font-medium">{record.student_name}</span>
                                    <span className="ml-2 text-gray-500">{record.attended ? 'Present' : 'Absent'}</span>
                                    <span className="ml-2 text-gray-500">{EFFORT_LABELS[record.effort_rating]}</span>
                                    {record.feedback?.trim() && (
                                      <p className="mt-1 text-xs text-gray-500">{record.feedback}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs italic text-gray-400">
                            Individual attendance and effort were not recorded for this visit.
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Individual student progress</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Attendance and contribution recorded at each group visit.
              </p>
            </div>
            <Badge variant="outline">{members.length} students</Badge>
          </div>
        </CardHeader>

        <CardContent>
          {members.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Add students to this group to track individual progress.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Attendance</TableHead>
                    <TableHead>Latest contribution</TableHead>
                    <TableHead>Latest feedback</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participationSummary.map(({ student, records, attendedCount, latest }) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <p className="font-medium">{student.name}</p>
                        <p className="text-xs text-muted-foreground">Roll {student.roll_no}</p>
                      </TableCell>
                      <TableCell>{attendedCount} / {records.length} tracked visits</TableCell>
                      <TableCell>
                        {latest ? EFFORT_LABELS[latest.effort_rating] : 'No individual records yet'}
                      </TableCell>
                      <TableCell className="max-w-[260px] whitespace-normal text-muted-foreground">
                        {latest?.feedback?.trim() || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-base">Student project progress & marks</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Set each student’s status and mark out of 100. Students without a saved status count as not started.</p>
            </div>
            <Button type="button" variant={group.submissions_enabled ? 'default' : 'outline'} onClick={toggleSubmissionTracking}>
              {group.submissions_enabled ? 'Pause submission tracking' : 'Enable submission tracking'}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 pt-3">
            <Badge variant="outline">Not started: {workStatusCounts['Not started']}</Badge>
            <Badge variant="outline">In progress: {workStatusCounts['In progress']}</Badge>
            <Badge variant="outline">Completed: {workStatusCounts.Completed}</Badge>
            <Badge variant="outline">Submissions {group.submissions_enabled ? 'enabled' : 'paused'}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">Submission tracking is a teacher-managed register: mark a student submitted after receiving their work. This does not create student accounts or upload files.</p>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Add students to this group to track their progress and marks.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Project status</TableHead><TableHead>Marks / 100</TableHead><TableHead>Submission</TableHead></TableRow></TableHeader>
                <TableBody>
                  {members.map(student => {
                    const record = progressByStudent.get(student.id);
                    return <TableRow key={student.id}>
                      <TableCell><p className="font-medium">{student.name}</p><p className="text-xs text-muted-foreground">Roll {student.roll_no}</p></TableCell>
                      <TableCell><select aria-label={student.name + ' project status'} value={record?.status || 'Not started'} onChange={event => handleStudentProgressChange(student.id, { status: event.target.value as StudentWorkStatus })} className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option>Not started</option><option>In progress</option><option>Completed</option></select></TableCell>
                      <TableCell><Input aria-label={student.name + ' marks out of 100'} type="number" min="0" max="100" step="1" value={record?.marks ?? ''} placeholder="—" onChange={event => { const raw = event.target.value; const value = raw === '' ? null : Number(raw); if (value === null || Number.isFinite(value)) handleStudentProgressChange(student.id, { marks: value === null ? null : Math.max(0, Math.min(100, value)) }); }} className="w-24" /></TableCell>
                      <TableCell><Button type="button" size="sm" variant={record?.submitted ? 'default' : 'outline'} disabled={!group.submissions_enabled} onClick={() => handleStudentProgressChange(student.id, { submitted: !record?.submitted })}>{record?.submitted ? 'Submitted ✓' : 'Mark submitted'}</Button></TableCell>
                    </TableRow>;
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button variant="destructive" size="sm" onClick={handleDeleteGroup}>
          <Trash2 size={14} className="mr-2" />Delete group
        </Button>
      </div>

      {visitDialogOpen && (
        <VisitDialog
          key={groupId}
          open={visitDialogOpen}
          onClose={() => setVisitDialogOpen(false)}
          onLog={handleLogVisit}
          groupName={group.group_name}
          students={members}
        />
      )}

      <Dialog
        open={addMemberOpen}
        onOpenChange={value => {
          if (!value) {
            setAddMemberOpen(false);
            setSelectedNewMembers([]);
            setMemberSearch('');
          }
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Add Members</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              placeholder="Search students..."
              value={memberSearch}
              onChange={event => setMemberSearch(event.target.value)}
            />

            <div className="max-h-60 divide-y overflow-y-auto rounded-md border">
              {availableStudents.length === 0 ? (
                <p className="p-4 text-center text-sm text-gray-400">
                  {allStudents.length === members.length
                    ? 'All students are already members.'
                    : 'No students found.'}
                </p>
              ) : (
                availableStudents.map(student => (
                  <label
                    key={student.id}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-gray-50"
                  >
                    <Checkbox
                      checked={selectedNewMembers.includes(student.id)}
                      onCheckedChange={() => setSelectedNewMembers(current =>
                        current.includes(student.id)
                          ? current.filter(id => id !== student.id)
                          : [...current, student.id]
                      )}
                    />
                    <span className="text-sm">
                      <span className="font-medium">{student.name}</span>{' '}
                      <span className="text-gray-400">({student.roll_no}) {student.branch}</span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAddMemberOpen(false);
                setSelectedNewMembers([]);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleAddMembers} disabled={selectedNewMembers.length === 0}>
              Add {selectedNewMembers.length > 0 ? `(${selectedNewMembers.length})` : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}