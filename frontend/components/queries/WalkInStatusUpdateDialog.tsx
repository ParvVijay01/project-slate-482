import React, { useState } from "react";
import toast from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";
import { CircleCheck, ClipboardEdit } from "lucide-react";
import { updateWalkInStatusRemark } from "@/server/sessions";
import { WalkInEnquiry } from "@/types/common";
import { WALK_IN_STATUS_OPTIONS } from "../constants/QueryConstants";

type Props = {
  enquiry: WalkInEnquiry;
  onUpdated?: () => void;
};

// Updates status + remark for a walk-in enquiry.
const WalkInStatusUpdateDialog: React.FC<Props> = ({ enquiry, onUpdated }) => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(enquiry.status);
  const [remark, setRemark] = useState(enquiry.remark ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!status) {
      toast.error("Please select a status");
      return;
    }

    try {
      setSaving(true);
      await updateWalkInStatusRemark(enquiry._id, { status, remark });
      toast.success("Status updated");
      setOpen(false);
      onUpdated?.();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Unable to update status");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setStatus(enquiry.status);
          setRemark(enquiry.remark ?? "");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-green-300 text-green-700 hover:bg-green-50 flex items-center gap-2"
        >
          <ClipboardEdit className="h-4 w-4" />
          Update Status
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-w-md">
        <DialogHeader>
          <DialogTitle>Update Status - {enquiry.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border rounded-md p-2 bg-white text-sm w-full border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
          >
            <option value="">Select status</option>
            {WALK_IN_STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <Textarea
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="Add remark (optional)"
            rows={3}
          />
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
          >
            <CircleCheck className="h-4 w-4" />
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WalkInStatusUpdateDialog;
