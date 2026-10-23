import {
  Bell,
  Bookmark,
  BookOpen,
  Compass,
  FileText,
  HandHeart,
  Home,
  MessageCircle,
  Radio,
  Settings,
  User,
  Video,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  labelKey: keyof typeof import("@/lib/i18n/dictionaries").dictionaries.en.nav;
  icon: LucideIcon;
  primary?: boolean;
};

export const primaryNav: NavItem[] = [
  { href: "/home", labelKey: "home", icon: Home, primary: true },
  { href: "/explore", labelKey: "explore", icon: Compass, primary: true },
  { href: "/notifications", labelKey: "notifications", icon: Bell, primary: true },
  { href: "/messages", labelKey: "messages", icon: MessageCircle, primary: true },
];

export const drawerNav: NavItem[] = [
  { href: "/articles", labelKey: "articles", icon: BookOpen },
  { href: "/videos", labelKey: "videos", icon: Video },
  { href: "/mutual-aid", labelKey: "mutualAid", icon: HandHeart },
  { href: "/training", labelKey: "training", icon: Radio },
  { href: "/library", labelKey: "library", icon: FileText },
  { href: "/bookmarks", labelKey: "bookmarks", icon: Bookmark },
  { href: "/profile", labelKey: "profile", icon: User },
  { href: "/settings", labelKey: "settings", icon: Settings },
];

export const desktopNav: NavItem[] = [...primaryNav, ...drawerNav];
