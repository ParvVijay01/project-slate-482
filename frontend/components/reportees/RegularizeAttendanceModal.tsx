import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";
import { regularizeAttendanceV2 } from "@/server/reportees";
import { useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import { Bolt, CalendarDays, Clock4, MoveUp, User } from "lucide-react";
import { RegularizeAttendanceRecord } from "@/types/EmployeeShifts";
import { REGULARIZE_SHIFTS } from "./emp_shifts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
// import { SelectContent } from "@radix-ui/react-select";

interface RegularizeAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  record: any;
  empId: string;
}

export function RegularizeAttendanceModal({
  isOpen,
  onClose,
  onSuccess,
  record,
  empId,
}: RegularizeAttendanceModalProps) {
  const authState = useSelector((state: RootState) => state.auth as any);
  const loggedInUserName = authState.username || "Admin";

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<RegularizeAttendanceRecord>({
    attendance_id: "",
    shift: {
      endTime: "",
      startTime: "",
      shiftName: "",
    },
    status: "",
    reason: "",
  });
  const [updateAttendance, setUpdateAttendance] =
    useState<RegularizeAttendanceRecord>({
      attendance_id: "",
      shift: {
        endTime: "",
        startTime: "",
        shiftName: "",
      },
      status: "",
      reason: "",
    });

  useEffect(() => {
    if (record) {
      setFormData({
        attendance_id: record._id,
        shift: {
          startTime: record?.inTime || "09:00",
          endTime: record?.outTime || "18:00",
          shiftName: "",
        },
        status: record?.presentStatus || "P",
      });
    }

    return () => {
      setFormData({
        attendance_id: "",
        shift: {
          endTime: "",
          startTime: "",
          shiftName: "",
        },
        status: "",
        reason: "",
      });
    };
  }, [record]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    // console.log(name, value);

    setUpdateAttendance((prev) => ({ ...prev, [`${name}`]: value }));
  };

  const handleShiftChange = (value: string) => {
    const shift = REGULARIZE_SHIFTS.find((s) => s.shiftName === value);
    if (shift) {
      if (shift.shiftName !== "Week Off") {
        setUpdateAttendance({
          attendance_id: record._id,
          shift: {
            startTime: shift.startTime,
            endTime: shift.endTime,
            shiftName: shift.shiftName,
          },
          status: "P",
          reason: updateAttendance.reason,
        });
      } else {
        setUpdateAttendance({
          attendance_id: record._id,
          shift: {
            startTime: shift.startTime,
            endTime: shift.endTime,
            shiftName: shift.shiftName,
          },
          status: "WO",
          reason: updateAttendance.reason,
        });
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // const payload = {
      //   emp_id: empId,
      //   date:
      //     typeof record.date === "string" && record.date.includes("T")
      //       ? record.date.split("T")[0]
      //       : new Date(record.date).toISOString().split("T")[0],
      //   reason: formData.reason,
      //   updatedby: loggedInUserName,
      //   startTime: updateAttendance.shift.startTime,
      //   endTime: updateAttendance.shift.endTime,
      //   status: formData.status,
      // };

      console.log(updateAttendance);

      // return;

      const res = await regularizeAttendanceV2({
        ...updateAttendance,
        updatedby: loggedInUserName,
        emp_id: empId,
      });
      if (
        res?.success ||
        res?.status === 200 ||
        res?.message?.includes("successfully")
      ) {
        toast.success("Attendance regularized successfully");
        onSuccess();
        onClose();
      } else {
        toast.success("Attendance regularized successfully");
        onSuccess();
        onClose();
      }
    } catch (error: any) {
      console.error("Failed to regularize attendance:", error);
      toast.error(
        error.response?.data?.message || "Failed to regularize attendance",
      );
    } finally {
      setLoading(false);
    }
  };

  if (!record) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md rounded-[28px] border border-brand-n bg-white p-6">
        <DialogHeader className="border-b border-brand-n/40 pb-4">
          <DialogTitle className="flex flex-row gap-2 items-center justify-center text-brand-d text-lg font-semibold">
            <Bolt size={20} /> Regularize Attendance
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-row flex-wrap items-center gap-2 rounded-2xl border border-brand-n/40 bg-brand-l/20 px-4 py-3 text-brand-d">
              <CalendarDays size={16} />
              <span className="font-semibold">Date:</span>
              <span className="text-sm">
                {new Date(record.date).toLocaleDateString()}
              </span>
            </div>
            <div className="flex flex-row flex-wrap items-center gap-2 rounded-2xl border border-brand-n/40 bg-brand-l/20 px-4 py-3 text-brand-d">
              <User size={16} />
              <span className="font-semibold">EMP ID:</span>
              <span className="text-sm">
                {empId?.trim()?.toUpperCase() || "N/A"}
              </span>
            </div>
          </div>

          {/* employee shift */}
          <div className="grid grid-cols-2 gap-4 ">
            <div className="space-y-2">
              <div className="flex flex-row gap-2 justify-start ms-3 items-center">
                <Clock4 size={20} />
                <Label>Start Time</Label>
              </div>

              <Input
                type="time"
                name="startTime"
                disabled={true}
                value={formData?.shift?.startTime ?? "-"}
                className="rounded-2xl border border-brand-n bg-brand-l/10 text-brand-d focus:border-brand-d focus:ring-2 focus:ring-brand-l"
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex flex-row gap-2 justify-start ms-3 items-center">
                <Clock4 size={20} />
                <Label>End Time</Label>
              </div>
              <Input
                type="time"
                name="endTime"
                disabled={true}
                value={formData?.shift?.endTime ?? "-"}
                className="rounded-2xl border border-brand-n bg-brand-l/10 text-brand-d focus:border-brand-d focus:ring-2 focus:ring-brand-l"
                required
              />
            </div>
          </div>

          {/* update shift */}
          {/* select shift */}
          <div className="flex flex-row items-center gap-4 justify-between">
            {/* shift */}
            <div className="space-y-2 ms-3">
              <Label>Shift Timing</Label>

              <Select onValueChange={handleShiftChange}>
                <SelectTrigger className="rounded-2xl border border-brand-n bg-brand-l/60 px-3 py-2 text-brand-d focus:border-brand-d focus:ring-2 focus:ring-brand-l">
                  <SelectValue placeholder="Select Shift Timing" />
                </SelectTrigger>
                <SelectContent className="border border-brand-n bg-brand-l text-white">
                  {REGULARIZE_SHIFTS.map((shift) => (
                    <SelectItem value={shift.shiftName} key={shift.shiftName}>
                      {shift.shiftName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* status */}
            <div className="space-y-2 ms-3">
              <Label>Status</Label>
              <select
                name="status"
                value={updateAttendance.status}
                disabled={updateAttendance.shift.shiftName === "Week Off"}
                onChange={(e) => {
                  if (updateAttendance.shift.shiftName !== "Week Off") {
                    setUpdateAttendance((prev) => ({
                      ...prev,
                      status: e.target.value,
                    }));
                  }
                }}
                className="flex h-10 w-full rounded-2xl border border-brand-n bg-brand-l/10 px-3 py-2 text-sm text-brand-d focus:border-brand-d focus:ring-2 focus:ring-brand-l"
                required
              >
                <option value="P">Present (P)</option>
                <option value="A">Absent (A)</option>
                <option value="HD">Half Day (HD)</option>
                <option value="OD">Out Duty (OD)</option>
                <option value="MIS">Mis Punch (MIS)</option>
                <option value="WO">Week Off (WO)</option>
                <option value="WO/W">Week Off Working (WO/W)</option>
                <option value="HO/W">Holiday Working (HO/W)</option>
              </select>
            </div>
          </div>
          {/* start and end time only if shift timing is special */}
          {updateAttendance.shift.shiftName === "Special Shift" && (
            <div className="grid grid-cols-2 gap-4 ">
              <div className="space-y-2">
                <div className="flex flex-row gap-2 justify-start ms-3 items-center">
                  <Clock4 size={20} />
                  <Label>Start Time</Label>
                </div>

                <Input
                  type="time"
                  name="shift.startTime"
                  onChange={(value) => {
                    setUpdateAttendance((prev) => ({
                      ...prev,
                      shift: { ...prev.shift, startTime: value.target.value },
                    }));
                  }}
                  className="rounded-2xl border border-brand-n bg-brand-l/10 text-brand-d focus:border-brand-d focus:ring-2 focus:ring-brand-l"
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex flex-row gap-2 justify-start ms-3 items-center">
                  <Clock4 size={20} />
                  <Label>End Time</Label>
                </div>
                <Input
                  type="time"
                  name="shift.endTime"
                  onChange={(value) => {
                    setUpdateAttendance((prev) => ({
                      ...prev,
                      shift: { ...prev.shift, endTime: value.target.value },
                    }));
                  }}
                  className="rounded-2xl border border-brand-n bg-brand-l/10 text-brand-d focus:border-brand-d focus:ring-2 focus:ring-brand-l"
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Reason</Label>
            <Input
              name="reason"
              value={updateAttendance.reason}
              onChange={handleChange}
              placeholder="Reason for regularization"
              className="border-brand-n bg-brand-l/10 text-brand-d"
              required
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end pt-4">
            <Button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-2xl border border-brand-d bg-brand-l/10 px-4 py-2 text-brand-d hover:bg-brand-l/20"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-brand-d px-4 py-2 text-white hover:bg-brand-n"
            >
              {loading ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
