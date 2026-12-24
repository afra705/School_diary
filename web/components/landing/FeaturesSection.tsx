"use client";

import { motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  Trophy,
} from "lucide-react";
import {
  FADE_UP_VARIANTS,
  MOTION_TRANSITION,
  STAGGER_CONTAINER_VARIANTS,
} from "@/constants/theme";

const FEATURES = [
  {
    title: "Student & Class Management",
    description:
      "Organize classes, sections, academic years, and verified student admissions cleanly.",
    icon: GraduationCap,
  },
  {
    title: "Daily Digital Diary",
    description:
      "Share subject-by-subject class summaries and reminders with students and parents.",
    icon: FileText,
  },
  {
    title: "Attendance Tracking",
    description:
      "Record daily attendance accurately and keep guardians informed in real time.",
    icon: CalendarCheck,
  },
  {
    title: "Leave Management",
    description:
      "Submit, review, and track student leave applications without paper slips.",
    icon: ClipboardList,
  },
  {
    title: "Homework & Study Planner",
    description:
      "Keep assignments, due dates, and daily study tasks clear and structured.",
    icon: BookOpen,
  },
  {
    title: "Academic Results",
    description:
      "Publish term assessments and progress reports securely for each student.",
    icon: Award,
  },
  {
    title: "Extracurricular Activities",
    description:
      "Coordinate school clubs, competitions, and event participation effortlessly.",
    icon: Trophy,
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-block rounded-full bg-[#FEF9C3] border border-[#FDE68A] px-3 py-1 text-xs font-semibold text-[#1F2937]">
            Platform Features
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">
            Everything Your School Needs in One Place
          </h2>
          <p className="text-sm sm:text-base text-[#6B7280]">
            Designed to replace scattered paper diaries and messaging groups
            with structured, role-aware tools.
          </p>
        </div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={STAGGER_CONTAINER_VARIANTS}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                variants={FADE_UP_VARIANTS}
                transition={MOTION_TRANSITION}
                whileHover={{ y: -3 }}
                className="rounded-2xl bg-white border border-[#FDE68A] p-6 shadow-sm space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[#FEF9C3] border border-[#FDE68A] text-[#1F2937] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-[#1F2937]">
                  {feature.title}
                </h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
