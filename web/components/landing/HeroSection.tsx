"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FADE_UP_VARIANTS, MOTION_TRANSITION } from "@/constants/theme";

export function HeroSection() {
  return (
    <section id="top" className="relative overflow-hidden py-14 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={FADE_UP_VARIANTS}
          transition={MOTION_TRANSITION}
          className="lg:col-span-6 space-y-6"
        >
          <Badge variant="default" className="px-3.5 py-1 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
            Your School, Connected
          </Badge>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1F2937] leading-[1.12]">
            Every School Day, A Little More{" "}
            <span className="inline-block bg-[#FACC15] px-2.5 py-0.5 rounded-xl">
              Organized.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-xl">
            School Diary brings classes, daily teacher notes, attendance,
            homework reminders, and parent updates into one calm, reliable
            digital workspace.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/register">
              <Button variant="primary" size="lg">
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/#features">
              <Button variant="outline" size="lg">
                Explore Features
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...MOTION_TRANSITION, delay: 0.12 }}
          className="lg:col-span-6 relative space-y-4"
        >
          <div className="rounded-3xl bg-white border border-[#FDE68A] shadow-md overflow-hidden">
            <div className="relative aspect-[16/9] w-full bg-[#FFFBEB] border-b border-[#FDE68A]">
              <Image
                src="/images/school-diary-banner.jpg"
                alt="School Diary digital student workspace banner"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white">
              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280]">
                    <CalendarCheck className="w-4 h-4 text-[#16A34A]" />
                    Attendance
                  </div>
                  <p className="text-lg font-bold text-[#1F2937]">96.4%</p>
                </div>
                <Badge variant="success">Present</Badge>
              </div>

              <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280]">
                    <ClipboardList className="w-4 h-4 text-[#F59E0B]" />
                    Homework
                  </div>
                  <p className="text-lg font-bold text-[#1F2937]">2 Tasks Due</p>
                </div>
                <Badge variant="default">Today</Badge>
              </div>
            </div>
          </div>

          <div className="sm:absolute sm:-bottom-4 sm:-left-4 rounded-2xl bg-white border border-[#FDE68A] shadow-md px-4 py-3 flex items-center gap-3 max-w-xs">
            <div className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#1F2937] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F2937] flex items-center gap-1">
                Parent Update Sent
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
              </p>
              <p className="text-[11px] text-[#6B7280] truncate">
                Daily diary &amp; homework synced
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
