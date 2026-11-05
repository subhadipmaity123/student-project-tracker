'use client';

import { Student, Group, GroupMember, Visit, StudentVisitParticipation, StudentProgress, ImportedMark, ImportedAttendance, StudentFormData, GroupFormData } from './types';
import { generateId } from './utils';

// ─── Keys ────────────────────────────────────────────────────────────────────
const KEYS = {
  STUDENTS: 'tpt_students',
  GROUPS: 'tpt_groups',
  GROUP_MEMBERS: 'tpt_group_members',
  VISITS: 'tpt_visits',
  STUDENT_PROGRESS: 'tpt_student_progress',
  IMPORTED_MARKS: 'tpt_imported_marks',
  IMPORTED_ATTENDANCE: 'tpt_imported_attendance',
  SECTIONS: 'tpt_sections',
  SEEDED: 'tpt_seeded',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function storageKey(key: string): string {
  const userId = typeof window === 'undefined' ? 'anonymous' : localStorage.getItem('tpt_user_id') || 'anonymous';
  return 'tpt:' + userId + ':' + key;
}

function read<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey(key));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

let cloudSyncTimer: number | undefined;

function scheduleCloudSync(): void {
  if (typeof window === 'undefined' || localStorage.getItem('tpt_cloud_enabled') !== 'true') return;
  window.clearTimeout(cloudSyncTimer);
  cloudSyncTimer = window.setTimeout(() => {
    void fetch('/api/data', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(getSnapshot()) })
      .then(response => {
        if (!response.ok) throw new Error('Cloud sync failed.');
        window.dispatchEvent(new Event('tracker-cloud-sync'));
      })
      .catch(() => window.dispatchEvent(new Event('tracker-cloud-error')));
  }, 250);
}

function write<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(storageKey(key), JSON.stringify(data));
  scheduleCloudSync();
}

export interface TrackerSnapshot {
  students: Student[];
  groups: Group[];
  members: GroupMember[];
  visits: Visit[];
  studentProgress: StudentProgress[];
  importedMarks?: ImportedMark[];
  importedAttendance?: ImportedAttendance[];
  sections?: string[];
}

export function getSnapshot(): TrackerSnapshot {
  return {
    students: getStudents(),
    groups: getGroups(),
    members: read<GroupMember>(KEYS.GROUP_MEMBERS),
    visits: getVisits(),
    studentProgress: getStudentProgress(),
    importedMarks: getImportedMarks(),
    importedAttendance: getImportedAttendance(),
    sections: getSections(),
  };
}

