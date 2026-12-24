export const THEME_COLORS = {
  primary: "#FACC15",
  primaryHover: "#EAB308",
  primarySoft: "#FEF9C3",
  secondary: "#F59E0B",
  background: "#FFFBEB",
  surface: "#FFFFFF",
  foreground: "#1F2937",
  muted: "#6B7280",
  border: "#FDE68A",
  success: "#16A34A",
  danger: "#DC2626",
  info: "#2563EB",
} as const;

export const MOTION_TRANSITION = {
  duration: 0.35,
  ease: [0.22, 1, 0.36, 1] as const,
};

export const FADE_UP_VARIANTS = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

export const STAGGER_CONTAINER_VARIANTS = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};
