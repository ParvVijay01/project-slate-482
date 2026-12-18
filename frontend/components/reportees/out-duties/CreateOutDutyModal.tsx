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
import { Textarea } from "@/components/ui/textarea";
import { addOutDuty } from "@/server/outDuty";
import toast from "react-hot-toast";

interface CreateOutDutyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultEmpId: string;
}

export function CreateOutDutyModal({
  isOpen,
  onClose,
  onSuccess,
  defaultEmpId,
}: CreateOutDutyModalProps) {
  const today = new Date().toISOString().split("T")[0];

  const [formData, setFormData] = useState({
    emp_id: defaultEmpId || "",
    outDutyFrom: today,
    outDutyTo: today,
    reason: "",
    locationDetails: "",
    avanceAmountRequired: 0,
    avanceAmountRequirementReason: "",
  });

  const [loading, setLoading] = useState(false);

  // Sync defaultEmpId when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        emp_id: defaultEmpId || prev.emp_id,
        outDutyFrom: today,
        outDutyTo: today,
        reason: "",
        locationDetails: "",
        avanceAmountRequired: 0,
        avanceAmountRequirementReason: "",
      }));
    }
  }, [isOpen, defaultEmpId, today]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.emp_id.trim()) {
      toast.error("Employee ID is required");
      return;
    }

    if (!formData.reason.trim()) {
      toast.error("Reason is required");
      return;
    }

    if (!formData.locationDetails.trim()) {
      toast.error("Location details are required");
      return;
    }

    if (formData.avanceAmountRequired > 0 && !formData.avanceAmountRequirementReason.trim()) {
      toast.error("Advance amount requirement reason is required");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        emp_id: formData.emp_id.trim(),
        outDutyFrom: formData.outDutyFrom,
        outDutyTo: formData.outDutyTo,
        reason: formData.reason.trim(),
        locationDetails: formData.locationDetails.trim(),
        avanceAmountRequired: Number(formData.avanceAmountRequired) || 0,
        avanceAmountRequirementReason: formData.avanceAmountRequirementReason.trim() || "N/A",
      };

      const res = await addOutDuty(payload);
      if (res?.success) {
        toast.success(res?.message || "Out duty application submitted successfully");
        onSuccess();
        onClose();
      } else {
        toast.error(res?.message || "Failed to submit out duty application");
      }
    } catch (error: any) {
      console.error("Create out duty error:", error);
      toast.error(error.response?.data?.message || "Failed to submit out duty application");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-gray-800">
            Apply For Out Duty
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Employee ID</Label>
            <Input
              type="text"
              required
              placeholder="e.g. cwn072"
              value={formData.emp_id}
              onChange={(e) => setFormData({ ...formData, emp_id: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700">Out Duty From</Label>
              <Input
                type="date"
                required
                value={formData.outDutyFrom}
                onChange={(e) => setFormData({ ...formData, outDutyFrom: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-gray-700">Out Duty To</Label>
              <Input
                type="date"
                required
                value={formData.outDutyTo}
                onChange={(e) => setFormData({ ...formData, outDutyTo: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Reason</Label>
            <Textarea
              required
              rows={2}
              placeholder="Reason for out duty..."
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Location Details</Label>
            <Input
              type="text"
              required
              placeholder="e.g. Jaipur Branch / Client Site"
              value={formData.locationDetails}
              onChange={(e) => setFormData({ ...formData, locationDetails: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">Advance Amount Required (₹)</Label>
            <Input
              type="number"
              min={0}
              required
              placeholder="0"
              value={formData.avanceAmountRequired}
              onChange={(e) =>
                setFormData({ ...formData, avanceAmountRequired: Number(e.target.value) })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">
              Advance Requirement Reason
            </Label>
            <Input
              type="text"
              placeholder="Reason for advance amount"
              value={formData.avanceAmountRequirementReason}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  avanceAmountRequirementReason: e.target.value,
                })
              }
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
              {loading ? "Submitting..." : "Submit Application"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
