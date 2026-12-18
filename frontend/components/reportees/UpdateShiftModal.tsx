"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateShiftStart, updateShift } from "@/server/reportees";
import toast from "react-hot-toast";

interface UpdateShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportee: any;
  onSuccess: () => void;
  shiftId?: string;
  existingShifts?: any[];
  existingShiftsEmpId?: string;
  maxUpcoming?: number;
  reportees?: any[];
  selfEmpId?: string;
}

const toDateInputValue = (value?: string) =>
  value ? new Date(value).toISOString().split("T")[0] : "";

const getTomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};

const rangesOverlap = (
  startA: string,
  endA: string,
  startB?: string,
  endB?: string,
) => {
  if (!startB || !endB) return false;
  return (
    new Date(startA).getTime() <= new Date(endB).getTime() &&
    new Date(startB).getTime() <= new Date(endA).getTime()
  );
};

export function UpdateShiftModal({
  isOpen,
  onClose,
  reportee,
  onSuccess,
  shiftId,
  existingShifts = [],
  existingShiftsEmpId,
  maxUpcoming = 7,
  reportees = [],
  selfEmpId,
}: UpdateShiftModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(
    reportee?.emp_id ||
      reportees.filter((r) => r.emp_id !== selfEmpId)[0]?.emp_id ||
      "",
  );
  const [formData, setFormData] = useState({
    shiftTiming: reportee?.shiftDetails?.shiftTiming || "NS",
    shiftStart: reportee?.shiftDetails?.shiftStart || "09:00",
    shiftEnd: reportee?.shiftDetails?.shiftEnd || "18:00",
    startDate:
      toDateInputValue(reportee?.shiftDetails?.startDate) || getTomorrow(),
    endDate: toDateInputValue(reportee?.shiftDetails?.endDate) || getTomorrow(),
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftId && !selectedEmpId) {
      toast.error("Please select an employee");
      return;
    }
    if (shiftId && !reportee) return;

    if (!shiftId && formData.startDate < getTomorrow()) {
      toast.error(
        "Today's shift date range cannot be selected for an upcoming shift",
      );
      return;
    }

    // Only validate against fetched shifts when they belong to the selected employee
    if (!shiftId && selectedEmpId === existingShiftsEmpId) {
      if (existingShifts.length >= maxUpcoming) {
        toast.error(`You can only have up to ${maxUpcoming} upcoming shifts`);
        return;
      }

      const overlapping = existingShifts.some((shift) =>
        rangesOverlap(
          formData.startDate,
          formData.endDate,
          toDateInputValue(shift.shiftDetails?.startDate),
          toDateInputValue(shift.shiftDetails?.endDate),
        ),
      );
      if (overlapping) {
        toast.error("Selected dates overlap with an existing upcoming shift");
        return;
      }
    }

    try {
      setLoading(true);
      if (shiftId) {
        await updateShift({
          shiftTiming: formData.shiftTiming,
          shiftStart: formData.shiftStart,
          shiftEnd: formData.shiftEnd,
          shift_id: shiftId,
        });
      } else {
        await updateShiftStart({
          ...formData,
          emp_id: selectedEmpId,
        });
      }
      toast.success("Shift updated successfully");
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update shift");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{shiftId ? "Update Shift" : "Create Shift"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          {!shiftId && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Employee</label>
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="" disabled>
                  Select an employee
                </option>
                {reportees
                  .filter((r) => r.emp_id !== selfEmpId)
                  .map((r) => (
                    <option key={r._id || r.emp_id} value={r.emp_id}>
                      {r.username} ({r.emp_id})
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium">Shift Timing (Type)</label>
            <select
              name="shiftTiming"
              value={formData.shiftTiming}
              onChange={handleChange}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              required
            >
              <option value="NS">Normal Shift (NS)</option>
              <option value="GS">General Shift (GS)</option>
              <option value="MS">Morning Shift (MS)</option>
              <option value="ES">Evening Shift (ES)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Shift Start (24-hr)</label>
              <Input
                name="shiftStart"
                type="time"
                step={60}
                value={formData.shiftStart}
                onChange={handleChange}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Shift End (24-hr)</label>
              <Input
                name="shiftEnd"
                type="time"
                step={60}
                value={formData.shiftEnd}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          {!shiftId && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Start Date</label>
                <Input
                  name="startDate"
                  type="date"
                  min={getTomorrow()}
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">End Date</label>
                <Input
                  name="endDate"
                  type="date"
                  min={formData.startDate}
                  value={formData.endDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : shiftId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
