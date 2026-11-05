'use client';

import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Student, ImportedMark, ImportedAttendance } from '@/lib/types';

type MarkRow = Omit<ImportedMark, 'id' | 'imported_at'>;
type AttendanceRow = Omit<ImportedAttendance, 'id' | 'imported_at'>;
type PreviewRow = { roll: string; name: string; detail: string; matched: boolean };

const norm = (value: string) => value.toLowerCase().trim().replace(/[._-]+/g, ' ').replace(/\s+/g, ' ');
const asString = (value: unknown) => String(value ?? '').trim();
const findColumn = (headers: string[], names: string[]) => headers.find(header => names.includes(norm(header)));

export function AcademicImport({ students, onMarks, onAttendance }: {
  students: Student[];
  onMarks: (rows: MarkRow[]) => void;
  onAttendance: (rows: AttendanceRow[]) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<'moodle' | 'sap'>('moodle');
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [marks, setMarks] = useState<MarkRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [course, setCourse] = useState('');
  const [assessment, setAssessment] = useState('');

  function clear() {
    setPreview([]); setMarks([]); setAttendance([]); setFileName(''); setError('');
    if (fileRef.current) fileRef.current.value = '';
  }

  function parseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(''); setPreview([]); setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const workbook = XLSX.read(reader.result, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
        if (!raw.length) throw new Error('This spreadsheet has no data rows.');
        const headers = Object.keys(raw[0]);
        const rollCol = findColumn(headers, ['roll no', 'roll number', 'rollno', 'student id', 'registration no', 'registration number', 'student registration number', 'enrollment no', 'id number', 'username']);
        const nameCol = findColumn(headers, ['name', 'student name', 'full name']);
        const courseCol = findColumn(headers, ['course', 'course name', 'subject', 'subject name']);
        const studentsByRoll = new Map(students.map(student => [student.roll_no.trim().toLowerCase(), student]));
        if (!rollCol) throw new Error('Add a roll number column (for example “Roll No” or “Registration Number”) to the sheet.');
        const mappedPreview: PreviewRow[] = [];
        if (source === 'moodle') {
          const markCol = findColumn(headers, ['grade', 'mark', 'marks', 'final grade', 'score', 'grade awarded', 'course total']);
          const maxCol = findColumn(headers, ['maximum grade', 'max grade', 'max marks', 'maximum mark', 'out of']);
          const assessmentCol = findColumn(headers, ['assessment', 'assignment', 'activity', 'item name', 'grade item']);
          if (!markCol) throw new Error('Moodle marks need a grade/mark column. Expected columns include Roll No, Grade, and optionally Maximum Grade, Course, and Assessment.');
          const next = raw.flatMap(row => {
            const roll = asString(row[rollCol]);
            const markRaw = asString(row[markCol]);
            const mark = Number(markRaw);
            if (!roll || !markRaw || !Number.isFinite(mark)) return [];
            const student = studentsByRoll.get(roll.toLowerCase());
            const maxValue = maxCol ? asString(row[maxCol]) : '';
            const maxRaw = maxValue ? Number(maxValue) : NaN;
            const rowCourse = courseCol ? asString(row[courseCol]) : '';
            const rowAssessment = assessmentCol ? asString(row[assessmentCol]) : '';
            const item: MarkRow = { roll_no: roll, student_id: student?.id ?? null, student_name: student?.name || (nameCol ? asString(row[nameCol]) : ''), course: rowCourse || course || 'Imported course', assessment: rowAssessment || assessment || 'Imported assessment', mark, max_mark: Number.isFinite(maxRaw) ? maxRaw : null };
            mappedPreview.push({ roll, name: item.student_name, detail: `${item.assessment}: ${mark}${item.max_mark == null ? '' : ` / ${item.max_mark}`}`, matched: Boolean(student) });
            return [item];
          });
          setMarks(next);
        } else {
          const attendedCol = findColumn(headers, ['classes attended', 'classes present', 'present', 'attended', 'attended classes']);
          const totalCol = findColumn(headers, ['total classes', 'classes held', 'total', 'working days', 'classes conducted']);
          const percentCol = findColumn(headers, ['attendance percentage', 'attendance percent', 'percentage', 'attendance %', 'attendance']);
          if (!attendedCol && !percentCol) throw new Error('SAP attendance needs “Classes Attended” and “Total Classes” or an “Attendance %” column.');
          const next = raw.flatMap(row => {
            const roll = asString(row[rollCol]); if (!roll) return [];
            const student = studentsByRoll.get(roll.toLowerCase());
            const attended = attendedCol && asString(row[attendedCol]) !== '' ? Number(row[attendedCol]) : null;
            const total = totalCol && asString(row[totalCol]) !== '' ? Number(row[totalCol]) : null;
            let percentage = percentCol && asString(row[percentCol]) !== '' ? Number(asString(row[percentCol]).replace('%', '')) : null;
            if (percentage == null && attended != null && total != null && total > 0) percentage = attended / total * 100;
            if (percentage != null && (!Number.isFinite(percentage) || percentage < 0 || percentage > 100)) return [];
            if (attended != null && (!Number.isFinite(attended) || attended < 0)) return [];
            if (total != null && (!Number.isFinite(total) || total < 0)) return [];
            const item: AttendanceRow = { roll_no: roll, student_id: student?.id ?? null, student_name: student?.name || (nameCol ? asString(row[nameCol]) : ''), course: (courseCol ? asString(row[courseCol]) : '') || course || 'Imported course', attended, total_classes: total, percentage };
            mappedPreview.push({ roll, name: item.student_name, detail: percentage == null ? `${attended ?? '—'} / ${total ?? '—'} classes` : `${percentage.toFixed(1)}%${attended != null && total != null ? ` (${attended}/${total})` : ''}`, matched: Boolean(student) });
            return [item];
          });
          setAttendance(next);
        }
        setPreview(mappedPreview);
        if (!mappedPreview.length) throw new Error('No valid rows were found. Check the roll number and academic data columns.');
      } catch (cause) {
        setMarks([]); setAttendance([]); setPreview([]);
        setError(cause instanceof Error ? cause.message : 'Could not read this file. Use a valid .xlsx, .xls, or .csv sheet.');
      }
    };
    reader.onerror = () => setError('Could not read the selected file.');
    reader.readAsArrayBuffer(file);
  }

  function confirmImport() {
    const matched = preview.filter(row => row.matched).length;
    if (!matched) { setError('None of these roll numbers match the current student roster. Import students first, then try again.'); return; }
    if (source === 'moodle') onMarks(marks.filter(row => row.student_id));
    else onAttendance(attendance.filter(row => row.student_id));
    clear();
  }

  function downloadTemplate() {
    const rows = source === 'moodle'
      ? [{ 'Roll No': '', Name: '', Course: '', Assessment: '', Grade: '', 'Maximum Grade': '' }]
      : [{ 'Roll No': '', Name: '', Course: '', 'Classes Attended': '', 'Total Classes': '', 'Attendance %': '' }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), source === 'moodle' ? 'Moodle marks' : 'SAP attendance');
    XLSX.writeFile(workbook, source === 'moodle' ? 'moodle-marks-template.xlsx' : 'sap-attendance-template.xlsx');
  }

  const linkedCount = preview.filter(row => row.matched).length;
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-[180px_1fr_1fr_auto] sm:items-end">
      <label className="space-y-1.5 text-sm font-medium">Import source
        <select value={source} onChange={event => { setSource(event.target.value as 'moodle' | 'sap'); clear(); }} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="moodle">Moodle marks</option><option value="sap">SAP attendance</option></select>
      </label>
      <label className="space-y-1.5 text-sm font-medium">Course / subject (optional)
        <Input value={course} onChange={event => setCourse(event.target.value)} placeholder="Used if sheet has no course column" />
      </label>
      {source === 'moodle' ? <label className="space-y-1.5 text-sm font-medium">Assessment (optional)<Input value={assessment} onChange={event => setAssessment(event.target.value)} placeholder="Used if sheet has no assessment column" /></label> : <div className="hidden sm:block" />}
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="gap-2" onClick={() => fileRef.current?.click()}><Upload size={16} /> Choose file</Button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={parseFile} className="hidden" />
      </div>
    </div>
    <Button type="button" variant="ghost" size="sm" className="h-auto gap-1 px-0 text-xs" onClick={downloadTemplate}><Download size={13} /> Download {source === 'moodle' ? 'Moodle marks' : 'SAP attendance'} sample template</Button>
    <p className="text-xs text-muted-foreground">Moodle: roll number, grade/mark; maximum grade, course and assessment are optional. SAP: roll number plus classes attended and total classes, or attendance percentage. Header names may use common variants; unmatched roster IDs are skipped.</p>
    {fileName && <p className="text-xs text-muted-foreground">Selected: {fileName}</p>}
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {preview.length > 0 && <div className="space-y-3 rounded-lg border p-3">
      <p className="text-sm">Preview: <strong>{linkedCount} matched</strong> · {preview.length - linkedCount} unmatched roll numbers (will be skipped). Only matching records will be saved.</p>
      <div className="max-h-64 overflow-auto rounded-md border"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Roll No</th><th className="p-2">Student</th><th className="p-2">Imported value</th><th className="p-2">Roster match</th></tr></thead><tbody>{preview.slice(0, 30).map((row, index) => <tr key={`${row.roll}-${index}`} className="border-b last:border-0"><td className="p-2">{row.roll}</td><td className="p-2">{row.name || '—'}</td><td className="p-2">{row.detail}</td><td className="p-2">{row.matched ? 'Matched' : 'No match'}</td></tr>)}</tbody></table></div>
      {preview.length > 30 && <p className="text-xs text-muted-foreground">Showing first 30 of {preview.length} rows.</p>}
      <div className="flex gap-2"><Button type="button" onClick={confirmImport} disabled={!linkedCount}>Import {linkedCount} matched rows</Button><Button type="button" variant="outline" onClick={clear}>Cancel</Button></div>
    </div>}
  </div>;
}
