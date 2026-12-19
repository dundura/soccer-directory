// Lucide icons by the design package's names (the package itself ships Lucide, ISC licence).
import {
  Shield, Shirt, CalendarCheck, UserRoundPlus, Target, Flag, TentTree, Trophy, Calendar, Plane, Users,
  ChartColumnBig, GraduationCap, Camera, BriefcaseBusiness, Newspaper, BookOpen, Mic, SquarePlay, UsersRound,
  Music2, Smartphone, Library, Gift, ShoppingBag, Store, ChartNoAxesColumn, Star, MessageCircle, Heart, Bookmark,
  Search, Menu, X, ChevronDown, ArrowRight, MapPin, LayoutGrid, ArrowUpRight, SlidersHorizontal, List, Grid2x2,
  Share2, Mail, Globe, Phone, Brain, Award, Play, Clock, Compass, Tags, UserRound, CalendarDays, Pencil, Plus, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  shield: Shield, shirt: Shirt, "calendar-check": CalendarCheck, "user-round-plus": UserRoundPlus, target: Target,
  flag: Flag, "tent-tree": TentTree, trophy: Trophy, calendar: Calendar, plane: Plane, users: Users,
  "chart-column-big": ChartColumnBig, "graduation-cap": GraduationCap, camera: Camera,
  "briefcase-business": BriefcaseBusiness, newspaper: Newspaper, "book-open": BookOpen, mic: Mic,
  "square-play": SquarePlay, "users-round": UsersRound, "music-2": Music2, smartphone: Smartphone, library: Library,
  gift: Gift, "shopping-bag": ShoppingBag, store: Store, "chart-no-axes-column": ChartNoAxesColumn, star: Star,
  "message-circle": MessageCircle, heart: Heart, bookmark: Bookmark, search: Search, menu: Menu, x: X,
  "chevron-down": ChevronDown, "arrow-right": ArrowRight, "map-pin": MapPin, "layout-grid": LayoutGrid,
  "arrow-up-right": ArrowUpRight, sliders: SlidersHorizontal, list: List, grid: Grid2x2, share: Share2, mail: Mail,
  globe: Globe, phone: Phone, brain: Brain, award: Award, play: Play, clock: Clock, compass: Compass,
  tags: Tags, "user-round": UserRound, "calendar-days": CalendarDays, pencil: Pencil, plus: Plus,
};

export function Icon({ name, size = 20, className, strokeWidth = 1.85 }: { name: string; size?: number; className?: string; strokeWidth?: number }) {
  const C = ICONS[name] || Compass;
  return <C width={size} height={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
