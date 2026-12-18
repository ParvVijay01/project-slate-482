import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  assignStudentKitsV2,
  fetStudentKitInfoByRollNumberForKitDistribution,
} from "@/server/sessions";
import { returnKit } from "@/server/server";
import { KitAssignment, KitItem } from "@/types/kits";
import { StudentFormData } from "@/types/Student";
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  PackageCheck,
  Search,
  Boxes,
  Save,
  RotateCcw,
  AlertTriangle,
  X,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

const DistributeModules = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const rollNumberRef = useRef<HTMLInputElement>(null);

  const [student, setStudent] = useState<StudentFormData>();
  const [alreadyAssignedKits, setAlreadyAssinedKits] = useState<
    KitAssignment[]
  >([]);
  const [pendingAssignments, setPendingAssignments] = useState<KitItem[]>([]);
  const [newAssingedKits, setNewAssignedKits] = useState<KitItem[]>([]);

  // Return kit confirmation modal state
  const [returnModal, setReturnModal] = useState<{
    open: boolean;
    kit: KitAssignment | null;
    loading: boolean;
  }>({ open: false, kit: null, loading: false });

  const fetchStudentDetails = async () => {
    try {
      setLoading(true);
      if (
        rollNumberRef.current?.value &&
        !isNaN(Number(rollNumberRef.current?.value))
      ) {
        const response = await fetStudentKitInfoByRollNumberForKitDistribution(
          Number(rollNumberRef.current?.value),
        );
        setStudent(response.student);
        const existed_assigned_kits =
          Array.isArray(response.student.kits) &&
          response.student.kits.length > 0
            ? [...response.student.kits]
            : [];

        if (
          !Array.isArray(response.distributable_kits) &&
          response.distributable_kits < 1
        ) {
          toast.error("no kits to assign");
          return;
        }

        const distributable_kits = [
          ...response.distributable_kits.sort(
            (a: KitItem, b: KitItem) => a.priority - b.priority,
          ),
        ];
        let pendingAssignments: KitItem[] = [];
        let alreadyAssigned: KitAssignment[] = [];
        for (const kit of distributable_kits) {
          const find: KitAssignment | undefined = existed_assigned_kits.find(
            (as_kit) => as_kit._id === kit._id,
          );
          if (!find) {
            pendingAssignments.push(kit);
          } else {
            const AAS_KIT: KitAssignment = {
              _id: kit._id,
              name: kit.name,
              date: find
                ? (new Date(String(find?.date))?.toLocaleDateString("en-IN") ??
                  "-")
                : "",
              qty: find.qty,
              distributedBy: find?.distributedBy ?? "",
              medium: kit.medium,
              moduleSubject: kit.moduleSubject,
              kitType: kit.kitType,
            };
            alreadyAssigned.push(AAS_KIT);
          }
        }
        setPendingAssignments(pendingAssignments);
        setAlreadyAssinedKits(alreadyAssigned);
        setNewAssignedKits([]);
        rollNumberRef.current.value = "";
      } else {
        toast.error("Please enter roll number");
        return;
      }
    } catch (error: any) {
      console.log(error);
      toast.error(
        error?.response?.data?.message ?? "Failed to fetch student details",
      );
    } finally {
      setLoading(false);
    }
  };

  const assignNewKitItem = (kit_id: string) => {
    const new_item = pendingAssignments.find((kit) => kit._id === kit_id);
    if (new_item) {
      setNewAssignedKits((prev) => [...prev, new_item]);
      setPendingAssignments((prev) => prev.filter((kit) => kit._id !== kit_id));
    }
  };
  const unassignNewKitItem = (kit_id: string) => {
    const new_item = newAssingedKits.find((kit) => kit._id === kit_id);
    if (new_item) {
      setNewAssignedKits((prev) => prev.filter((kit) => kit._id !== kit_id));
      setPendingAssignments((prev) => [...prev, new_item]);
    }
  };

  const USER = useAppSelector((state: RootState) => state.auth);

  const handleReturnKit = async () => {
    if (!returnModal.kit || !student?.rollNo) return;
    try {
      setReturnModal((prev) => ({ ...prev, loading: true }));
      await returnKit({ rollNo: student.rollNo, kitId: returnModal.kit._id });
      toast.success(`"${returnModal.kit.name}" returned successfully`);
      // Remove from already assigned list
      setAlreadyAssinedKits((prev) =>
        prev.filter((k) => k._id !== returnModal.kit!._id),
      );
      setReturnModal({ open: false, kit: null, loading: false });
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Failed to return kit");
      setReturnModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const assignKitsToStudent = async () => {
    try {
      setSaving(true);
      if (newAssingedKits.length < 1) {
        toast.error("No kits to assign");
        return;
      }
      const kit_obj = {
        rollNo: student?.rollNo,
        kits: newAssingedKits,
        distributedBy: USER?.email ?? USER?.name ?? "N/A",
      };
      const response = await assignStudentKitsV2(kit_obj);
      console.log(response);
      toast.success("Kits assigned successfully");
    } catch (error: any) {
      console.log(error);
      toast.error(
        error?.response?.data?.message ?? "Failed to assign kits to student",
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const element = rollNumberRef.current;
    if (!element) return;

    let interval: any;
    const fetchStudentDetailsAutomatically = () => {
      clearTimeout(interval);
      interval = setTimeout(() => {
        fetchStudentDetails();
      }, 900);
    };
    // = setTimeout(() => {
    if (element) {
      element.addEventListener("keyup", fetchStudentDetailsAutomatically);
    }
    // }, 1200);

    return () => {
      clearTimeout(interval);
      if (element) {
        element.removeEventListener("keyup", fetchStudentDetailsAutomatically);
      }
    };
  }, []);

  return (
    <div className="space-y-3">
      {/* Header / Search Bar */}
      <div className="bg-white border border-brand-n/20 rounded-lg px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-xs">
          <Search size={16} className="text-brand-n shrink-0" />
          <Input
            type="number"
            ref={rollNumberRef}
            onKeyDownCapture={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key.toLowerCase() === "enter") {
                fetchStudentDetails();
              }
            }}
            placeholder="Search by roll number"
            className="h-8 text-sm border-brand-n/30 focus:border-brand-n focus:ring-brand-n"
          />
        </div>
        <Button
          onClick={fetchStudentDetails}
          disabled={loading}
          size="sm"
          // onKeyDownCapture={}
          className="bg-brand-n text-white hover:bg-brand-d h-8 text-xs"
        >
          <Search size={14} className="mr-1.5" />
          {loading ? "Searching..." : "Search Student"}
        </Button>
        <div className="flex items-center gap-2 ml-auto">
          <Boxes size={18} className="text-brand-n" />
          <span className="text-sm font-semibold text-gray-700">
            Kit &amp; Module Distribution
          </span>
        </div>
      </div>

      {/* Student Info Card */}
      {student && (
        <div className="bg-white border border-brand-n/20 rounded-lg px-4 py-3 flex flex-wrap items-center gap-4">
          <Image
            src={student?.image?.url || "https://placehold.co/600x400/png"}
            alt={"Student Photo"}
            width={56}
            height={56}
            className="rounded-full h-14 w-14 object-cover border-2 border-brand-n/30"
          />
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="font-bold text-brand-d">
              #{student?.rollNo ?? "-"}
            </span>
            <span className="text-brand-d font-semibold">
              {student?.name?.toUpperCase() ?? "-"}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-brand-n/10 text-brand-d border border-brand-n/20">
              {student?.course?.toUpperCase() ?? "-"}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-brand-l/10 text-brand-d border border-brand-l/20">
              {student?.batch?.toUpperCase() ?? "-"}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-brand-n/5 text-brand-n border border-brand-n/15">
              {student?.medium?.toUpperCase() ?? "-"}
            </span>
          </div>
          <div className="flex gap-4 text-xs text-brand-n/70 border-l border-brand-n/20 pl-4 ml-auto">
            <span>
              <span className="font-semibold text-brand-d">F. Name: </span>
              {student?.parent?.fatherName?.toUpperCase() ?? "-"}
            </span>
            <span>
              <span className="font-semibold text-brand-d">Contact: </span>
              {student?.parent?.parentContact?.padStart(10, "0") ?? "-"}
            </span>
            <span>
              <span className="font-semibold text-brand-d">Session: </span>
              {student?.sessionYear ?? "-"}
            </span>
          </div>
        </div>
      )}

      {/* Distribution Section */}
      <div className="grid grid-cols-2 gap-3">
        {/* Pending Assignments */}
        <div className="bg-white border border-brand-n/20 rounded-lg overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-brand-n/20 bg-brand-n/5">
            <Clock size={15} className="text-brand-n" />
            <h2 className="text-sm font-semibold text-brand-d">
              Pending Assignments
            </h2>
            <span className="ml-auto text-xs font-medium bg-brand-n/10 text-brand-d border border-brand-n/20 px-1.5 py-0.5 rounded-full">
              {pendingAssignments.length}
            </span>
          </div>
          <ul className="divide-y divide-gray-100 max-h-[520px] overflow-auto">
            {pendingAssignments.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-gray-400">
                No pending assignments
              </li>
            )}
            {pendingAssignments.map((kit) => (
              <li
                key={kit._id}
                className="flex items-center justify-between px-3 py-2 hover:bg-brand-n/5 transition-colors"
              >
                <div className="flex flex-row gap-2 min-w-0 flex-1 mr-2">
                  <span className="text-xs font-semibold text-gray-800 truncate">
                    {kit?.name?.toUpperCase()}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {kit?.medium && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20">
                        {kit.medium.toUpperCase()}
                      </span>
                    )}
                    {kit?.moduleSubject && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-l/10 text-brand-d border border-brand-l/20">
                        {kit.moduleSubject.toUpperCase()}
                      </span>
                    )}
                    {kit?.kitType && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/5 text-brand-n border border-brand-n/20">
                        {kit.kitType.toUpperCase()}
                      </span>
                    )}
                    {kit.totalQty < 1 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20">
                        Out Of Stock
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={kit.totalQty < 1 || saving}
                  onClick={() => assignNewKitItem(kit._id)}
                  className="h-7 w-7 p-0 bg-brand-n hover:bg-brand-d text-white shrink-0"
                >
                  <ArrowRight size={14} />
                </Button>
              </li>
            ))}
          </ul>
        </div>

        {/* Assigned */}
        <div className="bg-white border border-brand-n/20 rounded-lg overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-brand-n/30 bg-brand-n/5">
            <PackageCheck size={15} className="text-brand-n" />
            <h2 className="text-sm font-semibold text-brand-d">
              Newly &amp; Already Assigned
            </h2>
            <Button
              onClick={assignKitsToStudent}
              disabled={saving || newAssingedKits.length === 0}
              size="sm"
              className="ml-auto h-7 text-xs bg-brand-n hover:bg-brand-d text-white"
            >
              <Save size={13} className="mr-1" />
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
          <ul className="divide-y divide-gray-100 max-h-[520px] overflow-auto">
            {newAssingedKits.length === 0 &&
              alreadyAssignedKits.length === 0 && (
                <li className="px-4 py-6 text-center text-sm text-gray-400">
                  No kits assigned yet
                </li>
              )}
            {newAssingedKits.map((kit) => (
              <li
                key={kit._id}
                className="flex items-center justify-between px-3 py-2 bg-brand-n/10 hover:bg-brand-n/15 transition-colors"
              >
                <div className="flex flex-row  gap-2 min-w-0 flex-1 mr-2">
                  <span className="text-xs font-semibold text-gray-800 truncate">
                    {kit?.name?.toUpperCase()}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {kit?.medium && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-n border border-brand-n/20">
                        {kit.medium.toUpperCase()}
                      </span>
                    )}
                    {kit?.moduleSubject && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-l/10 text-brand-d border border-brand-l/20">
                        {kit.moduleSubject.toUpperCase()}
                      </span>
                    )}
                    {kit?.kitType && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-500 border border-gray-200">
                        {kit.kitType.toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => unassignNewKitItem(kit._id)}
                  className="h-7 w-7 p-0 bg-brand-n/10 hover:bg-brand-n/20 text-brand-n border border-brand-n/30 shrink-0"
                >
                  <ArrowLeft size={14} />
                </Button>
              </li>
            ))}
            {alreadyAssignedKits.map((kit) => (
              <li
                key={kit._id}
                className="flex items-center gap-2 px-3 py-2 bg-white hover:bg-brand-n/5 transition-colors"
              >
                <CheckCircle2 size={14} className="text-brand-n shrink-0" />
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <span className="text-xs font-semibold text-brand-d truncate">
                    {kit?.name?.toUpperCase()}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {kit?.moduleSubject && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20">
                        {kit.moduleSubject.toUpperCase()}
                      </span>
                    )}
                    {kit?.medium && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-l/10 text-brand-d border border-brand-l/20">
                        {kit.medium.toUpperCase()}
                      </span>
                    )}
                    {kit?.kitType && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/5 text-brand-n border border-brand-n/20">
                        {kit.kitType.toUpperCase()}
                      </span>
                    )}
                    {kit?.date && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-d/10 text-brand-d border border-brand-d/20">
                        {kit.date}
                      </span>
                    )}
                    {kit?.distributedBy && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/5 text-brand-n border border-brand-n/20">
                        By: {kit.distributedBy.toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setReturnModal({ open: true, kit, loading: false })
                  }
                  className="h-7 w-7 p-0 border-brand-n/30 text-brand-n hover:bg-brand-n/10 hover:text-brand-d shrink-0"
                  title="Return this kit"
                >
                  <RotateCcw size={13} />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Return Kit Confirmation Modal */}
      {returnModal.open && returnModal.kit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() =>
              !returnModal.loading &&
              setReturnModal({ open: false, kit: null, loading: false })
            }
          />
          {/* Modal */}
          <div className="relative bg-white border border-brand-n/20 rounded-xl w-full max-w-sm mx-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-brand-n/10">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-brand-n" />
                <span className="text-sm font-semibold text-gray-800">
                  Confirm Return
                </span>
              </div>
              <button
                disabled={returnModal.loading}
                onClick={() =>
                  setReturnModal({ open: false, kit: null, loading: false })
                }
                className="p-1 rounded hover:bg-brand-n/10 text-brand-n/60 hover:text-brand-n transition-colors disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>

            {/* Body */}
            <div className="px-4 py-4 space-y-3">
              <p className="text-sm text-gray-600">
                Are you sure you want to return this kit item?
              </p>
              <div className="bg-brand-n/5 border border-brand-n/20 rounded-lg px-3 py-2.5 space-y-1.5">
                <p className="text-xs font-bold text-brand-d">
                  {returnModal.kit.name?.toUpperCase()}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {returnModal.kit.moduleSubject && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20">
                      {returnModal.kit.moduleSubject.toUpperCase()}
                    </span>
                  )}
                  {returnModal.kit.medium && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-l/10 text-brand-d border border-brand-l/20">
                      {returnModal.kit.medium.toUpperCase()}
                    </span>
                  )}
                  {returnModal.kit.kitType && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/5 text-brand-n border border-brand-n/20">
                      {returnModal.kit.kitType.toUpperCase()}
                    </span>
                  )}
                  {returnModal.kit.date && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-d/10 text-brand-d border border-brand-d/20">
                      {returnModal.kit.date}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-brand-n/60">
                  Student Roll No:{" "}
                  <span className="font-semibold text-brand-d">
                    {student?.rollNo}
                  </span>
                </p>
              </div>
              <p className="text-xs text-brand-n/60">
                This action will remove the kit from the student&apos;s assigned
                list and restock it.
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-brand-n/10 bg-brand-n/5">
              <Button
                size="sm"
                variant="outline"
                disabled={returnModal.loading}
                onClick={() =>
                  setReturnModal({ open: false, kit: null, loading: false })
                }
                className="h-8 text-xs border-brand-n/30 text-brand-n"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={returnModal.loading}
                onClick={handleReturnKit}
                className="h-8 text-xs bg-brand-n hover:bg-brand-d text-white"
              >
                <RotateCcw size={13} className="mr-1.5" />
                {returnModal.loading ? "Returning..." : "Confirm Return"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DistributeModules;
