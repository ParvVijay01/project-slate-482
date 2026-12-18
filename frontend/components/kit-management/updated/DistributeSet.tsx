import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  assignStudentSetV2,
  fetStudentKitInfoByRollNumberForSetDistribution,
} from "@/server/sessions";
import { KitAssignment, KitItem, KitSet, KitSetPopulated } from "@/types/kits";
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
} from "lucide-react";
import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

const DistributeSet = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const rollNumberRef = useRef<HTMLInputElement>(null);

  const [student, setStudent] = useState<StudentFormData>();
  const [selectedKitItems, setSelectedkitItems] = useState<KitItem[]>([]);
  const [pendingAssignments, setPendingAssignments] = useState<
    KitSetPopulated[]
  >([]);
  const [kitSets, setKitSets] = useState<KitSetPopulated[]>([]);
  const [newAssingedKits, setNewAssignedKits] = useState<number>(0);

  const fetchStudentDetails = async () => {
    try {
      setLoading(true);
      if (
        rollNumberRef.current?.value &&
        !isNaN(Number(rollNumberRef.current?.value))
      ) {
        const response = await fetStudentKitInfoByRollNumberForSetDistribution(
          Number(rollNumberRef.current?.value),
        );
        setStudent(response.student);
        const existed_assigned_kits =
          Array.isArray(response.student.kits) &&
          response.student.kits.length > 0
            ? [...response.student.kits]
            : [];

        if (
          !Array.isArray(response.distributable_sets) &&
          response.distributable_kits < 1
        ) {
          toast.error("no kits to assign");
          return;
        }

        const distributable_sets = [
          ...response.distributable_sets.sort(
            (a: KitItem, b: KitItem) => a.priority - b.priority,
          ),
        ];
        setKitSets(distributable_sets);
        let pendingAssignments: KitSetPopulated[] = [];
        for (const set of distributable_sets) {
          const find: boolean | undefined = set.kits.some((set_kit: any) =>
            existed_assigned_kits.some(
              (existed_kit) => existed_kit._id === set_kit.kit._id,
            ),
          );
          if (!find) {
            pendingAssignments.push(set);
          }
        }

        setPendingAssignments(pendingAssignments);
        setNewAssignedKits(0);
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

  const assignNewKitItem = (setId: string) => {
    const KIT_SET = kitSets.find((set) => set._id === setId);
    if (!KIT_SET) return;

    setNewAssignedKits(KIT_SET.setCode);
    const KITS = KIT_SET.kits.map((kit) => kit.kit);
    setSelectedkitItems([...KITS]);
    setPendingAssignments((prev) =>
      prev.filter((set) => set._id !== KIT_SET._id),
    );
  };

  const unassignNewKitItem = () => {
    const KIT_SET = kitSets.find((set) => set.setCode === newAssingedKits);
    console.log(newAssingedKits);
    if (!KIT_SET) return;

    setNewAssignedKits(0);
    setSelectedkitItems([]);
    setPendingAssignments((prev) => [...prev, KIT_SET]);
  };

  const USER = useAppSelector((state: RootState) => state.auth);

  const assignKitsToStudent = async () => {
    try {
      setSaving(true);
      if (newAssingedKits < 1) {
        toast.error("No kits to assign");
        return;
      }
      const kit_obj = {
        rollNo: student?.rollNo,
        setId: newAssingedKits,
        distributedBy: USER?.email ?? USER?.name ?? "N/A",
      };

      const response = await assignStudentSetV2(kit_obj);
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
          className="bg-brand-n text-white hover:bg-brand-d h-8 text-xs"
        >
          <Search size={14} className="mr-1.5" />
          {loading ? "Searching..." : "Search Student"}
        </Button>
        <div className="flex items-center gap-2 ml-auto">
          <Boxes size={18} className="text-brand-n" />
          <span className="text-sm font-semibold text-gray-700">
            Set Distribution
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
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-brand-n/5 text-brand-n border border-brand-n/20">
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
            <h2 className="text-sm font-semibold text-brand-d">Pending Sets</h2>
            <span className="ml-auto text-xs font-medium bg-brand-n/10 text-brand-d border border-brand-n/20 px-1.5 py-0.5 rounded-full">
              {pendingAssignments.length}
            </span>
          </div>
          <ul className="divide-y divide-gray-100 max-h-[520px] overflow-auto">
            {pendingAssignments.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-gray-400">
                No pending sets
              </li>
            )}
            {pendingAssignments.map((set) => (
              <li
                key={set._id}
                className="flex items-center justify-between px-3 py-2 hover:bg-gray-50 transition-colors"
              >
                <div className="flex flex-col gap-0.5 min-w-0 flex-1 mr-2">
                  <span className="text-xs font-semibold text-gray-800">
                    {set?.name?.toUpperCase()}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {set?.medium && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20">
                        {set.medium.toUpperCase()}
                      </span>
                    )}
                    {set?.targetCourse?.map((c) => (
                      <span
                        key={c}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-brand-l/10 text-brand-d border border-brand-l/20"
                      >
                        {c.toUpperCase()}
                      </span>
                    ))}
                  </div>
                  {set?.targetBatch && set.targetBatch.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {set.targetBatch.slice(0, 3).map((b) => (
                        <span
                          key={b}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/5 text-brand-n border border-brand-n/20"
                        >
                          {b.toUpperCase()}
                        </span>
                      ))}
                      {set.targetBatch.length > 3 && (
                        <span className="text-[10px] text-gray-400">
                          +{set.targetBatch.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <Button
                  size="sm"
                  disabled={newAssingedKits > 0 || saving}
                  onClick={() => assignNewKitItem(set._id)}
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
              Assigned Set Items
            </h2>
            <Button
              onClick={assignKitsToStudent}
              disabled={saving || newAssingedKits === 0}
              size="sm"
              className="ml-auto h-7 text-xs bg-brand-n hover:bg-brand-d text-white"
            >
              <Save size={13} className="mr-1" />
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
          <ul className="divide-y divide-gray-100 max-h-[520px] overflow-auto">
            {selectedKitItems.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-gray-400">
                No set assigned yet
              </li>
            )}
            {selectedKitItems.map((kit) => (
              <li
                key={kit._id}
                className="flex items-center justify-between px-3 py-2 bg-brand-n/10 hover:bg-brand-n/15 transition-colors"
              >
                <div className="flex flex-col gap-0.5 min-w-0 flex-1 mr-2">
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
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => unassignNewKitItem()}
                  className="h-7 w-7 p-0 bg-brand-n/10 hover:bg-brand-n/20 text-brand-n border border-brand-n/30 shrink-0"
                >
                  <ArrowLeft size={14} />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DistributeSet;
