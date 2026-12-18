"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addMissPunch } from "@/server/reportees";
import toast from "react-hot-toast";

interface CreateMissPunchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  empId: string;
}

export function CreateMissPunchModal({
  isOpen,
  onClose,
  onSuccess,
  empId,
}: CreateMissPunchModalProps) {
  const [formData, setFormData] = useState({
    dateOfmisPunch: new Date().toISOString().split("T")[0],
    inTime: "09:00",
    outTime: "18:00",
    reason: "",
  });

  const [loading, setLoading] = useState(false);

  // Helper to convert "14:30" into { time: "14:30", meridiem: "PM" }
  const formatTimeData = (timeString: string) => {
    if (!timeString) return null;
    const hour = parseInt(timeString.split(":")[0], 10);
    const meridiem = hour >= 12 ? "PM" : "AM";
    return { time: timeString, meridiem };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!empId) {
      toast.error("Employee ID not found.");
      return;
    }

    try {
      setLoading(true);
      
      const payload = {
        emp_id: empId,
        dateOfApplication: new Date().toISOString().split("T")[0],
        dateOfmisPunch: formData.dateOfmisPunch,
        inTime: formatTimeData(formData.inTime),
        outTime: formatTimeData(formData.outTime),
        reason: formData.reason,
      };

      const res = await addMissPunch(payload);
      if (res?.success) {
        toast.success("Miss punch request submitted successfully");
        onSuccess();
        onClose();
        // Reset form
        setFormData({
          dateOfmisPunch: new Date().toISOString().split("T")[0],
          inTime: "09:00",
          outTime: "18:00",
          reason: "",
        });
      } else {
        toast.error(res?.message || "Failed to submit miss punch");
      }
    } catch (error: any) {
      console.error("Miss punch creation error:", error);
      toast.error(error.response?.data?.message || "Failed to submit miss punch");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Miss Punch Request</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Miss Punch Date</Label>
            <Input
              type="date"
              required
              value={formData.dateOfmisPunch}
              onChange={(e) => setFormData({ ...formData, dateOfmisPunch: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>In Time</Label>
              <Input
                type="time"
                required
                value={formData.inTime}
                onChange={(e) => setFormData({ ...formData, inTime: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Out Time</Label>
              <Input
                type="time"
                required
                value={formData.outTime}
                onChange={(e) => setFormData({ ...formData, outTime: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Reason</Label>
            <Input
              required
              placeholder="Reason for miss punch"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
