"use client";

import { motion } from "framer-motion";
import { LayoutDashboard, Lock, Sparkles } from "lucide-react";
import { FADE_UP_VARIANTS, MOTION_TRANSITION } from "@/constants/theme";

const STEPS = [
  {
    step: "01",
    title: "Secure Login",
    description:
      "Sign in with your verified school credentials protected by session-based authentication.",
    icon: Lock,
  },
  {
    step: "02",
    title: "Access Your Dashboard",
    description:
      "Automatically land in the dedicated workspace tailored for your school role.",
    icon: LayoutDashboard,
  },
  {
    step: "03",
    title: "Stay Connected",
    description:
      "Follow daily diaries, attendance, homework, and school activities effortlessly.",
    icon: Sparkles,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="py-16 bg-white border-y border-[#FDE68A]/70"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-block rounded-full bg-[#FEF9C3] border border-[#FDE68A] px-3 py-1 text-xs font-semibold text-[#1F2937]">
            How It Works
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">
            Simple to Start, Built for Daily Use
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                variants={FADE_UP_VARIANTS}
                transition={{ ...MOTION_TRANSITION, delay: idx * 0.08 }}
                className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#1F2937] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#6B7280]">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#1F2937]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
