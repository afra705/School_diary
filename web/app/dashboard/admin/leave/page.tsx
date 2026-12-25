"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  X,
  XCircle,
} from "lucide-react";
import { LeaveDetailDialog } from "@/components/leave/LeaveDetailDialog";
import { LeaveStatusBadge } from "@/components/leave/LeaveStatusBadge";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { SearchBar } from "@/components/shared/SearchBar";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { fetchClasses } from "@/services/class.service";
import {
  fetchLeaveApplications,
  fetchLeaveSummary,
  reviewLeaveApplicationRecord,
} from "@/services/leave.service";
import type { SchoolClassItem } from "@/types/class.types";
import {
  LEAVE_STATUSES,
  type LeaveApplicationItem,
  type LeaveStatus,
  type LeaveSummaryData,
} from "@/types/leave.types";

interface ReviewActionState {
  item: LeaveApplicationItem;
  decision: "approved" | "rejected";
}

export default function AdminLeavePage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [applications, setApplications] = useState<LeaveApplicationItem[]>([]);
  const [summary, setSummary] = useState<LeaveSummaryData>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | LeaveStatus>("");
  const [filterDate, setFilterDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [viewingItem, setViewingItem] = useState<LeaveApplicationItem | null>(
    null
  );
  const [reviewAction, setReviewAction] = useState<ReviewActionState | null>(
    null
  );
  const [reviewNote, setReviewNote] = useState("");
  const [isReviewing, setIsReviewing] = useState(false);

  const reloadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [listRes, summaryRes] = await Promise.all([
        fetchLeaveApplications({
          classId: filterClassId || undefined,
          status: filterStatus || undefined,
          date: filterDate || undefined,
          search: searchQuery || undefined,
          page,
          limit: 20,
        }),
        fetchLeaveSummary({
          classId: filterClassId || undefined,
        }),
      ]);
      setApplications(listRes.items);
      setTotalPages(listRes.pagination.totalPages);
      setSummary(summaryRes);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to load leave applications."
      );
    } finally {
      setIsLoading(false);
    }
  }, [filterClassId, filterStatus, filterDate, searchQuery, page]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.ADMIN) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [allClasses, listRes, summaryRes] = await Promise.all([
          fetchClasses(),
          fetchLeaveApplications({
            classId: filterClassId || undefined,
            status: filterStatus || undefined,
            date: filterDate || undefined,
            search: searchQuery || undefined,
            page,
            limit: 20,
          }),
          fetchLeaveSummary({
            classId: filterClassId || undefined,
          }),
        ]);
        if (!cancelled) {
          setClasses(allClasses);
          setApplications(listRes.items);
          setTotalPages(listRes.pagination.totalPages);
          setSummary(summaryRes);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load leave applications."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [
    isPending,
    user,
    router,
    filterClassId,
    filterStatus,
    filterDate,
    searchQuery,
    page,
  ]);

  function openReview(
    item: LeaveApplicationItem,
    decision: "approved" | "rejected"
  ) {
    setReviewAction({ item, decision });
    setReviewNote("");
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleConfirmReview() {
    if (!reviewAction) {
      return;
    }

    setIsReviewing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await reviewLeaveApplicationRecord(reviewAction.item.id, {
        status: reviewAction.decision,
        reviewNote: reviewNote.trim() || undefined,
      });
      setSuccessMessage(
        `Leave application for ${reviewAction.item.studentName} ${reviewAction.decision}.`
      );
      setReviewAction(null);
      setReviewNote("");
      await reloadData();
    } catch (error: unknown) {
      setReviewAction(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to review leave application."
      );
    } finally {
      setIsReviewing(false);
    }
  }

  if (isPending || !user || user.role !== USER_ROLES.ADMIN) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Leave Applications">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Leave Applications Overview"
          description="Monitor, search, and review student leave applications across all school classes."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
            { label: "Leave Applications" },
          ]}
        />

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]"
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            label="Total Applications"
            value={`${summary.total}`}
            icon={<ClipboardList className="w-5 h-5" />}
          />
          <StatCard
            label="Pending"
            value={`${summary.pending}`}
            icon={<Clock className="w-5 h-5 text-[#F59E0B]" />}
          />
          <StatCard
            label="Approved"
            value={`${summary.approved}`}
            icon={<CheckCircle2 className="w-5 h-5 text-[#16A34A]" />}
          />
          <StatCard
            label="Rejected"
            value={`${summary.rejected}`}
            icon={<XCircle className="w-5 h-5 text-[#DC2626]" />}
          />
        </div>

        <SearchBar
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val);
            setPage(1);
          }}
          placeholder="Search student by name or admission ID..."
          filterSlot={
            <div className="flex flex-wrap gap-2">
              <select
                value={filterClassId}
                onChange={(e) => {
                  setFilterClassId(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by class"
                className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.section})
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as "" | LeaveStatus);
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                <option value="">All Statuses</option>
                {LEAVE_STATUSES.map((st) => (
                  <option key={st} value={st} className="capitalize">
                    {st}
                  </option>
                ))}
              </select>

              <Input
                type="date"
                value={filterDate}
                onChange={(e) => {
                  setFilterDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by date"
                className="w-44"
              />
            </div>
          }
        />

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No leave applications found"
            description="No leave applications match your current search or filters."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-semibold">{item.studentName}</p>
                      <p className="text-xs text-[#6B7280]">
                        #{item.rollNumber} &bull; {item.admissionId}
                      </p>
                    </TableCell>
                    <TableCell>
                      {item.className} ({item.classSection})
                    </TableCell>
                    <TableCell className="capitalize">
                      {item.applicantName} ({item.applicantRole})
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {item.startDate} → {item.endDate}
                    </TableCell>
                    <TableCell className="font-medium">{item.reason}</TableCell>
                    <TableCell>
                      <LeaveStatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingItem(item)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </Button>
                        {item.status === "pending" && (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => openReview(item, "approved")}
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => openReview(item, "rejected")}
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <PaginationControls
              page={page}
              totalPages={totalPages}
              onPageChange={(next) => setPage(next)}
            />
          </>
        )}

        <LeaveDetailDialog
          item={viewingItem}
          onClose={() => setViewingItem(null)}
        />

        {reviewAction && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          >
            <div className="w-full max-w-md rounded-2xl bg-white border border-[#FDE68A] p-6 shadow-lg space-y-4">
              <h2 className="text-base font-bold text-[#1F2937]">
                Confirm{" "}
                {reviewAction.decision === "approved" ? "Approval" : "Rejection"}
              </h2>
              <p className="text-sm text-[#6B7280]">
                {reviewAction.decision === "approved" ? "Approve" : "Reject"}{" "}
                leave application for{" "}
                <strong className="text-[#1F2937]">
                  {reviewAction.item.studentName}
                </strong>{" "}
                ({reviewAction.item.startDate} to {reviewAction.item.endDate})?
              </p>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Review Note (optional)
                </label>
                <Input
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Add an optional note..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewAction(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant={
                    reviewAction.decision === "approved" ? "primary" : "danger"
                  }
                  size="sm"
                  disabled={isReviewing}
                  onClick={handleConfirmReview}
                >
                  {isReviewing
                    ? "Saving..."
                    : reviewAction.decision === "approved"
                      ? "Confirm Approve"
                      : "Confirm Reject"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
