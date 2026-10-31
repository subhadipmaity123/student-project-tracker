'use client';

import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { StudentFormData } from '@/lib/types';

interface ExcelImportProps {
  sections: string[];
  onImport: (rows: Partial<StudentFormData>[]) => void;
}

const COLUMN_MAP: Record<string, keyof StudentFormData> = {
  'roll no': 'roll_no',
  'roll number': 'roll_no',
  'rollno': 'roll_no',
  'roll_no': 'roll_no',
  'enrollment': 'roll_no',
  'enrollment no': 'roll_no',
  'name': 'name',
  'student name': 'name',
  'full name': 'name',
  'email': 'email',
  'email id': 'email',
  'e-mail': 'email',
  'phone': 'phone',
  'mobile': 'phone',
  'phone number': 'phone',
  'mobile number': 'phone',
  'branch': 'branch',
  'department': 'branch',
  'dept': 'branch',
  'semester': 'semester',
  'sem': 'semester',
  'section': 'section',
  'section name': 'section',
  'class section': 'section',
  'sec': 'section',
  'sec.': 'section',
};

function mapColumns(headers: string[]): Record<string, keyof StudentFormData> {
  const mapping: Record<string, keyof StudentFormData> = {};
  headers.forEach(header => {
    const normalized = header.toLowerCase().trim();
    if (COLUMN_MAP[normalized]) mapping[header] = COLUMN_MAP[normalized];
  });
  return mapping;
}

export function ExcelImport({ sections, onImport }: ExcelImportProps) {
  const [preview, setPreview] = useState<Partial<StudentFormData>[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [skipped, setSkipped] = useState(0);
  const [defaultSection, setDefaultSection] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setPreview([]);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = loadEvent => {
      try {
        const workbook = XLSX.read(loadEvent.target?.result, { type: 'binary' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, string>>(worksheet, { defval: '' });
        if (rows.length === 0) {
          setError('No data found in file.');
          return;
        }

        const columnMap = mapColumns(Object.keys(rows[0]));
        const mappedFields = Object.values(columnMap);
        if (!mappedFields.includes('roll_no') || !mappedFields.includes('name')) {
          setError('This sheet needs columns for both student name and roll number.');
          return;
        }

        const mapped = rows.map(row => {
          const student: Partial<StudentFormData> = {};
          Object.entries(columnMap).forEach(([column, field]) => {
            student[field] = String(row[column] ?? '').trim();
          });
          return student;
        });
        const validRows = mapped.filter(row => row.name?.trim() && row.roll_no?.trim());
        setSkipped(mapped.length - validRows.length);
        setPreview(validRows);
      } catch {
        setError('Could not read this file. Choose a valid Excel or CSV file.');
      }
    };
    reader.readAsBinaryString(file);
  }

  function handleConfirm() {
    onImport(preview.map(row => ({ ...row, section: row.section?.trim() || defaultSection })));
    clearImport();
  }

  function clearImport() {
    setPreview([]);
    setSkipped(0);
    setFileName('');
    setError('');
    setDefaultSection('');
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} className="gap-2">
          <Upload size={16} /> Import from Excel
        </Button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} className="hidden" />
        {fileName && (
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <span>{fileName}</span>
            <button type="button" aria-label="Clear selected file" onClick={clearImport} className="text-gray-400 hover:text-gray-700">
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

      {preview.length > 0 && (
        <div className="space-y-3 rounded-lg border border-border p-3">
          <div className="space-y-1">
            <label htmlFor="import-default-section" className="text-sm font-medium">Fill blank section values with</label>
            <select
              id="import-default-section"
              value={defaultSection}
              onChange={event => setDefaultSection(event.target.value)}
              className="h-9 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Leave blank</option>
              {sections.map(section => <option key={section} value={section}>{section}</option>)}
            </select>
            <p className="text-xs text-gray-500">Section values already in the spreadsheet are kept. This selection only fills empty cells.</p>
          </div>

          <p className="text-sm text-gray-600">
            Preview: <strong>{preview.length} valid students</strong> detected
            {skipped > 0 && <span className="text-amber-700"> · {skipped} incomplete rows skipped</span>}
          </p>
          <div className="max-h-64 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {preview.slice(0, 20).map((row, index) => (
                  <TableRow key={`${row.roll_no}-${index}`}>
                    <TableCell>{row.roll_no}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.branch || '—'}</TableCell>
                    <TableCell>{row.semester || '—'}</TableCell>
                    <TableCell>{row.section?.trim() || defaultSection || '—'}</TableCell>
                    <TableCell>{row.email || '—'}</TableCell>
                    <TableCell>{row.phone || '—'}</TableCell>
                  </TableRow>
                ))}
                {preview.length > 20 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-gray-500">
                      … and {preview.length - 20} more rows
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <Button type="button" size="sm" onClick={handleConfirm} className="gap-2">
            Import {preview.length} students
          </Button>
        </div>
      )}
    </div>
  );
}