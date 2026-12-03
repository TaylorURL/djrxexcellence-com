import { Moon, Sun, SunMedium } from "lucide-react";
import { useTheme } from "@/hooks/themes/useTheme";
import { cn } from "@/utils/styles/ClassNameUtility";

const faces = {
  light: { Icon: Sun, next: "Gray" },
  gray: { Icon: SunMedium, next: "Dark" },
  dark: { Icon: Moon, next: "Light" },
};

// One button cycles the three themes. Its label names the next theme, so a
// screen reader hears what a press will do.
export default function ThemeControl({ className }) {
  const { theme, cycle } = useTheme();
  const { Icon, next } = faces[theme] ?? faces.light;

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Switch To ${next}`}
      className={cn(
        "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-surface-line px-3 text-sm font-semibold text-ink transition-colors duration-fast ease-out hover:bg-surface-raised",
        className,
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {next}
    </button>
  );
}
