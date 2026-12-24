"use client";

import { motion } from "framer-motion";
import {
  BookOpenCheck,
  GraduationCap,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import {
  FADE_UP_VARIANTS,
  MOTION_TRANSITION,
  STAGGER_CONTAINER_VARIANTS,
} from "@/constants/theme";

const ROLES = [
  {
    title: "Admin",
    description:
      "Manage classes, student admissions, staff accounts, and parent links.",
    icon: ShieldCheck,
  },
  {
    title: "Teacher",
    description:
      "Publish daily diary notes, mark attendance, and assign class homework.",
    icon: BookOpenCheck,
  },
  {
    title: "Student",
    description:
      "Check daily diary entries, homework reminders, attendance, and results.",
    icon: GraduationCap,
  },
  {
    title: "Parent / Guardian",
    description:
      "Follow only your linked children's attendance, diary, and leave updates.",
    icon: Users,
  },
  {
    title: "Activity Coordinator",
    description:
      "Organize clubs, school events, and student extracurricular participation.",
    icon: Trophy,
  },
];

export function RolesSection() {
  return (
    <section className="py-16 bg-white border-y border-[#FDE68A]/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">
            One School. Five Roles. One Connected Experience.
          </h2>
          <p className="text-sm sm:text-base text-[#6B7280]">
            Every member of your school community gets a focused workspace built
            for their responsibilities.
          </p>
        </div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={STAGGER_CONTAINER_VARIANTS}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <motion.div
                key={role.title}
                variants={FADE_UP_VARIANTS}
                transition={MOTION_TRANSITION}
                whileHover={{ y: -4 }}
                className="rounded-2xl bg-[#FFFBEB]/60 border border-[#FDE68A] p-5 space-y-3 transition-shadow hover:shadow-md"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#1F2937] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-[#1F2937]">{role.title}</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  {role.description}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