export function applySnapshot(snapshot: TrackerSnapshot, syncToCloud = false): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(storageKey(KEYS.STUDENTS), JSON.stringify(snapshot.students || []));
  localStorage.setItem(storageKey(KEYS.GROUPS), JSON.stringify(snapshot.groups || []));
  localStorage.setItem(storageKey(KEYS.GROUP_MEMBERS), JSON.stringify(snapshot.members || []));
  localStorage.setItem(storageKey(KEYS.VISITS), JSON.stringify(snapshot.visits || []));
  localStorage.setItem(storageKey(KEYS.STUDENT_PROGRESS), JSON.stringify(snapshot.studentProgress || []));
  localStorage.setItem(storageKey(KEYS.IMPORTED_MARKS), JSON.stringify(snapshot.importedMarks || []));
  localStorage.setItem(storageKey(KEYS.IMPORTED_ATTENDANCE), JSON.stringify(snapshot.importedAttendance || []));
  const sectionValues = [...(snapshot.sections || []), ...(snapshot.students || []).map(student => student.section || '')];
  localStorage.setItem(storageKey(KEYS.SECTIONS), JSON.stringify(uniqueSections(sectionValues)));
  localStorage.setItem(storageKey(KEYS.SEEDED), 'true');
  if (syncToCloud) scheduleCloudSync();
}
// ─── Seed Data ────────────────────────────────────────────────────────────────
export function seedIfNeeded(): void {
  if (typeof window === 'undefined') return;
  if (localStorage.getItem(storageKey(KEYS.SEEDED))) return;

  const students: Student[] = [
    { id: 's1', roll_no: '2101001', name: 'Arjun Sharma', email: 'arjun@example.com', phone: '9876543210', branch: 'CSE', semester: '6', section: 'A', created_at: new Date().toISOString() },
    { id: 's2', roll_no: '2101002', name: 'Priya Patel', email: 'priya@example.com', phone: '9876543211', branch: 'CSE', semester: '6', section: 'A', created_at: new Date().toISOString() },
    { id: 's3', roll_no: '2101003', name: 'Rahul Gupta', email: 'rahul@example.com', phone: '9876543212', branch: 'ECE', semester: '6', section: 'B', created_at: new Date().toISOString() },
    { id: 's4', roll_no: '2101004', name: 'Sneha Singh', email: 'sneha@example.com', phone: '9876543213', branch: 'ECE', semester: '6', section: 'B', created_at: new Date().toISOString() },
    { id: 's5', roll_no: '2101005', name: 'Vikram Mehta', email: 'vikram@example.com', phone: '9876543214', branch: 'IT', semester: '6', section: 'A', created_at: new Date().toISOString() },
    { id: 's6', roll_no: '2101006', name: 'Anjali Rao', email: 'anjali@example.com', phone: '9876543215', branch: 'IT', semester: '6', section: 'B', created_at: new Date().toISOString() },
  ];

  const groups: Group[] = [
    { id: 'g1', group_name: 'CSE Project Group 01', project_title: 'Smart Attendance System', created_at: new Date().toISOString() },
    { id: 'g2', group_name: 'ECE Project Group 01', project_title: 'Campus Navigation App', created_at: new Date().toISOString() },
    { id: 'g3', group_name: 'IT Project Group 01', project_title: 'Online Exam Portal', created_at: new Date().toISOString() },
  ];

  const members: GroupMember[] = [
    { id: 'm1', group_id: 'g1', student_id: 's1' },
    { id: 'm2', group_id: 'g1', student_id: 's2' },
    { id: 'm3', group_id: 'g2', student_id: 's3' },
    { id: 'm4', group_id: 'g2', student_id: 's4' },
    { id: 'm5', group_id: 'g3', student_id: 's5' },
    { id: 'm6', group_id: 'g3', student_id: 's6' },
  ];

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(now);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  const visits: Visit[] = [
    { id: 'v1', group_id: 'g1', notes: 'Reviewed project structure and database design', visit_number: 1, visited_at: twoDaysAgo.toISOString() },
    { id: 'v2', group_id: 'g1', notes: 'Frontend integration discussed', visit_number: 2, visited_at: yesterday.toISOString() },
    { id: 'v3', group_id: 'g1', notes: 'Good progress on API layer', visit_number: 3, visited_at: now.toISOString() },
    { id: 'v4', group_id: 'g2', notes: 'Initial requirement gathering done', visit_number: 1, visited_at: yesterday.toISOString() },
    { id: 'v5', group_id: 'g2', notes: 'UI mockups approved', visit_number: 2, visited_at: now.toISOString() },
  ];

  write(KEYS.STUDENTS, students);
  write(KEYS.GROUPS, groups);
  write(KEYS.GROUP_MEMBERS, members);
  write(KEYS.VISITS, visits);
  localStorage.setItem(storageKey(KEYS.SEEDED), 'true');
}

