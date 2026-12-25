"use client";

import { Calendar, Eye, Pencil, Trash2, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DailyDiaryItem } from "@/types/daily-diary.types";

interface DiaryListCardProps {
  entries: DailyDiaryItem[];
  onView: (entry: DailyDiaryItem) => void;
  onEdit?: (entry: DailyDiaryItem) => void;
  onDelete?: (entry: DailyDiaryItem) => void;
  canEditEntry?: (entry: DailyDiaryItem) => boolean;
}

export function DiaryListCard({
  entries,
  onView,
  onEdit,
  onDelete,
  canEditEntry,
}: DiaryListCardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {entries.map((entry) => {
        const allowEdit = canEditEntry ? canEditEntry(entry) : Boolean(onEdit);
        return (
          <Card key={entry.id} className="p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <Badge variant="default">
                  {entry.className} ({entry.classSection})
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
                  <Calendar className="w-3.5 h-3.5 text-[#F59E0B]" />
                  {entry.diaryDate}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#1F2937] line-clamp-1">
                  {entry.title}
                </h3>
                <p className="text-sm text-[#6B7280] line-clamp-3 leading-relaxed">
                  {entry.description}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-amber-100 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
                <User className="w-3.5 h-3.5" />
                {entry.teacherName}
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onView(entry)}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Read
                </Button>
                {onEdit && allowEdit && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onEdit(entry)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                )}
                {onDelete && allowEdit && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(entry)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
