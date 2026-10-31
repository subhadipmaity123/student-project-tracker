'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Student, GroupFormData } from '@/lib/types';
import { cn } from '@/lib/utils';

interface GroupFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: GroupFormData) => void;
  students: Student[];
  title?: string;
}

export function GroupForm({ open, onClose, onSave, students, title = 'Create New Group' }: GroupFormProps) {
  const [groupName, setGroupName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [errors, setErrors] = useState<{ groupName?: string; projectTitle?: string }>({});

  const filtered = students.filter(s =>
    `${s.name} ${s.roll_no}`.toLowerCase().includes(search.toLowerCase())
  );

  function toggle(id: string) {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }

  function validate(): boolean {
    const errs: { groupName?: string; projectTitle?: string } = {};
    if (!groupName.trim()) errs.groupName = 'Required';
    if (!projectTitle.trim()) errs.projectTitle = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    onSave({ group_name: groupName, project_title: projectTitle, member_ids: selectedIds });
    handleClose();
  }

  function handleClose() {
    setGroupName('');
    setProjectTitle('');
    setSelectedIds([]);
    setSearch('');
    setErrors({});
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && handleClose()}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1">
            <Label>Group Name *</Label>
            <Input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="e.g., CSE Project Group 01" />
            {errors.groupName && <p className="text-xs text-red-500">{errors.groupName}</p>}
          </div>
          <div className="space-y-1">
            <Label>Project Title *</Label>
            <Input value={projectTitle} onChange={e => setProjectTitle(e.target.value)} placeholder="e.g., Smart Attendance System" />
            {errors.projectTitle && <p className="text-xs text-red-500">{errors.projectTitle}</p>}
          </div>
          <div className="space-y-2">
            <Label>Select Members ({selectedIds.length} selected)</Label>
            <Input
              placeholder="Search students..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <div className="border rounded-md max-h-52 overflow-y-auto divide-y">
              {filtered.length === 0 && (
                <p className="text-sm text-gray-500 p-3 text-center">No students found</p>
              )}
              {filtered.map(s => (
                <label
                  key={s.id}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-gray-50',
                    selectedIds.includes(s.id) && 'bg-blue-50'
                  )}
                >
                  <Checkbox
                    checked={selectedIds.includes(s.id)}
                    onCheckedChange={() => toggle(s.id)}
                  />
                  <span className="text-sm">
                    <span className="font-medium">{s.name}</span>{' '}
                    <span className="text-gray-500">({s.roll_no})</span>{' '}
                    <span className="text-xs text-gray-400">{s.branch} S{s.semester}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Create Group</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
