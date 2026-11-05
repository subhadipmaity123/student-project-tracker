'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { Download, Upload, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { applySnapshot, getSnapshot, getGroups, getGroupMembers, getVisits, getStudents, getSections, getStudentProgress, getImportedMarks, getImportedAttendance, importMoodleMarks, importSapAttendance } from '@/lib/db';
import { Group, ProjectStatus, Student, ImportedMark, ImportedAttendance } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { AcademicImport } from '@/components/academic-import';
import { useAuthMode } from '@/components/auth-mode';

interface ProgressRow {
  group: Group;
  memberCount: number;
  totalVisits: number;
  lastVisit?: string;
  status: ProjectStatus;
}

interface FollowUpRow {
  group: Group;
  reasons: string[];
}

function getBarColor(visits: number): string {
  if (visits === 0) return '#94a3b8';
  if (visits <= 2) return '#f59e0b';
  return '#22c55e';
}

export default function ProgressPage() {
  const [rows, setRows] = useState<ProgressRow[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [importCounts, setImportCounts] = useState({ marks: 0, attendance: 0 });
  const [importedMarks, setImportedMarks] = useState<ImportedMark[]>([]);
  const [importedAttendance, setImportedAttendance] = useState<ImportedAttendance[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const { isGuest, requestSignIn } = useAuthMode();

  function load() {
    setStudents(getStudents());
    const groups = getGroups();
    const allVisits = getVisits();
    const data: ProgressRow[] = groups.map(g => {
      const members = getGroupMembers(g.id);
      const visits = allVisits.filter(v => v.group_id === g.id).sort(
        (a, b) => new Date(b.visited_at).getTime() - new Date(a.visited_at).getTime()
      );
      return {
        group: g,
        memberCount: members.length,
        totalVisits: visits.length,
        lastVisit: visits[0]?.visited_at,
        status: g.status || (visits.length === 0 ? 'Not started' : 'In progress'),
      };
    });
    setRows(data);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setFollowUps(groups.flatMap(group => {
      const reasons: string[] = [];
      if ((group.status || 'Not started') === 'Needs attention') reasons.push('Marked as needing attention');
      if (group.due_date && group.status !== 'Completed' && new Date(`${group.due_date}T00:00:00`) < today) reasons.push(`Past due (${group.due_date})`);
      if (group.submissions_enabled && !group.submitted) reasons.push('Submission not recorded');
      return reasons.length ? [{ group, reasons }] : [];
    }));
    const marks = getImportedMarks();
    const attendance = getImportedAttendance();
    setImportedMarks(marks);
    setImportedAttendance(attendance);
    setImportCounts({ marks: marks.length, attendance: attendance.length });
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    window.addEventListener('tracker-data-ready', load);
    return () => window.removeEventListener('tracker-data-ready', load);
  }, []);

  const chartData = rows.map(r => ({
    name: r.group.group_name,
    visits: r.totalVisits,
    color: getBarColor(r.totalVisits),
  }));

  function handleExport() {
    const wb = XLSX.utils.book_new();
    const studentsById = new Map(students.map(student => [student.id, student]));
    const groups = getGroups();
    const groupsById = new Map(groups.map(group => [group.id, group]));
    const visits = getVisits();
    const addSheet = (name: string, data: Record<string, string | number | boolean | null>[]) => {
      const sheet = XLSX.utils.json_to_sheet(data.length ? data : [{ Note: 'No records' }]);
      XLSX.utils.book_append_sheet(wb, sheet, name);
    };
    addSheet('Students', students.map(student => ({ 'Roll No': student.roll_no, Name: student.name, Email: student.email, Phone: student.phone, Branch: student.branch, Semester: student.semester, Section: student.section, 'Added At': student.created_at })));
    addSheet('Sections', getSections().map(section => ({ Section: section, 'Student Count': students.filter(student => student.section.trim().toLowerCase() === section.toLowerCase()).length })));
    addSheet('Groups', groups.map(group => ({ 'Group Name': group.group_name, 'Project Title': group.project_title, Status: group.status || 'Not started', 'Due Date': group.due_date || '', 'Members': getGroupMembers(group.id).length, 'Marks Awarded': group.marks_awarded ?? '', 'Maximum Marks': group.max_marks ?? 100, Submitted: group.submitted ? 'Yes' : 'No', 'Submission Tracking': group.submissions_enabled ? 'Enabled' : 'Paused', 'Created At': group.created_at })));
    addSheet('Group Members', groups.flatMap(group => getGroupMembers(group.id).map(member => { const student = studentsById.get(member.student_id); return { 'Group Name': group.group_name, 'Project Title': group.project_title, 'Roll No': student?.roll_no || '', 'Student Name': student?.name || 'Deleted student', Section: student?.section || '' }; })));
    addSheet('Project Progress', rows.map(row => ({ 'Group Name': row.group.group_name, 'Project Title': row.group.project_title, Status: row.status, 'Total Visits': row.totalVisits, 'Last Visit': row.lastVisit || '', 'Marks Awarded': row.group.marks_awarded ?? '', 'Maximum Marks': row.group.max_marks ?? 100, Submitted: row.group.submitted ? 'Yes' : 'No' })));
    addSheet('Visits', visits.map(visit => ({ 'Group Name': groupsById.get(visit.group_id)?.group_name || '', 'Visit No': visit.visit_number, 'Visited At': visit.visited_at, Notes: visit.notes })));
    addSheet('Visit Participation', visits.flatMap(visit => (visit.participation || []).map(record => ({ 'Group Name': groupsById.get(visit.group_id)?.group_name || '', 'Visit No': visit.visit_number, 'Visited At': visit.visited_at, 'Roll No': studentsById.get(record.student_id)?.roll_no || '', 'Student Name': record.student_name, Attended: record.attended ? 'Yes' : 'No', 'Effort Rating': record.effort_rating, Feedback: record.feedback || '' }))));
    addSheet('Student Progress', getStudentProgress().map(record => ({ 'Group Name': groupsById.get(record.group_id)?.group_name || '', 'Roll No': studentsById.get(record.student_id)?.roll_no || '', 'Student Name': studentsById.get(record.student_id)?.name || '', Status: record.status, Marks: record.marks ?? '', Submitted: record.submitted ? 'Yes' : 'No', 'Updated At': record.updated_at })));
    addSheet('Moodle Marks', getImportedMarks().map(record => ({ 'Roll No': record.roll_no, 'Student Name': record.student_name, Course: record.course, Assessment: record.assessment, Mark: record.mark, 'Maximum Mark': record.max_mark ?? '', 'Imported At': record.imported_at })));
    addSheet('SAP Attendance', getImportedAttendance().map(record => ({ 'Roll No': record.roll_no, 'Student Name': record.student_name, Course: record.course, 'Classes Attended': record.attended ?? '', 'Total Classes': record.total_classes ?? '', 'Attendance %': record.percentage ?? '', 'Imported At': record.imported_at })));
    XLSX.writeFile(wb, 'student-project-tracker-export.xlsx');
  }

  function handleBackup() {
    const blob = new Blob([JSON.stringify(getSnapshot(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `student-project-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleRestore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object') throw new Error('The selected file is not a tracker backup.');
      const candidate = parsed as Partial<ReturnType<typeof getSnapshot>>;
      if (!Array.isArray(candidate.students) || !Array.isArray(candidate.groups) || !Array.isArray(candidate.members) || !Array.isArray(candidate.visits)) {
        throw new Error('This file is missing required tracker data and cannot be restored.');
      }
      if (!confirm(`Restore ${candidate.students.length} students, ${candidate.groups.length} groups and ${candidate.visits.length} visits from this backup? This replaces the current account data.`)) return;
      applySnapshot({
        students: candidate.students,
        groups: candidate.groups,
        members: candidate.members,
        visits: candidate.visits,
        studentProgress: Array.isArray(candidate.studentProgress) ? candidate.studentProgress : [],
        importedMarks: Array.isArray(candidate.importedMarks) ? candidate.importedMarks : [],
        importedAttendance: Array.isArray(candidate.importedAttendance) ? candidate.importedAttendance : [],
        sections: Array.isArray(candidate.sections) ? candidate.sections : [],
      }, true);
      load();
      alert('Backup restored. Cloud sync has been queued if cloud storage is enabled.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Could not restore this backup.');
    } finally {
      event.target.value = '';
    }
  }

  function handleImportMarks(records: Parameters<typeof importMoodleMarks>[0]) {
    if (isGuest) { requestSignIn(); return; }
    const count = importMoodleMarks(records);
    setImportedMarks(getImportedMarks());
    setImportCounts(current => ({ ...current, marks: getImportedMarks().length }));
    alert(`Imported ${count} Moodle mark records. Re-importing the same student, course and assessment replaces its previous value.`);
  }

  function handleImportAttendance(records: Parameters<typeof importSapAttendance>[0]) {
    if (isGuest) { requestSignIn(); return; }
    const count = importSapAttendance(records);
    setImportedAttendance(getImportedAttendance());
    setImportCounts(current => ({ ...current, attendance: getImportedAttendance().length }));
    alert(`Imported ${count} SAP attendance records. Re-importing the same student and course replaces its previous value.`);
  }

  const statusColors: Record<ProgressRow['status'], string> = {
    'Completed': 'bg-green-100 text-green-700',
    'In progress': 'bg-blue-100 text-blue-700',
    'Needs attention': 'bg-amber-100 text-amber-700',
    'Not started': 'bg-gray-100 text-gray-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Progress Overview</h1>
          <p className="text-gray-500 text-sm mt-1">Track visit progress across all groups</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2" onClick={handleBackup}><Download size={16} />Create backup</Button>
          {isGuest ? <Button variant="outline" className="gap-2" onClick={requestSignIn}><Upload size={16} />Restore backup</Button> : <Button variant="outline" className="gap-2" onClick={() => backupInputRef.current?.click()}><Upload size={16} />Restore backup</Button>}
          <input ref={backupInputRef} type="file" accept=".json,application/json" onChange={handleRestore} className="hidden" />
          <Button variant="outline" className="gap-2" onClick={handleExport}><Download size={16} />Export to Excel</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><ShieldAlert size={18} />Groups needing follow-up <span className="text-sm font-normal text-muted-foreground">({followUps.length})</span></CardTitle></CardHeader>
        <CardContent>
          {followUps.length === 0 ? <p className="text-sm text-muted-foreground">No overdue, flagged, or unsubmitted groups need attention.</p> : <div className="space-y-2">{followUps.map(({ group, reasons }) => <div key={group.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><p className="font-medium">{group.group_name} <span className="font-normal text-muted-foreground">· {group.project_title}</span></p><p className="mt-1 text-sm text-amber-700 dark:text-amber-300">{reasons.join(' · ')}</p></div><a href={`/groups/${group.id}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">Open group</a></div>)}</div>}
        </CardContent>
      </Card>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Import Moodle marks or SAP attendance</CardTitle>
          <p className="text-sm text-muted-foreground">Upload an official spreadsheet export. Rows are matched by roll number; unmatched rows are shown and skipped.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {isGuest ? <Button variant="outline" onClick={requestSignIn}>Sign in to import academic records</Button> : <AcademicImport students={students} onMarks={handleImportMarks} onAttendance={handleImportAttendance} />}
          <p className="text-xs text-muted-foreground">Currently stored: {importCounts.marks} Moodle mark rows and {importCounts.attendance} SAP attendance rows. Files are processed in your browser; portal passwords are never requested.</p>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Imported Moodle marks</CardTitle></CardHeader>
          <CardContent><div className="max-h-80 overflow-auto rounded-md border"><Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Course / assessment</TableHead><TableHead>Mark</TableHead></TableRow></TableHeader><TableBody>
            {importedMarks.length === 0 ? <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">No Moodle marks imported yet.</TableCell></TableRow> : importedMarks.map(mark => <TableRow key={mark.id}><TableCell>{mark.student_name}<span className="block text-xs text-muted-foreground">{mark.roll_no}</span></TableCell><TableCell>{mark.course}<span className="block text-xs text-muted-foreground">{mark.assessment}</span></TableCell><TableCell className="font-medium">{mark.mark}{mark.max_mark == null ? '' : ` / ${mark.max_mark}`}</TableCell></TableRow>)}
          </TableBody></Table></div></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Imported SAP attendance</CardTitle></CardHeader>
          <CardContent><div className="max-h-80 overflow-auto rounded-md border"><Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Course</TableHead><TableHead>Attendance</TableHead></TableRow></TableHeader><TableBody>
            {importedAttendance.length === 0 ? <TableRow><TableCell colSpan={3} className="py-8 text-center text-muted-foreground">No SAP attendance imported yet.</TableCell></TableRow> : importedAttendance.map(record => <TableRow key={record.id}><TableCell>{record.student_name}<span className="block text-xs text-muted-foreground">{record.roll_no}</span></TableCell><TableCell>{record.course}</TableCell><TableCell className="font-medium">{record.percentage == null ? '—' : `${record.percentage.toFixed(1)}%`}{record.attended != null && record.total_classes != null && <span className="block text-xs text-muted-foreground">{record.attended} / {record.total_classes} classes</span>}</TableCell></TableRow>)}
          </TableBody></Table></div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Visits per Group</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-center text-gray-400 py-10">No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 30, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  allowDecimals={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}
                  formatter={(value) => [`${value} visit${Number(value) !== 1 ? 's' : ''}`, 'Visits']}
                />
                <Bar dataKey="visits" radius={[4, 4, 0, 0]} maxBarSize={60}>
                  {chartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}

          {/* Legend */}
          <div className="flex gap-5 justify-center mt-2 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" /> 0 visits</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-amber-400 inline-block" /> 1–2 visits</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-500 inline-block" /> 3+ visits</span>
          </div>
        </CardContent>
      </Card>

      {/* Summary Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary Table</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Group</TableHead>
                  <TableHead>Project Title</TableHead>
                  <TableHead className="text-center">Members</TableHead>
                  <TableHead className="text-center">Total Visits</TableHead>
                  <TableHead>Last Visit</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-gray-400">
                      No groups yet.
                    </TableCell>
                  </TableRow>
                )}
                {rows.map(r => (
                  <TableRow key={r.group.id}>
                    <TableCell className="font-medium">{r.group.group_name}</TableCell>
                    <TableCell className="text-gray-500">{r.group.project_title}</TableCell>
                    <TableCell className="text-center">{r.memberCount}</TableCell>
                    <TableCell className="text-center font-semibold">{r.totalVisits}</TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {r.lastVisit ? formatDate(r.lastVisit) : 'Never'}
                    </TableCell>
                    <TableCell>
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusColors[r.status]}`}>
                        {r.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}