// ─── Students ─────────────────────────────────────────────────────────────────
function uniqueSections(values: string[]): string[] {
  const labels = new Map<string, string>();
  values.forEach(value => {
    const section = String(value ?? '').trim();
    if (section && !labels.has(section.toLocaleLowerCase())) labels.set(section.toLocaleLowerCase(), section);
  });
  return [...labels.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}

export function getSections(): string[] {
  return uniqueSections([...read<string>(KEYS.SECTIONS), ...getStudents().map(student => student.section || '')]);
}

export function addSection(name: string): string {
  const section = name.trim();
  if (!section) throw new Error('Enter a section name.');
  if (getSections().some(existing => existing.toLocaleLowerCase() === section.toLocaleLowerCase())) {
    throw new Error('That section already exists.');
  }
  write(KEYS.SECTIONS, [...getSections(), section]);
  return section;
}

export function getStudents(): Student[] {
  return read<Student>(KEYS.STUDENTS);
}

export function addStudent(data: StudentFormData): Student {
  const students = getStudents();
  if (students.some(s => s.roll_no.trim().toLowerCase() === data.roll_no!.trim().toLowerCase())) {
    throw new Error('Roll number ' + data.roll_no + ' already exists.');
  }
  const student: Student = { id: generateId(), ...data, created_at: new Date().toISOString() };
  write(KEYS.STUDENTS, [...students, student]);
  return student;
}

export function updateStudent(id: string, data: Partial<StudentFormData>): void {
  const current = getStudents();
  if (data.roll_no && current.some(s => s.id !== id && s.roll_no.trim().toLowerCase() === data.roll_no!.trim().toLowerCase())) {
    throw new Error('Roll number ' + data.roll_no + ' already exists.');
  }
  const students = current.map(s => s.id === id ? { ...s, ...data } : s);
  write(KEYS.STUDENTS, students);
}

export function deleteStudent(id: string): void {
  write(KEYS.STUDENTS, getStudents().filter(s => s.id !== id));
  // Also remove from all groups
  const members = read<GroupMember>(KEYS.GROUP_MEMBERS).filter(m => m.student_id !== id);
  write(KEYS.GROUP_MEMBERS, members);
  write(KEYS.STUDENT_PROGRESS, getStudentProgress().filter(progress => progress.student_id !== id));
}

export function deleteAllStudents(): number {
  const students = getStudents();
  const count = students.length;
  const studentIds = new Set(students.map(student => student.id));
  write(KEYS.STUDENTS, []);
  // Keep groups and visit history while removing all student assignments.
  write(KEYS.GROUP_MEMBERS, read<GroupMember>(KEYS.GROUP_MEMBERS).filter(member => !studentIds.has(member.student_id)));
  write(KEYS.STUDENT_PROGRESS, getStudentProgress().filter(progress => !studentIds.has(progress.student_id)));
  return count;
}

export function importStudents(rows: Partial<StudentFormData>[]): number {
  const students = getStudents();
  const seenRolls = new Set(students.map(s => s.roll_no.trim().toLowerCase()));
  const newStudents: Student[] = rows
    .filter(r => {
      const roll = r.roll_no?.trim().toLowerCase();
      if (!r.name?.trim() || !roll || seenRolls.has(roll)) return false;
      seenRolls.add(roll);
      return true;
    })
    .map(r => ({
      id: generateId(),
      roll_no: r.roll_no || '',
      name: r.name || '',
      email: r.email || '',
      phone: r.phone || '',
      branch: r.branch || '',
      semester: r.semester || '',
      section: r.section || '',
      created_at: new Date().toISOString(),
    }));
  write(KEYS.STUDENTS, [...students, ...newStudents]);
  return newStudents.length;
}

// ─── Groups ───────────────────────────────────────────────────────────────────
export function getGroups(): Group[] {
  return read<Group>(KEYS.GROUPS);
}

export function createGroup(data: GroupFormData): Group {
  const groups = getGroups();
  const group: Group = {
    id: generateId(),
    group_name: data.group_name,
    project_title: data.project_title,
    created_at: new Date().toISOString(),
    status: 'Not started',
  };
  write(KEYS.GROUPS, [...groups, group]);

  // Add members
  const members = read<GroupMember>(KEYS.GROUP_MEMBERS);
  const assignedElsewhere = new Set(members.map(member => member.student_id));
  const newMembers: GroupMember[] = data.member_ids.filter(sid => !assignedElsewhere.has(sid)).map(sid => ({
    id: generateId(),
    group_id: group.id,
    student_id: sid,
  }));
  write(KEYS.GROUP_MEMBERS, [...members, ...newMembers]);

  return group;
}

export function updateGroup(id: string, data: Partial<Pick<Group, 'group_name' | 'project_title'>>): void {
  const groups = getGroups().map(g => g.id === id ? { ...g, ...data } : g);
  write(KEYS.GROUPS, groups);
}

export function updateGroupProgress(id: string, data: Partial<Pick<Group, 'status' | 'due_date' | 'submissions_enabled' | 'max_marks' | 'marks_awarded' | 'submitted'>>): void {
  const groups = getGroups().map(g => g.id === id ? { ...g, ...data } : g);
  write(KEYS.GROUPS, groups);
}

export function deleteGroup(id: string): void {
  write(KEYS.GROUPS, getGroups().filter(g => g.id !== id));
  write(KEYS.GROUP_MEMBERS, read<GroupMember>(KEYS.GROUP_MEMBERS).filter(m => m.group_id !== id));
  write(KEYS.VISITS, read<Visit>(KEYS.VISITS).filter(v => v.group_id !== id));
  write(KEYS.STUDENT_PROGRESS, getStudentProgress().filter(progress => progress.group_id !== id));
}

export function getGroupById(id: string): Group | undefined {
  return getGroups().find(g => g.id === id);
}

// ─── Group Members ────────────────────────────────────────────────────────────
export function getStudentProgress(groupId?: string): StudentProgress[] {
  const progress = read<StudentProgress>(KEYS.STUDENT_PROGRESS);
  return groupId ? progress.filter(record => record.group_id === groupId) : progress;
}

export function updateStudentProgress(groupId: string, studentId: string, changes: Partial<Pick<StudentProgress, 'status' | 'marks' | 'submitted'>>): void {
  const current = getStudentProgress();
  const existing = current.find(record => record.group_id === groupId && record.student_id === studentId);
  const next: StudentProgress = {
    group_id: groupId, student_id: studentId,
    status: existing?.status || 'Not started',
    marks: existing?.marks ?? null,
    submitted: existing?.submitted ?? false,
    updated_at: new Date().toISOString(),
    ...changes,
  };
  write(KEYS.STUDENT_PROGRESS, existing
    ? current.map(record => record.group_id === groupId && record.student_id === studentId ? next : record)
    : [...current, next]);
}

export function getImportedMarks(): ImportedMark[] {
  return read<ImportedMark>(KEYS.IMPORTED_MARKS);
}

export function getImportedAttendance(): ImportedAttendance[] {
  return read<ImportedAttendance>(KEYS.IMPORTED_ATTENDANCE);
}

export function importMoodleMarks(rows: Omit<ImportedMark, 'id' | 'imported_at'>[]): number {
  const current = getImportedMarks();
  const importedAt = new Date().toISOString();
  const incoming = rows.map(row => ({ ...row, id: generateId(), imported_at: importedAt }));
  const keys = new Set(incoming.map(row => `${row.roll_no.toLowerCase()}|${row.course.toLowerCase()}|${row.assessment.toLowerCase()}`));
  const retained = current.filter(row => !keys.has(`${row.roll_no.toLowerCase()}|${row.course.toLowerCase()}|${row.assessment.toLowerCase()}`));
  write(KEYS.IMPORTED_MARKS, [...retained, ...incoming]);
  return incoming.length;
}

export function importSapAttendance(rows: Omit<ImportedAttendance, 'id' | 'imported_at'>[]): number {
  const current = getImportedAttendance();
  const importedAt = new Date().toISOString();
  const incoming = rows.map(row => ({ ...row, id: generateId(), imported_at: importedAt }));
  const keys = new Set(incoming.map(row => `${row.roll_no.toLowerCase()}|${row.course.toLowerCase()}`));
  const retained = current.filter(row => !keys.has(`${row.roll_no.toLowerCase()}|${row.course.toLowerCase()}`));
  write(KEYS.IMPORTED_ATTENDANCE, [...retained, ...incoming]);
  return incoming.length;
}

export function getAssignedStudentIds(excludeGroupId?: string): string[] {
  const memberships = read<GroupMember>(KEYS.GROUP_MEMBERS).filter(m => m.group_id !== excludeGroupId);
  return [...new Set(memberships.map(m => m.student_id))];
}

export function getGroupMembers(groupId: string): GroupMember[] {
  return read<GroupMember>(KEYS.GROUP_MEMBERS).filter(m => m.group_id === groupId);
}

export function addGroupMembers(groupId: string, studentIds: string[]): void {
  const members = read<GroupMember>(KEYS.GROUP_MEMBERS);
  const existing = members.filter(m => m.group_id === groupId).map(m => m.student_id);
  const assignedElsewhere = new Set(members.filter(m => m.group_id !== groupId).map(m => m.student_id));
  const newMembers: GroupMember[] = studentIds
    .filter(id => !existing.includes(id) && !assignedElsewhere.has(id))
    .map(sid => ({ id: generateId(), group_id: groupId, student_id: sid }));
  write(KEYS.GROUP_MEMBERS, [...members, ...newMembers]);
}

export function removeGroupMember(groupId: string, studentId: string): void {
  const members = read<GroupMember>(KEYS.GROUP_MEMBERS).filter(
    m => !(m.group_id === groupId && m.student_id === studentId)
  );
  write(KEYS.GROUP_MEMBERS, members);
  write(KEYS.STUDENT_PROGRESS, getStudentProgress().filter(progress => !(progress.group_id === groupId && progress.student_id === studentId)));
}

// ─── Visits ───────────────────────────────────────────────────────────────────
export function getVisits(groupId?: string): Visit[] {
  const visits = read<Visit>(KEYS.VISITS);
  return groupId ? visits.filter(v => v.group_id === groupId) : visits;
}

export function logVisit(groupId: string, notes: string, participation: StudentVisitParticipation[] = []): Visit {
  const allVisits = read<Visit>(KEYS.VISITS);
  const visitNumber = allVisits.filter(v => v.group_id === groupId).length + 1;
  const visit: Visit = {
    id: generateId(),
    group_id: groupId,
    notes,
    visit_number: visitNumber,
    visited_at: new Date().toISOString(),
    participation,
  };

  write(KEYS.VISITS, [...allVisits, visit]);
  return visit;
}











