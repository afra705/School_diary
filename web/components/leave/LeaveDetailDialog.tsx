"use client";

import { Calendar, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LeaveApplicationItem } from "@/types/leave.types";
import { LeaveStatusBadge } from "./LeaveStatusBadge";

interface LeaveDetailDialogProps {
  item: LeaveApplicationItem | null;
  onClose: () => void;
}

export function LeaveDetailDialog({ item, onClose }: LeaveDetailDialogProps) {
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
          <div className="space-y-1">
            <LeaveStatusBadge status={item.status} />
            <h2 className="text-xl font-bold text-[#1F2937] pt-1">
              {item.reason}
            </h2>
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
            <User className="w-4 h-4 text-[#F59E0B]" />
            <span>
              <strong className="text-[#1F2937]">{item.studentName}</strong> (#
              {item.rollNumber}, {item.className} {item.classSection})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#F59E0B]" />
            <span>
              {item.startDate} to {item.endDate}
            </span>
          </div>
        </div>

        {item.description && (
          <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 space-y-1">
            <p className="text-xs font-semibold text-[#6B7280]">Description</p>
            <p className="text-sm text-[#1F2937] whitespace-pre-line">
              {item.description}
            </p>
          </div>
        )}

        {item.status !== "pending" && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
            <p className="text-xs font-semibold text-[#6B7280]">
              Reviewed by {item.reviewerName || "Staff"}
            </p>
            <p className="text-sm text-[#1F2937]">
              {item.reviewNote || "No review note provided."}
            </p>
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
