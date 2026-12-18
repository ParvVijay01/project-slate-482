import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { State, City } from "country-state-city";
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
import { UserPlus } from "lucide-react";
import { createLeadEnquiry } from "@/server/sessions";
import {
  // COUNSELOR_OPTIONS,
  LEAD_TARGET_CLASS_OPTIONS,
  TARGET_CLASS_DISPLAY_LABELS,
} from "../constants/QueryConstants";

type Props = {
  onCreated?: () => void;
  COUNSELOR_OPTIONS: string[];
};

const EMPTY_FORM = {
  mobileNumber: "",
  name: "",
  query: "",
  state: "",
  city: "",
  currentCoaching: "",
  targetClass: "",
  counselorName: "",
  howDidYouHearAboutUs: "",
};

const INDIA_STATES = State.getStatesOfCountry("IN");

const QuerySubmissionForm: React.FC<Props> = ({
  onCreated,
  COUNSELOR_OPTIONS,
}) => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [stateIsoCode, setStateIsoCode] = useState("");

  const cityOptions = useMemo(
    () => (stateIsoCode ? City.getCitiesOfState("IN", stateIsoCode) : []),
    [stateIsoCode],
  );

  const handleChange = (field: keyof typeof EMPTY_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleStateChange = (isoCode: string) => {
    const selected = INDIA_STATES.find((s) => s.isoCode === isoCode);
    setStateIsoCode(isoCode);
    setForm((prev) => ({ ...prev, state: selected?.name ?? "", city: "" }));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.mobileNumber || !form.targetClass) {
      toast.error("Name, mobile number and target class are required");
      return;
    }

    try {
      setSubmitting(true);
      await createLeadEnquiry(form);
      toast.success("Enquiry submitted successfully");
      setForm(EMPTY_FORM);
      setStateIsoCode("");
      setOpen(false);
      onCreated?.();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Unable to submit enquiry");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setForm(EMPTY_FORM);
          setStateIsoCode("");
        }
      }}
    >
      <DialogTrigger asChild>
        <Button className="bg-white hover:bg-gray-200 text-black font-bold flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          New Walk In Enquiry
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-2xl w-full max-h-[85vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>New Walk In Enquiry</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Name *</label>
            <Input
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="Student name"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Mobile Number *
            </label>
            <Input
              value={form.mobileNumber}
              onChange={(e) => handleChange("mobileNumber", e.target.value)}
              placeholder="10 digit mobile number"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">State</label>
            <select
              value={stateIsoCode}
              onChange={(e) => handleStateChange(e.target.value)}
              className="border rounded-md p-2 bg-white text-sm w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select state</option>
              {INDIA_STATES.map((option) => (
                <option key={option.isoCode} value={option.isoCode}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">City</label>
            <select
              value={form.city}
              onChange={(e) => handleChange("city", e.target.value)}
              disabled={!stateIsoCode}
              className="border rounded-md p-2 bg-white text-sm w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">
                {stateIsoCode ? "Select city" : "Select state first"}
              </option>
              {cityOptions.map((option) => (
                <option key={option.name} value={option.name}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Current Coaching
            </label>
            <Input
              value={form.currentCoaching}
              onChange={(e) => handleChange("currentCoaching", e.target.value)}
              placeholder="e.g. Self Study"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Target Class *
            </label>
            <select
              value={form.targetClass}
              onChange={(e) => handleChange("targetClass", e.target.value)}
              className="border rounded-md p-2 bg-white text-sm w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select class</option>
              {LEAD_TARGET_CLASS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {TARGET_CLASS_DISPLAY_LABELS[option] ?? option}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Counselor
            </label>
            <select
              value={form.counselorName}
              onChange={(e) => handleChange("counselorName", e.target.value)}
              className="border rounded-md p-2 bg-white text-sm w-full border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select counselor</option>
              {COUNSELOR_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              How did you hear about us
            </label>
            <Input
              value={form.howDidYouHearAboutUs}
              onChange={(e) =>
                handleChange("howDidYouHearAboutUs", e.target.value)
              }
              placeholder="e.g. Teacher, Instagram"
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-sm font-medium text-gray-700">Query</label>
            <Textarea
              value={form.query}
              onChange={(e) => handleChange("query", e.target.value)}
              placeholder="What does the student need?"
              rows={3}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="bg-brand-n hover:bg-brand-d text-white"
          >
            {submitting ? "Submitting..." : "Submit Enquiry"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuerySubmissionForm;
