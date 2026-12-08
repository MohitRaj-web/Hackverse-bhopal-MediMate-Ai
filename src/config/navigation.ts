import type React from 'react';
import {
  Activity,
  BookOpen,
  Bot,
  Building2,
  CalendarClock,
  FileText,
  LayoutDashboard,
  Pill,
  Video,
} from 'lucide-react';
import type { ActiveTab } from '../types';

export const DEMO_STORAGE_KEY = 'medimate_demo_dataset_v1';
export const LIVE_ROLE_STORAGE_KEY = 'medimate_live_role_v1';

export const PATIENT_NAV_ITEMS: {
  id: ActiveTab;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'symptom-checker', icon: Activity },
  { id: 'doctor-prep', icon: FileText },
  { id: 'hospitals-appointments', icon: Building2 },
  { id: 'video-doctor', icon: Video },
  { id: 'disease-awareness', icon: BookOpen },
  { id: 'ai-chat', icon: Bot },
  { id: 'medicine-tracker', icon: Pill },
  { id: 'health-history', icon: CalendarClock },
];
