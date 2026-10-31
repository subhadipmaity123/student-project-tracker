'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import type { Student, StudentVisitParticipation, EffortRating } from '@/lib/types';

interface VisitDialogProps {
  open: boolean;
  onClose: () => void;
  onLog: (notes: string, participation: StudentVisitParticipation[]) => void;
  groupName: string;
  students: Student[];
}

const effortOptions: { value: EffortRating; label: string }[] = [
  { value: 'not-rated', label: 'Not rated' },
  { value: 'needs-support', label: 'Needs support' },
  { value: 'developing', label: 'Developing' },
  { value: 'consistent', label: 'Consistent contribution' },
  { value: 'strong', label: 'Strong contribution' },
];

export function VisitDialog({ open, onClose, onLog, groupName, students = [] }: VisitDialogProps) {
  const [notes, setNotes] = useState('');
  const [participation, setParticipation] = useState<StudentVisitParticipation[]>(() => students.map(student => ({
    student_id: student.id,
    student_name: student.name,
    attended: true,
    effort_rating: 'not-rated',
    feedback: '',
  })));

  function updateParticipation(studentId: string, changes: Partial<StudentVisitParticipation>) {
    setParticipation(current => current.map(record => record.student_id === studentId ? { ...record, ...changes } : record));
  }

  function reset() {
    setNotes('');
    setParticipation(students.map(student => ({
      student_id: student.id,
      student_name: student.name,
      attended: true,
      effort_rating: 'not-rated',
      feedback: '',
    })));
  }

  function handleSubmit() {
    onLog(notes, participation);
    reset();
    onClose();
  }

  function handleClose() {
    reset();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={value => !value && handleClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Log Visit — {groupName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <section className="space-y-2" aria-labelledby="visit-participation-heading">
            <div>
              <h3 id="visit-participation-heading" className="text-sm font-semibold">Individual attendance & effort</h3>
              <p className="text-xs text-gray-500">Everyone starts as present. Mark absences and record each person’s contribution separately.</p>
            </div>
            {students.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-gray-500">Add students to this group to record individual attendance and effort.</p>
            ) : (
              <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-1">
                {students.map(student => {
                  const record = participation.find(item => item.student_id === student.id);
                  if (!record) return null;
                  const attendanceId = `visit-attendance-${student.id}`;
                  const effortId = `visit-effort-${student.id}`;
                  const feedbackId = `visit-feedback-${student.id}`;
                  return (
                    <div key={student.id} className="rounded-lg border border-border bg-card p-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium">{student.name}</p>
                          <p className="text-xs text-gray-500">Roll {student.roll_no}{student.section ? ` · Section ${student.section}` : ''}</p>
                        </div>
                        <label htmlFor={attendanceId} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm">
                          <input
                            id={attendanceId}
                            type="checkbox"
                            checked={record.attended}
                            onChange={event => updateParticipation(student.id, { attended: event.target.checked })}
                            className="size-4 accent-teal-500"
                          />
                          Present
                        </label>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor={effortId} className="text-xs">Effort / contribution</Label>
                          <select
                            id={effortId}
                            value={record.effort_rating}
                            onChange={event => updateParticipation(student.id, { effort_rating: event.target.value as EffortRating })}
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                          >
                            {effortOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor={feedbackId} className="text-xs">Individual feedback (optional)</Label>
                          <Input
                            id={feedbackId}
                            value={record.feedback || ''}
                            onChange={event => updateParticipation(student.id, { feedback: event.target.value })}
                            placeholder="Contribution or next step…"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="space-y-1">
            <Label htmlFor="group-visit-notes">Group visit notes (optional)</Label>
            <Textarea
              id="group-visit-notes"
              placeholder="Summarize what the group presented and agreed to do next…"
              value={notes}
              onChange={event => setNotes(event.target.value)}
              rows={3}
            />
          </div>
          <p className="text-xs text-gray-500">The visit date and time will be recorded automatically. Effort can be left as Not rated when there isn’t enough evidence yet.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Save visit record</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}