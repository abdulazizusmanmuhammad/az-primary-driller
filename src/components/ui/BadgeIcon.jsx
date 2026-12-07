import {
  Award,
  BookOpen,
  Calculator,
  Compass,
  Flame,
  FlaskConical,
  Star,
  Target,
} from 'lucide-react';

const BADGE_ICON_MAP = {
  Award,
  BookOpen,
  Calculator,
  Compass,
  Flame,
  FlaskConical,
  Star,
  Target,
};

export default function BadgeIcon({ name, size = 22, color = 'currentColor' }) {
  const Icon = BADGE_ICON_MAP[name] || Award;
  return <Icon size={size} color={color} aria-hidden="true" />;
}
