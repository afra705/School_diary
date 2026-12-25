"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Pencil,
  Plus,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { LeaveDetailDialog } from "@/components/leave/LeaveDetailDialog";
import { LeaveStatusBadge } from "@/components/leave/LeaveStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { fetchMyLinkedChildren } from "@/services/daily-diary.service";
import {
  cancelLeaveApplicationRecord,
  fetchLeaveApplications,
  fetchLeaveSummary,
  submitLeaveApplicationRecord,
  updateLeaveApplicationRecord,
} from "@/services/leave.service";
import type { LinkedChildSummary } from "@/types/daily-diary.types";
import type {
  LeaveApplicationItem,
  LeaveSummaryData,
} from "@/types/leave.types";

interface LeaveFormState {
  startDate: string;
  endDate: string;
  reason: string;
  description: string;
}

const INITIAL_FORM: LeaveFormState = {
  startDate: "",
  endDate: "",
  reason: "",
  description: "",
};

export default function ParentLeavePage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [children, setChildren] = useState<LinkedChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [applications, setApplications] = useState<LeaveApplicationItem[]>([]);
  const [summary, setSummary] = useState<LeaveSummaryData>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<LeaveApplicationItem | null>(
    null
  );
  const [form, setForm] = useState<LeaveFormState>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const [viewingItem, setViewingItem] = useState<LeaveApplicationItem | null>(
    null
  );
  const [cancelTarget, setCancelTarget] = useState<LeaveApplicationItem | null>(
    null
  );
  const [isCancelling, setIsCancelling] = useState(false);

  const reloadChildLeave = useCallback(async (childId: string) => {
    if (!childId) {
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [listRes, summaryRes] = await Promise.all([
        fetchLeaveApplications({ studentId: childId, limit: 50 }),
        fetchLeaveSummary({ studentId: childId }),
      ]);
      setApplications(listRes.items);
      setSummary(summaryRes);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to load child leave applications."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.PARENT) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function loadChildren() {
      try {
        const linked = await fetchMyLinkedChildren();
        if (cancelled) {
          return;
        }
        setChildren(linked);
        setSelectedChildId((prev) => prev || linked[0]?.student.id || "");
        if (linked.length === 0) {
          setIsLoading(false);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load linked children."
          );
          setIsLoading(false);
        }
      }
    }

    void loadChildren();
    return () => {
      cancelled = true;
    };
  }, [isPending, user, router]);

  useEffect(() => {
    if (
      isPending ||
      !user ||
      user.role !== USER_ROLES.PARENT ||
      !selectedChildId
    ) {
      return;
    }

    let cancelled = false;
    async function loadChildApplications() {
      try {
        const [listRes, summaryRes] = await Promise.all([
          fetchLeaveApplications({ studentId: selectedChildId, limit: 50 }),
          fetchLeaveSummary({ studentId: selectedChildId }),
        ]);
        if (!cancelled) {
          setApplications(listRes.items);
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

    void loadChildApplications();
    return () => {
      cancelled = true;
    };
  }, [isPending, user, selectedChildId]);

  function openCreateForm() {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function openEditForm(item: LeaveApplicationItem) {
    setEditingItem(item);
    setForm({
      startDate: item.startDate,
      endDate: item.endDate,
      reason: item.reason,
      description: item.description ?? "",
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingItem(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!selectedChildId) {
      setErrorMessage("Please select a linked child.");
      return;
    }

    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      setErrorMessage("Start date, end date, and reason are required.");
      return;
    }

    if (form.endDate < form.startDate) {
      setErrorMessage("End date cannot be before start date.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingItem) {
        await updateLeaveApplicationRecord(editingItem.id, {
          startDate: form.startDate,
          endDate: form.endDate,
          reason: form.reason.trim(),
          description: form.description.trim() || undefined,
        });
        setSuccessMessage("Leave application updated successfully.");
      } else {
        await submitLeaveApplicationRecord({
          studentId: selectedChildId,
          startDate: form.startDate,
          endDate: form.endDate,
          reason: form.reason.trim(),
          description: form.description.trim() || undefined,
        });
        setSuccessMessage("Leave application submitted successfully.");
      }

      closeForm();
      await reloadChildLeave(selectedChildId);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to save leave application."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) {
      return;
    }

    setIsCancelling(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await cancelLeaveApplicationRecord(cancelTarget.id);
      setCancelTarget(null);
      setSuccessMessage("Leave application cancelled successfully.");
      await reloadChildLeave(selectedChildId);
    } catch (error: unknown) {
      setCancelTarget(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to cancel leave application."
      );
    } finally {
      setIsCancelling(false);
    }
  }

  if (isPending || !user || user.role !== USER_ROLES.PARENT) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Leave Status">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="Child Leave Applications"
          description="Submit leave requests and check approval status for your linked children."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Parent", href: "/dashboard/parent" },
            { label: "Leave Status" },
          ]}
          action={
            children.length > 0 ? (
              <Button variant="primary" size="md" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                Apply for Leave
              </Button>
            ) : undefined
          }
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

        {children.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              aria-label="Select linked child"
              className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              {children.map((child) => (
                <option key={child.student.id} value={child.student.id}>
                  {child.student.name} ({child.relation})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            label="Total"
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

        {showForm && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                {editingItem
                  ? "Edit Pending Leave Application"
                  : "Submit Leave Application"}
              </CardTitle>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close form"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
              >
                <X className="w-4 h-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Start Date *
                    </label>
                    <Input
                      type="date"
                      value={form.startDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      End Date *
                    </label>
                    <Input
                      type="date"
                      value={form.endDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Reason *
                  </label>
                  <Input
                    value={form.reason}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, reason: e.target.value }))
                    }
                    placeholder="e.g. Medical leave or family travel"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Description (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Additional details..."
                    className="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={closeForm}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    {isSaving
                      ? "Submitting..."
                      : editingItem
                        ? "Save Changes"
                        : "Submit Application"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : children.length === 0 ? (
          <EmptyState
            title="No linked children found"
            description="Ask your school administrator to link your parent account to your child's student account."
          />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No leave applications found"
            description="No leave applications have been submitted for the selected child yet."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dates</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reviewer Note</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((item) => {
                const isOwnPending =
                  item.status === "pending" && item.applicantId === user.id;
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {item.startDate} → {item.endDate}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {item.reason}
                    </TableCell>
                    <TableCell>
                      <LeaveStatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-[#6B7280]">
                      {item.reviewNote || "—"}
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
                        {isOwnPending && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openEditForm(item)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setCancelTarget(item)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <LeaveDetailDialog
          item={viewingItem}
          onClose={() => setViewingItem(null)}
        />

        <ConfirmDialog
          open={cancelTarget !== null}
          title="Cancel Leave Application"
          description={
            cancelTarget
              ? `Are you sure you want to cancel "${cancelTarget.reason}"?`
              : ""
          }
          confirmLabel="Cancel Application"
          isLoading={isCancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancelTarget(null)}
        />
      </div>
    </DashboardShell>
  );
}
