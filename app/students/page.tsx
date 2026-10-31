'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, ListFilter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { StudentForm } from '@/components/student-form';
import { ExcelImport } from '@/components/excel-import';
import { getStudents, getSections, addSection, addStudent, updateStudent, deleteStudent, deleteAllStudents, importStudents } from '@/lib/db';
import { Student, StudentFormData } from '@/lib/types';
import { useAuthMode } from '@/components/auth-mode';

const ALL_SECTIONS = '';
const UNASSIGNED_SECTION = '__unassigned__';

export default function StudentsPage() {
  const { isGuest, requestSignIn } = useAuthMode();
  const [students, setStudents] = useState<Student[]>([]);
  const [sections, setSections] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState(ALL_SECTIONS);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Student | null>(null);
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [sectionName, setSectionName] = useState('');
  const [sectionError, setSectionError] = useState('');

  function load() {
    setStudents(getStudents());
    setSections(getSections());
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, []);

  const filtered = students.filter(student => {
    const matchesSearch = `${student.name} ${student.roll_no} ${student.branch} ${student.section} ${student.email}`
      .toLowerCase().includes(search.toLowerCase());
    const matchesSection = sectionFilter === ALL_SECTIONS
      || (sectionFilter === UNASSIGNED_SECTION
        ? !student.section.trim()
        : student.section.trim().toLocaleLowerCase() === sectionFilter.toLocaleLowerCase());
    return matchesSearch && matchesSection;
  });

  function handleAdd(data: StudentFormData) {
    if (isGuest) { requestSignIn(); return; }
    try { addStudent(data); load(); setAddOpen(false); }
    catch (error) { alert(error instanceof Error ? error.message : 'Could not add student.'); }
  }

  function handleEdit(data: StudentFormData) {
    if (isGuest) { requestSignIn(); return; }
    if (!editTarget) return;
    try { updateStudent(editTarget.id, data); setEditTarget(null); load(); }
    catch (error) { alert(error instanceof Error ? error.message : 'Could not update student.'); }
  }

  function handleDelete(id: string) {
    if (isGuest) { requestSignIn(); return; }
    if (confirm('Delete this student? They will also be removed from all groups.')) {
      deleteStudent(id);
      load();
    }
  }

  function handleDeleteAll() {
    if (isGuest) { requestSignIn(); return; }
    if (!students.length) return;
    const confirmed = confirm(`Delete all ${students.length} students? This also removes them from groups. Group records and visit history will remain. This cannot be undone.`);
    if (!confirmed) return;
    const count = deleteAllStudents();
    load();
    alert(`Deleted ${count} students.`);
  }

  function handleCreateSection() {
    try {
      const section = addSection(sectionName);
      load();
      setSectionFilter(section);
      setSectionName('');
      setSectionError('');
      setSectionDialogOpen(false);
    } catch (error) {
      setSectionError(error instanceof Error ? error.message : 'Could not create section.');
    }
  }

  function handleImport(rows: Partial<StudentFormData>[]) {
    if (isGuest) { requestSignIn(); return; }
    const count = importStudents(rows);
    load();
    alert('Imported ' + count + ' students. Rows with missing details or duplicate roll numbers were skipped.');
  }

  const hasActiveFilter = Boolean(search || sectionFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="mt-1 text-sm text-gray-500">{students.length} students in the full roster</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {students.length > 0 && !isGuest && (
            <Button variant="destructive" onClick={handleDeleteAll} className="gap-2">
              <Trash2 size={16} /> Delete all students
            </Button>
          )}
          <Button onClick={() => isGuest ? requestSignIn() : setAddOpen(true)} className="gap-2">
            <Plus size={16} /> Add Student
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div className="relative w-full xl:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
              <Input
                className="pl-9"
                placeholder="Search students…"
                value={search}
                onChange={event => setSearch(event.target.value)}
                aria-label="Search all students"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label htmlFor="section-filter" className="flex items-center gap-1 text-xs text-gray-500"><ListFilter size={13} /> Filter by section</Label>
                <select
                  id="section-filter"
                  value={sectionFilter}
                  onChange={event => setSectionFilter(event.target.value)}
                  className="h-9 min-w-40 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value={ALL_SECTIONS}>All sections</option>
                  {sections.map(section => {
                    const count = students.filter(student => student.section.trim().toLocaleLowerCase() === section.toLocaleLowerCase()).length;
                    return <option key={section} value={section}>{section} ({count})</option>;
                  })}
                  <option value={UNASSIGNED_SECTION}>No section assigned</option>
                </select>
              </div>
              {!isGuest && (
                <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5" onClick={() => { setSectionError(''); setSectionDialogOpen(true); }}>
                  <Plus size={15} /> Create section
                </Button>
              )}
              {isGuest
                ? <Button variant="outline" size="sm" onClick={requestSignIn}>Sign in to import roster</Button>
                : <ExcelImport sections={sections} onImport={handleImport} />}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <span>{hasActiveFilter ? `Showing ${filtered.length} of ${students.length} students` : `Showing all ${students.length} students`}</span>
            {sectionFilter && sectionFilter !== UNASSIGNED_SECTION && <Badge variant="secondary">Section: {sectionFilter}</Badge>}
            {sectionFilter === UNASSIGNED_SECTION && <Badge variant="secondary">No section assigned</Badge>}
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Roll No</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Sem</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-gray-400">
                      {students.length === 0
                        ? 'No students yet. Add students or import a roster.'
                        : 'No students match these search and section filters.'}
                    </TableCell>
                  </TableRow>
                )}
                {filtered.map(student => (
                  <TableRow key={student.id} className="hover:bg-gray-50">
                    <TableCell className="font-mono text-sm">{student.roll_no}</TableCell>
                    <TableCell className="font-medium">{student.name}</TableCell>
                    <TableCell><Badge variant="secondary">{student.branch || '—'}</Badge></TableCell>
                    <TableCell>{student.semester || '—'}</TableCell>
                    <TableCell>{student.section || '—'}</TableCell>
                    <TableCell className="text-sm text-gray-500">{student.email || '—'}</TableCell>
                    <TableCell className="text-sm text-gray-500">{student.phone || '—'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-blue-600" aria-label={`Edit ${student.name}`} onClick={() => isGuest ? requestSignIn() : setEditTarget(student)}>
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-red-600" aria-label={`Delete ${student.name}`} onClick={() => handleDelete(student.id)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <StudentForm open={addOpen} onClose={() => setAddOpen(false)} onSave={handleAdd} title="Add Student" />
      {editTarget && (
        <StudentForm
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSave={handleEdit}
          initial={{
            roll_no: editTarget.roll_no,
            name: editTarget.name,
            email: editTarget.email,
            phone: editTarget.phone,
            branch: editTarget.branch,
            semester: editTarget.semester,
            section: editTarget.section,
          }}
          title="Edit Student"
        />
      )}

      <Dialog open={sectionDialogOpen} onOpenChange={open => { setSectionDialogOpen(open); if (!open) setSectionError(''); }}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Create a section</DialogTitle>
          </DialogHeader>
          <form onSubmit={event => { event.preventDefault(); handleCreateSection(); }} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="new-section">Section name</Label>
              <Input id="new-section" value={sectionName} onChange={event => setSectionName(event.target.value)} placeholder="e.g., Section 1" />
            </div>
            {sectionError && <p role="alert" className="text-sm text-red-600">{sectionError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSectionDialogOpen(false)}>Cancel</Button>
              <Button type="submit">Create section</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}