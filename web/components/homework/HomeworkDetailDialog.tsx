"use client";

import { BookOpen, Calendar, User, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { HomeworkItem } from "@/types/homework.types";
import { HomeworkStatusBadge } from "./HomeworkStatusBadge";

interface HomeworkDetailDialogProps {
  item: HomeworkItem | null;
  onClose: () => void;
}

export function HomeworkDetailDialog({
  item,
  onClose,
}: HomeworkDetailDialogProps) {
  if (!item) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white border border-[#FDE68A] p-6 shadow-lg space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{item.subject}</Badge>
              <HomeworkStatusBadge status={item.status} />
            </div>
            <h2 className="text-xl font-bold text-[#1F2937]">{item.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#6B7280] border-y border-amber-100 py-3">
          <div className="flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#F59E0B]" />
            <span>
              {item.className} — Section {item.classSection}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <User className="w-4 h-4 text-[#F59E0B]" />
            <span>{item.teacherName}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#F59E0B]" />
            <span>Assigned: {item.assignedDate}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#DC2626]" />
            <span>
              Due: <strong className="text-[#1F2937]">{item.dueDate}</strong>
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4">
          <p className="text-sm text-[#1F2937] whitespace-pre-line leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
