import {
  Binary,
  BookOpen,
  Calculator,
  FlaskConical,
  Globe,
  HeartHandshake,
  Languages,
  Monitor,
  ShieldCheck,
  SpellCheck,
} from 'lucide-react';

const ICON_MAP = {
  Calculator,
  BookOpen,
  FlaskConical,
  Globe,
  ShieldCheck,
  Monitor,
  SpellCheck,
  Binary,
  HeartHandshake,
  Languages,
};

export default function SubjectIcon({ iconName, size = 22, color = 'currentColor' }) {
  const Icon = ICON_MAP[iconName] || BookOpen;
  return <Icon size={size} color={color} aria-hidden="true" />;
}
