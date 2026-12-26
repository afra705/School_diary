"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Link2, Trash2, Users } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  type DirectoryUserItem,
  fetchParentsByStudent,
  fetchUsersByRole,
  type LinkedParentItem,
  linkParentStudentRecord,
  unlinkParentStudentRecord,
} from "@/services/parent-student.service";
import { fetchStudents } from "@/services/student.service";
import type { StudentItem } from "@/types/student.types";

export default function AdminParentsPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [parents, setParents] = useState<DirectoryUserItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [selectedParentId, setSelectedParentId] = useState("");
  const [selectedStudentUserId, setSelectedStudentUserId] = useState("");
  const [relation, setRelation] = useState<"Father" | "Mother" | "Guardian">(
    "Father"
  );

  const [linkedParents, setLinkedParents] = useState<LinkedParentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLinking, setIsLinking] = useState(false);
  const [unlinkTarget, setUnlinkTarget] = useState<LinkedParentItem | null>(
    null
  );
  const [isUnlinking, setIsUnlinking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const reloadLinkedParents = useCallback(async (studentUserId: string) => {
    if (!studentUserId) {
      setLinkedParents([]);
      return;
    }
    try {
      const list = await fetchParentsByStudent(studentUserId);
      setLinkedParents(list);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to load linked parents."
      );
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

    if (user.role !== USER_ROLES.ADMIN) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [parentUsers, studentResult] = await Promise.all([
          fetchUsersByRole(USER_ROLES.PARENT),
          fetchStudents(1, 100),
        ]);
        if (cancelled) {
          return;
        }
        setParents(parentUsers);
        setStudents(studentResult.items);
        setSelectedParentId((prev) => prev || parentUsers[0]?.id || "");
        setSelectedStudentUserId(
          (prev) => prev || studentResult.items[0]?.userId || ""
        );
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load parent-student directory."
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
  }, [isPending, user, router]);

  useEffect(() => {
    if (
      isPending ||
      !user ||
      user.role !== USER_ROLES.ADMIN ||
      !selectedStudentUserId
    ) {
      return;
    }

    let cancelled = false;
    async function loadLinks() {
      try {
        const list = await fetchParentsByStudent(selectedStudentUserId);
        if (!cancelled) {
          setLinkedParents(list);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load linked parents."
          );
        }
      }
    }

    void loadLinks();
    return () => {
      cancelled = true;
    };
  }, [isPending, user, selectedStudentUserId]);

  async function handleLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!selectedParentId || !selectedStudentUserId) {
      setErrorMessage("Please select both a parent and a student.");
      return;
    }

    setIsLinking(true);
    try {
      await linkParentStudentRecord({
        parentId: selectedParentId,
        studentId: selectedStudentUserId,
        relation,
      });
      setSuccessMessage("Parent linked to student successfully.");
      await reloadLinkedParents(selectedStudentUserId);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to link parent to student."
      );
    } finally {
      setIsLinking(false);
    }
  }

  async function handleConfirmUnlink() {
    if (!unlinkTarget) {
      return;
    }

    setIsUnlinking(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await unlinkParentStudentRecord(unlinkTarget.relationshipId);
      setUnlinkTarget(null);
      setSuccessMessage("Parent-student relationship removed.");
      await reloadLinkedParents(selectedStudentUserId);
    } catch (error: unknown) {
      setUnlinkTarget(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to remove relationship."
      );
    } finally {
      setIsUnlinking(false);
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
    <DashboardShell user={user} sectionLabel="Parents">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="Parent-Student Relationships"
          description="Link parent accounts with their children and manage existing family links."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
            { label: "Parents" },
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Parent Accounts"
            value={`${parents.length}`}
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            label="Students"
            value={`${students.length}`}
            icon={<Users className="w-5 h-5 text-[#F59E0B]" />}
          />
          <StatCard
            label="Linked Parents (Selected)"
            value={`${linkedParents.length}`}
            icon={<Link2 className="w-5 h-5 text-[#16A34A]" />}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Link Parent to Student</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingState variant="cards" />
            ) : (
              <form
                onSubmit={handleLink}
                className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
              >
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Parent Account *
                  </label>
                  <select
                    value={selectedParentId}
                    onChange={(e) => setSelectedParentId(e.target.value)}
                    aria-label="Select parent"
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <option value="">Select parent</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Student *
                  </label>
                  <select
                    value={selectedStudentUserId}
                    onChange={(e) => setSelectedStudentUserId(e.target.value)}
                    aria-label="Select student"
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <option value="">Select student</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.userId}>
                        {s.name} ({s.studentId})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Relation *
                  </label>
                  <select
                    value={relation}
                    onChange={(e) =>
                      setRelation(
                        e.target.value as "Father" | "Mother" | "Guardian"
                      )
                    }
                    aria-label="Select relation"
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Guardian">Guardian</option>
                  </select>
                </div>

                <Button type="submit" variant="primary" disabled={isLinking}>
                  <Link2 className="w-4 h-4" />
                  {isLinking ? "Linking..." : "Link Parent"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {!isLoading &&
          (linkedParents.length === 0 ? (
            <EmptyState
              title="No parents linked to this student"
              description="Use the form above to link a parent or guardian account to the selected student."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parent Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Relation</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linkedParents.map((rel) => (
                  <TableRow key={rel.relationshipId}>
                    <TableCell className="font-semibold">
                      {rel.parent.name}
                    </TableCell>
                    <TableCell>{rel.parent.email}</TableCell>
                    <TableCell>
                      <Badge variant="default">{rel.relation}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          rel.parent.status === "active" ? "success" : "neutral"
                        }
                      >
                        {rel.parent.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setUnlinkTarget(rel)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Unlink
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ))}

        <ConfirmDialog
          open={unlinkTarget !== null}
          title="Remove Parent Link"
          description={
            unlinkTarget
              ? `Remove ${unlinkTarget.parent.name} (${unlinkTarget.relation}) from this student?`
              : ""
          }
          confirmLabel="Unlink"
          isLoading={isUnlinking}
          onConfirm={handleConfirmUnlink}
          onCancel={() => setUnlinkTarget(null)}
        />
      </div>
    </DashboardShell>
  );
}
