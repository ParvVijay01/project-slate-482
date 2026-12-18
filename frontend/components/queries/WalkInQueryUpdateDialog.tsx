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
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Edit3, CircleCheck } from "lucide-react";
import { updateWalkInEnquiryQuery } from "@/server/sessions";
import { WalkInEnquiry } from "@/types/common";
import {
  LEAD_TARGET_CLASS_OPTIONS,
  TARGET_CLASS_DISPLAY_LABELS,
} from "../constants/QueryConstants";

type Props = {
  enquiry: WalkInEnquiry;
  onUpdated?: () => void;
};

// Only the query field is editable/saved here - the rest are shown read-only for context.
const WalkInQueryUpdateDialog: React.FC<Props> = ({ enquiry, onUpdated }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: enquiry.name,
    mobileNumber: enquiry.mobileNumber,
    state: enquiry.state,
    city: enquiry.city,
    currentCoaching: enquiry.currentCoaching,
    targetClass: enquiry.targetClass,
    query: enquiry.query,
  });

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await updateWalkInEnquiryQuery(enquiry._id, form.query);
      toast.success("Query updated");
      setOpen(false);
      onUpdated?.();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Unable to update query");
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
          setForm({
            name: enquiry.name,
            mobileNumber: enquiry.mobileNumber,
            state: enquiry.state,
            city: enquiry.city,
            currentCoaching: enquiry.currentCoaching,
            targetClass: enquiry.targetClass,
            query: enquiry.query,
          });
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-blue-300 text-blue-600 hover:bg-blue-50 flex items-center gap-2"
        >
          <Edit3 className="h-4 w-4" />
          Update Query
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Update Query - {enquiry.name}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Name</label>
            <Input
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              disabled
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Mobile Number
            </label>
            <Input
              value={form.mobileNumber}
              onChange={(e) => handleChange("mobileNumber", e.target.value)}
              disabled
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">State</label>
            <Input
              value={form.state}
              onChange={(e) => handleChange("state", e.target.value)}
              disabled
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">City</label>
            <Input
              value={form.city}
              onChange={(e) => handleChange("city", e.target.value)}
              disabled
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Current Coaching
            </label>
            <Input
              value={form.currentCoaching}
              onChange={(e) => handleChange("currentCoaching", e.target.value)}
              disabled
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Target Class
            </label>
            <select
              value={form.targetClass}
              onChange={(e) => handleChange("targetClass", e.target.value)}
              disabled
              className="border rounded-md p-2 bg-white text-sm w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Select class</option>
              {LEAD_TARGET_CLASS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {TARGET_CLASS_DISPLAY_LABELS[option] ?? option}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-sm font-medium text-gray-700">Query</label>
            <Textarea
              value={form.query}
              onChange={(e) => handleChange("query", e.target.value)}
              rows={3}
            />
          </div>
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
            className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
          >
            <CircleCheck className="h-4 w-4" />
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WalkInQueryUpdateDialog;
