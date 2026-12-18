"use client";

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
import { createSelfLeave } from "@/server/reportees";
import { getEmployeeDetailsByEmpId } from "@/server/updateEmployee";
import toast from "react-hot-toast";

interface CreateLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  empId: string;
  userId: string;
}

export function CreateLeaveModal({
  isOpen,
  onClose,
  onSuccess,
  empId,
  userId,
}: CreateLeaveModalProps) {
  const [formData, setFormData] = useState({
    leaveFrom: "",
    leaveTo: "",
    reason: "",
    typeOfLeave: "CASUAL_LEAVE",
    chargeHandOverTo: "",
    leaveTiming: "FULL_DAY_LEAVE",
    leaveFlag: "PAID_LEAVE",
    numberOfDays: 1,
  });

  const [loading, setLoading] = useState(false);
  const [employeeDetails, setEmployeeDetails] = useState<any>(null);
  const [fetchingDetails, setFetchingDetails] = useState(false);

  useEffect(() => {
    if (isOpen && empId) {
      const fetchDetails = async () => {
        try {
          setFetchingDetails(true);
          const res = await getEmployeeDetailsByEmpId(empId);
          if (res?.success) {
            setEmployeeDetails(res.data);
          }
        } catch (error) {
          console.error("Failed to fetch employee details", error);
        } finally {
          setFetchingDetails(false);
        }
      };
      fetchDetails();
      
      // Reset form
      setFormData({
        leaveFrom: new Date().toISOString().split("T")[0],
        leaveTo: new Date().toISOString().split("T")[0],
        reason: "",
        typeOfLeave: "CASUAL_LEAVE",
        chargeHandOverTo: "",
        leaveTiming: "FULL_DAY_LEAVE",
        leaveFlag: "PAID_LEAVE",
        numberOfDays: 1,
      });
    }
  }, [isOpen, empId]);

  useEffect(() => {
    // Auto calculate number of days
    const calculateDays = () => {
      const { leaveFrom, leaveTo, leaveTiming } = formData;
      if (!leaveFrom || !leaveTo) return;

      if (leaveTiming === "FIRST_HALF_LEAVE" || leaveTiming === "SECOND_HALF_LEAVE") {
        setFormData((prev) => ({ ...prev, numberOfDays: 0.5 }));
        return;
      }

      const from = new Date(leaveFrom);
      const to = new Date(leaveTo);
      const diffTime = to.getTime() - from.getTime();
      
      if (diffTime < 0) {
        setFormData((prev) => ({ ...prev, numberOfDays: 0 }));
      } else {
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        setFormData((prev) => ({ ...prev, numberOfDays: diffDays }));
      }
    };

    calculateDays();
  }, [formData.leaveFrom, formData.leaveTo, formData.leaveTiming]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId) {
      toast.error("User ID not found in session.");
      return;
    }

    if (formData.numberOfDays <= 0) {
      toast.error("Number of days must be greater than 0");
      return;
    }

    // Validate balances if employee details exist
    if (employeeDetails) {
      if (formData.typeOfLeave === "WEEK_OFF_LEAVE") {
        if (formData.numberOfDays > (employeeDetails.availableWeekOff || 0)) {
          toast.error(`Insufficient week offs. Available: ${employeeDetails.availableWeekOff || 0}`);
          return;
        }
      } else if (formData.leaveFlag === "PAID_LEAVE") {
        if (formData.numberOfDays > (employeeDetails.leavesRemaining || 0)) {
          toast.error(`Insufficient paid leaves. Available: ${employeeDetails.leavesRemaining || 0}`);
          return;
        }
      }
    }

    try {
      setLoading(true);
      const payload = {
        user: userId,
        ...formData,
        leaveApplicationDate: new Date().toISOString().split("T")[0],
      };

      const res = await createSelfLeave(payload);
      if (res?.success) {
        toast.success("Leave application submitted successfully");
        onSuccess();
        onClose();
      } else {
        toast.error(res?.message || "Failed to submit leave");
      }
    } catch (error: any) {
      console.error("Leave creation error:", error);
      toast.error(error.response?.data?.message || "Failed to submit leave");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Apply for Leave</DialogTitle>
        </DialogHeader>

        {fetchingDetails ? (
          <div className="text-center py-4 text-sm text-gray-500">Checking leave balances...</div>
        ) : (
          <>
            {employeeDetails && (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4 flex justify-between text-sm">
                <div><span className="font-semibold text-blue-800">Paid Leaves:</span> {employeeDetails.leavesRemaining || 0}</div>
                <div><span className="font-semibold text-blue-800">Week Offs:</span> {employeeDetails.availableWeekOff || 0}</div>
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>From Date</Label>
                  <Input
                    type="date"
                    required
                    value={formData.leaveFrom}
                    onChange={(e) => setFormData({ ...formData, leaveFrom: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>To Date</Label>
                  <Input
                    type="date"
                    required
                    value={formData.leaveTo}
                    onChange={(e) => setFormData({ ...formData, leaveTo: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type of Leave</Label>
                  <select
                    required
                    value={formData.typeOfLeave}
                    onChange={(e) => setFormData({ ...formData, typeOfLeave: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="CASUAL_LEAVE">Casual Leave</option>
                    <option value="SICK_LEAVE">Sick Leave</option>
                    <option value="EMERGENCY_LEAVE">Emergency Leave</option>
                    <option value="EARNED_LEAVE">Earned Leave</option>
                    <option 
                      value="WEEK_OFF_LEAVE"
                      disabled={employeeDetails?.availableWeekOff === 0 || !employeeDetails?.availableWeekOff}
                    >
                      Week Off
                    </option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Leave Timing</Label>
                  <select
                    required
                    value={formData.leaveTiming}
                    onChange={(e) => setFormData({ ...formData, leaveTiming: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="FIRST_HALF_LEAVE">First Half</option>
                    <option value="SECOND_HALF_LEAVE">Second Half</option>
                    <option value="FULL_DAY_LEAVE">Full Day</option>
                    <option value="MULTI_DAY_LEAVE">Multi Day</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Leave Flag</Label>
                  <select
                    required
                    value={formData.leaveFlag}
                    onChange={(e) => setFormData({ ...formData, leaveFlag: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="PAID_LEAVE">Paid Leave</option>
                    <option value="UNPAID_LEAVE">Unpaid Leave</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Number of Days</Label>
                  <Input
                    type="number"
                    step="0.5"
                    required
                    min={0.5}
                    readOnly
                    className="bg-gray-50"
                    value={formData.numberOfDays}
                    onChange={(e) => setFormData({ ...formData, numberOfDays: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Reason</Label>
                <Input
                  required
                  placeholder="Reason for leave"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label>Charge Handover To</Label>
                <Input
                  required
                  placeholder="Name of person taking charge"
                  value={formData.chargeHandOverTo}
                  onChange={(e) => setFormData({ ...formData, chargeHandOverTo: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Submitting..." : "Submit Application"}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
