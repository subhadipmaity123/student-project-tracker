// TypeScript interfaces for Student Project Tracker

export interface Student {
  id: string;
  roll_no: string;
  name: string;
  email: string;
  phone: string;
  branch: string;
  semester: string;
  section: string;
  created_at: string;
}

export interface Group {
  id: string;
  group_name: string;
  project_title: string;
  created_at: string;
  status?: ProjectStatus;
  due_date?: string;
  submissions_enabled?: boolean;
  max_marks?: number;
  marks_awarded?: number | null;
  submitted?: boolean;
}

export type ProjectStatus = 'Not started' | 'In progress' | 'Needs attention' | 'Completed';

export interface GroupMember {
  id: string;
  group_id: string;
  student_id: string;
}
export type StudentWorkStatus = 'Not started' | 'In progress' | 'Completed';

export interface StudentProgress {
  group_id: string;
  student_id: string;
  status: StudentWorkStatus;
  marks: number | null;
  submitted: boolean;
  updated_at: string;
}

export interface ImportedMark {
  id: string;
  roll_no: string;
  student_id: string | null;
  student_name: string;
  course: string;
  assessment: string;
  mark: number;
  max_mark: number | null;
  imported_at: string;
}

export interface ImportedAttendance {
  id: string;
  roll_no: string;
  student_id: string | null;
  student_name: string;
  course: string;
  attended: number | null;
  total_classes: number | null;
  percentage: number | null;
  imported_at: string;
}


export type EffortRating = 'not-rated' | 'needs-support' | 'developing' | 'consistent' | 'strong';

export interface StudentVisitParticipation {
  student_id: string;
  student_name: string;
  attended: boolean;
  effort_rating: EffortRating;
  feedback?: string;
}

export interface Visit {
  id: string;
  group_id: string;
  notes: string;
  visit_number: number;
  visited_at: string;
  participation?: StudentVisitParticipation[];
}

export interface GroupWithStats extends Group {
  member_count: number;
  visit_count: number;
  last_visit?: string;
  members?: Student[];
}

export interface StudentFormData {
  roll_no: string;
  name: string;
  email: string;
  phone: string;
  branch: string;
  semester: string;
  section: string;
}

export interface GroupFormData {
  group_name: string;
  project_title: string;
  member_ids: string[];
}
