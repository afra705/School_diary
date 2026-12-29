"use client";

import { BookOpen, Calendar, User, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DailyDiaryItem } from "@/types/daily-diary.types";

interface DiaryDetailDialogProps {
  entry: DailyDiaryItem | null;
  onClose: () => void;
}

export function DiaryDetailDialog({ entry, onClose }: DiaryDetailDialogProps) {
  if (!entry) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white border border-[#FDE68A] p-6 shadow-lg space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="default">
              {entry.className} — Section {entry.classSection}
            </Badge>
            <h2 className="text-xl font-bold text-[#1F2937] pt-1">
              {entry.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diary details"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280] border-y border-amber-100 py-3">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#F59E0B]" />
            {entry.diaryDate}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <User className="w-4 h-4 text-[#F59E0B]" />
            {entry.teacherName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#F59E0B]" />
            Academic Year {entry.academicYear}
          </span>
        </div>

        <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4">
          <p className="text-sm text-[#1F2937] whitespace-pre-line leading-relaxed">
            {entry.description}
          </p>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={onClose}>
            Closessss
          </Button>
        </div>
      </div>
    </div>
  );
}
