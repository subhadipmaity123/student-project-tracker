'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StudentFormData } from '@/lib/types';

interface StudentFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: StudentFormData) => void;
  initial?: StudentFormData;
  title?: string;
}

const empty: StudentFormData = {
  roll_no: '',
  name: '',
  email: '',
  phone: '',
  branch: '',
  semester: '',
  section: '',
};

export function StudentForm({ open, onClose, onSave, initial, title = 'Add Student' }: StudentFormProps) {
  const [form, setForm] = useState<StudentFormData>(initial || empty);
  const [errors, setErrors] = useState<Partial<StudentFormData>>({});

  function handleChange(field: keyof StudentFormData, value: string) {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(e => ({ ...e, [field]: undefined }));
  }

  function validate(): boolean {
    const newErrors: Partial<StudentFormData> = {};
    if (!form.roll_no.trim()) newErrors.roll_no = 'Required';
    if (!form.name.trim()) newErrors.name = 'Required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    onSave(form);
    setForm(initial || empty);
    setErrors({});
    onClose();
  }

  function handleClose() {
    setForm(initial || empty);
    setErrors({});
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && handleClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="space-y-1">
            <Label>Roll No *</Label>
            <Input value={form.roll_no} onChange={e => handleChange('roll_no', e.target.value)} placeholder="2101001" />
            {errors.roll_no && <p className="text-xs text-red-500">{errors.roll_no}</p>}
          </div>
          <div className="space-y-1">
            <Label>Name *</Label>
            <Input value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder="Full Name" />
            {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
          </div>
          <div className="space-y-1">
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={e => handleChange('email', e.target.value)} placeholder="student@example.com" />
          </div>
          <div className="space-y-1">
            <Label>Phone</Label>
            <Input value={form.phone} onChange={e => handleChange('phone', e.target.value)} placeholder="9876543210" />
          </div>
          <div className="space-y-1">
            <Label>Branch</Label>
            <Input value={form.branch} onChange={e => handleChange('branch', e.target.value)} placeholder="CSE / ECE / IT" />
          </div>
          <div className="space-y-1">
            <Label>Semester</Label>
            <Input value={form.semester} onChange={e => handleChange('semester', e.target.value)} placeholder="6" />
          </div>
          <div className="space-y-1 col-span-2">
            <Label>Section</Label>
            <Input value={form.section} onChange={e => handleChange('section', e.target.value)} placeholder="A / B / C" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
