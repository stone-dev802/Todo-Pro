export interface ColorScheme {
  primary: string;
  primaryLight: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderLight: string;
  priorityHigh: string;
  priorityMedium: string;
  priorityLow: string;
  catPersonal: string;
  catWork: string;
  catShopping: string;
  catHealth: string;
  catOther: string;
  success: string;
  danger: string;
  warning: string;
  inputBg: string;
}

export const lightTheme: ColorScheme = {
  primary: '#5B4CF6',
  primaryLight: '#EEF2FF',
  background: '#F0F4FF',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#111827',
  textSecondary: '#374151',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  priorityHigh: '#EF4444',
  priorityMedium: '#F59E0B',
  priorityLow: '#10B981',
  catPersonal: '#8B5CF6',
  catWork: '#3B82F6',
  catShopping: '#EC4899',
  catHealth: '#10B981',
  catOther: '#6B7280',
  success: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
  inputBg: '#F9FAFB',
};

export const darkTheme: ColorScheme = {
  primary: '#7C6BFF',
  primaryLight: '#1E1B4B',
  background: '#0D1117',
  surface: '#161B22',
  card: '#21262D',
  text: '#F0F6FC',
  textSecondary: '#C9D1D9',
  textMuted: '#6E7681',
  border: '#30363D',
  borderLight: '#21262D',
  priorityHigh: '#FF6B6B',
  priorityMedium: '#FFB347',
  priorityLow: '#51CF66',
  catPersonal: '#9D8BFF',
  catWork: '#5B9BFF',
  catShopping: '#FF8FD2',
  catHealth: '#51CF66',
  catOther: '#9CA3AF',
  success: '#51CF66',
  danger: '#FF6B6B',
  warning: '#FFB347',
  inputBg: '#0D1117',
};

export const CATEGORIES = [
  { id: 'personal', label: 'Perso', icon: 'person-outline' },
  { id: 'work', label: 'Travail', icon: 'briefcase-outline' },
  { id: 'shopping', label: 'Courses', icon: 'cart-outline' },
  { id: 'health', label: 'Santé', icon: 'fitness-outline' },
  { id: 'other', label: 'Autre', icon: 'folder-open-outline' },
] as const;

export const PRIORITIES = [
  { id: 'high', label: 'Haute', icon: 'flag' },
  { id: 'medium', label: 'Moyenne', icon: 'remove-circle-outline' },
  { id: 'low', label: 'Basse', icon: 'arrow-down-circle-outline' },
] as const;
