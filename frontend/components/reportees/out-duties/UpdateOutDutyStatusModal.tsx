"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateOutDutyStatus } from "@/server/outDuty";
import toast from "react-hot-toast";

interface UpdateOutDutyStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  outDuty: any;
}

export function UpdateOutDutyStatusModal({
  isOpen,
  onClose,
  onSuccess,
  outDuty,
}: UpdateOutDutyStatusModalProps) {
  const [status, setStatus] = useState<"APPROVED" | "REJECTED">("APPROVED");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && outDuty) {
      setStatus(outDuty.out_duty_status === "APPROVED" ? "APPROVED" : "APPROVED");
      setRemarks(outDuty.remarks || "");
    }
  }, [isOpen, outDuty]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outDuty?._id) return;

    try {
      setLoading(true);
      const res = await updateOutDutyStatus(outDuty._id, {
        out_duty_status: status,
        remarks: remarks.trim() || "No remarks",
      });

      if (res?.success) {
        toast.success(res?.message || "Out duty status updated successfully");
        onSuccess();
        onClose();
      } else {
        toast.error(res?.message || "Failed to update out duty status");
      }
    } catch (error: any) {
      console.error("Failed to update status:", error);
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-gray-800">
            Update Out Duty Status
          </DialogTitle>
        </DialogHeader>

        {outDuty && (
          <div className="bg-gray-50 p-3 rounded-md border text-xs space-y-1 mb-2">
            <p><span className="font-semibold text-gray-700">Emp ID:</span> {outDuty.emp_id}</p>
            <p><span className="font-semibold text-gray-700">Reason:</span> {outDuty.reason}</p>
            <p><span className="font-semibold text-gray-700">Location:</span> {outDuty.locationDetails}</p>
            <p>
              <span className="font-semibold text-gray-700">Dates:</span>{" "}
              {new Date(outDuty.outDutyFrom).toLocaleDateString()} to{" "}
              {new Date(outDuty.outDutyTo).toLocaleDateString()} ({outDuty.noOfDays} days)
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Out Duty Status</Label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "APPROVED" | "REJECTED")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
              required
            >
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Remarks</Label>
            <Input
              type="text"
              placeholder="Enter remarks..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="h-9 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="h-9 text-xs bg-brand-d hover:bg-brand-n text-white"
            >
              {loading ? "Updating..." : "Update Status"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
