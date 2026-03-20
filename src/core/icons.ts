import * as Icons from "lucide-react";

export const VALID_ICONS = Object.keys(Icons).filter(
  (key) => typeof (Icons as any)[key] === "function" || typeof (Icons as any)[key] === "object"
);

export function isValidIcon(name: string): boolean {
  return VALID_ICONS.includes(name);
}

export function getIcon(name: string) {
  return (Icons as any)[name] || Icons.HelpCircle;
}
