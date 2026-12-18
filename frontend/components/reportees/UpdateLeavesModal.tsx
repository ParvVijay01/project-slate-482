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
import { updateLeavesAndWeekoffs } from "@/server/reportees";
import toast from "react-hot-toast";

interface UpdateLeavesModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportee: any;
  onSuccess: () => void;
}

export function UpdateLeavesModal({
  isOpen,
  onClose,
  reportee,
  onSuccess,
}: UpdateLeavesModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    totalLeaves: reportee?.totalLeaves?.toString() || "0",
    leavesTaken: reportee?.leavesTaken?.toString() || "0",
    availableWeekOff: reportee?.availableWeekOff?.toString() || "0",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportee) return;

    try {
      setLoading(true);
      await updateLeavesAndWeekoffs({
        ...formData,
        emp_id: reportee.emp_id,
      });
      toast.success("Leaves and Week Off details updated successfully");
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update leaves");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Update Leaves & WeekOff</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Total Leaves</label>
            <Input
              name="totalLeaves"
              type="number"
              value={formData.totalLeaves}
              onChange={handleChange}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Leaves Taken</label>
            <Input
              name="leavesTaken"
              type="number"
              value={formData.leavesTaken}
              onChange={handleChange}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Available WeekOff</label>
            <Input
              name="availableWeekOff"
              type="number"
              value={formData.availableWeekOff}
              onChange={handleChange}
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
