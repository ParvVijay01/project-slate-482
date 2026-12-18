"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Edit,
  Save,
  X,
  Users,
  Activity,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UpdateBatchAndStatusType } from "@/types/update-student-f-1";
import { updateStudentStatus } from "@/server/update-students";
import toast from "react-hot-toast";
// import AdmissionCancelForm from "./AdmissionCancelForm";
import { Batch, PhaseAndBatch, PhaseDates, Phases } from "@/types/Batch";
import { useAppSelector } from "@/components/redux/hooks";
// import { SelectLabel } from "@radix-ui/react-select";
// import { ref } from "node:process";

interface RefundType {
  studentId: string;
  rollNumber: number;
  refundAmount: number;
  reason: string;
}

interface UpdateBatchAndStatusTypeProps {
  initialData: UpdateBatchAndStatusType;
  // batchOptions: string[];
  course: string;
  isLoading?: boolean;
  rollNumber: number;
  refundAmount?: number;
  reason?: string;
}

const UpdateBatchAndStatus: React.FC<UpdateBatchAndStatusTypeProps> = ({
  initialData,
  rollNumber,
  refundAmount,
  reason,
  // batchOptions,
  isLoading = false,
  course,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] =
    useState<UpdateBatchAndStatusType>(initialData);
  const [hasChanges, setHasChanges] = useState(false);

  const [batchOptions, setBatchOptions] = useState<string[]>([]); // nurture and enthuse
  const [batchOptionsAchiever, setBatchOptionsAchiever] = useState<
    PhaseAndBatch[]
  >([]); // nurture and enthuse

  // fetch batches from redux
  const BATCHES = useAppSelector((state) => state.batches);

  console.log(BATCHES);

  const fetchBatches = useCallback(() => {
    const nurtureEnthuseBatches: string[] = [];
    if (course === "nurture" || course === "enthuse") {
      BATCHES.filter((batch: Batch) =>
        course === "nurture"
          ? batch.name.toLowerCase().includes("mnp")
          : batch.name.toLowerCase().includes("mep"),
      ).map((batch: Batch) => {
        nurtureEnthuseBatches.push(batch.name);
      });
      setBatchOptions([...nurtureEnthuseBatches]);
    } else if (course === "achiever") {
      const phaseMap: { [key: string]: Batch[] } = {};
      BATCHES.filter((batch: Batch) => batch.name.toLowerCase().includes("maz"))
        .sort((a: Batch, b: Batch) => (a?.priority || 0) - (b?.priority || 0))
        .forEach((b: Batch) => {
          const name = b.name.split("-")[0].trim(); // Assuming phase is the first part of the batch name
          const PHASE = Phases[name.charAt(name.length - 1).toLowerCase()]; // Extract phase (last character)

          if (phaseMap[PHASE]) {
            phaseMap[PHASE].push(b);
          } else {
            phaseMap[PHASE] = [b];
          }
        });

      const achieverOptions = Object.keys(phaseMap).map((phase) => ({
        phase,
        batches: phaseMap[phase],
      }));

      setBatchOptionsAchiever(achieverOptions);
    } else {
      setBatchOptions([]);
      setBatchOptionsAchiever([]);
    }
  }, []);

  // fetchBatches();
  useEffect(() => {
    fetchBatches();
  }, [course, BATCHES]);
  console.log(batchOptions);
  console.log(batchOptionsAchiever);

  const [originalStatus] = useState(initialData.status);

  const [refundData, setRefundData] = useState<RefundType>({
    studentId: initialData.studentId,
    rollNumber,
    refundAmount: refundAmount || 0,
    reason: reason || "",
  });

  const [showRefundForm, setShowRefundForm] = useState(
    initialData.status === "REFUND",
  );
  const [showCancelForm, setShowCancelForm] = useState(
    initialData.status === "ADMISSION_CANCELLED",
  );

  // Check for changes
  useEffect(() => {
    const hasDataChanged =
      JSON.stringify(formData) !== JSON.stringify(initialData);
    setHasChanges(hasDataChanged);
  }, [formData, initialData]);

  // Handle batch/status input change
  const handleInputChange = (
    field: keyof UpdateBatchAndStatusType,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    setShowRefundForm(value === "REFUND");
    setShowCancelForm(value === "ADMISSION_CANCELLED");
  };

  const handleRefundInputChange = (
    field: keyof RefundType,
    value: string | number,
  ) => {
    setRefundData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Save normal status/batch changes
  const handleSave = async () => {
    try {
      if (!hasChanges) {
        setIsEditing(false);
        return;
      }

      const payload = {
        rollNumber,
        batch: formData.batch,
        status: formData.status,
        refundAmount: refundData.refundAmount,
        reason: refundData.reason,
      };
      // console.log(refundData);

      // return;
      await updateStudentStatus(payload);

      toast.success("Student status updated successfully");
      setIsEditing(false);
    } catch (error) {
      console.error(error);
      toast.error("Error updating student status");
    }
  };

  // Cancel refund or admission-cancel forms
  const handleCancelForm = () => {
    setFormData((prev) => ({
      ...prev,
      status: originalStatus,
    }));
    setShowRefundForm(false);
    setShowCancelForm(false);
  };

  const handleRefundSubmit = async () => {
    try {
      const payload = {
        rollNumber: refundData.rollNumber,
        batch: formData.batch,
      };

      await updateStudentStatus(payload);
      toast.success("Refund request submitted successfully");

      setFormData((prev) => ({ ...prev, status: "REFUND" }));
      setShowRefundForm(false);
      setIsEditing(false);
    } catch (error) {
      console.error(error);
      toast.error("Error submitting refund request");
    }
  };

  const handleEdit = () => setIsEditing(true);
  const handleCancel = () => {
    setFormData(initialData);
    setIsEditing(false);
    setHasChanges(false);
  };

  const getStatusColor = (status?: string) => {
    switch (status?.toUpperCase()) {
      case "ACTIVE":
        return "text-green-700 bg-green-100 border-green-200";
      case "REFUND":
        return "text-orange-700 bg-orange-100 border-orange-200";
      case "ADMISSION_CANCELLED":
        return "text-red-700 bg-red-100 border-red-200";
      default:
        return "text-gray-700 bg-gray-100 border-gray-200";
    }
  };

  const fieldSections = [
    {
      title: "Batch Assignment",
      icon: <Users className="h-5 w-5" />,
      fields: [
        {
          key: "batch" as keyof UpdateBatchAndStatusType,
          label: "Batch",
          type: "select",
          options: batchOptions,
          description: "Student's assigned batch or group",
        },
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" id="batch-status">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Batch & Status Management
          </h1>
        </div>
        <div className="flex space-x-2">
          {!isEditing ? (
            <Button
              onClick={handleEdit}
              className="flex items-center space-x-2"
            >
              <Edit className="h-4 w-4" />
              <span>Edit</span>
            </Button>
          ) : (
            <div className="flex space-x-2">
              <Button
                onClick={handleSave}
                disabled={!hasChanges || isLoading}
                className="flex items-center space-x-2"
              >
                <Save className="h-4 w-4" />
                <span>{isLoading ? "Saving..." : "Save"}</span>
              </Button>
              <Button
                variant="outline"
                onClick={handleCancel}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Current Status Card */}
      {!isEditing && (formData.batch || formData.status) && (
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-2 bg-blue-100 rounded-full">
                <CheckCircle2 className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  Current Assignment
                </h3>
                <div className="flex items-center space-x-4 mt-2">
                  {formData.batch && (
                    <div className="flex items-center space-x-2">
                      <Users className="h-4 w-4 text-gray-500" />
                      <span className="text-sm font-medium text-gray-700">
                        Batch: {formData.batch}
                      </span>
                    </div>
                  )}
                  {formData.status && (
                    <div className="flex items-center space-x-2">
                      <Activity className="h-4 w-4 text-gray-500" />
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                          formData.status,
                        )}`}
                      >
                        {formData.status}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Form Sections */}
      <div className="space-y-6">
        {fieldSections.map((section) => (
          <Card key={section.title}>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 text-lg">
                {section.icon}
                <span>{section.title}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {section.fields.map((field) => (
                  <div key={field.key} className="space-y-2">
                    <Label htmlFor={field.key} className="text-sm font-medium">
                      {field.label}
                    </Label>
                    {field.description && (
                      <p className="text-xs text-gray-500 mb-2">
                        {field.description}
                      </p>
                    )}

                    {!isEditing || field.key === "status" ? (
                      <div className="p-3 bg-gray-50 rounded-md min-h-[40px] flex items-center">
                        <span className="text-sm">
                          {field.key === "status" && formData[field.key] ? (
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                                formData[field.key],
                              )}`}
                            >
                              {formData[field.key]}
                            </span>
                          ) : (
                            formData[field.key] || "Not assigned"
                          )}
                        </span>
                      </div>
                    ) : ["nurture", "enthuse"].includes(course) ? (
                      <Select
                        value={formData[field.key] || ""}
                        onValueChange={(value) =>
                          handleInputChange(field.key, value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={`Select ${field.label.toLowerCase()}`}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {field.options?.map((option) => (
                            <SelectItem key={option} value={option}>
                              <div className="flex items-center space-x-2">
                                <span>{option}</span>
                                {field.key === "status" && (
                                  <span
                                    className={`px-1 py-0.5 rounded text-xs ${getStatusColor(
                                      option,
                                    )}`}
                                  >
                                    ●
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      // <>
                      <Select
                        value={formData[field.key] || ""}
                        onValueChange={(value) =>
                          handleInputChange(field.key, value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={`Select ${field.label.toLowerCase()}`}
                          />
                        </SelectTrigger>
                        {/* <Select */}
                        <SelectContent>
                          {batchOptionsAchiever.map((option) => (
                            <SelectGroup key={`${option.phase}`}>
                              <SelectLabel className="w-full bg-brand-n text-white font-bold">{`PHASE ${option.phase.toUpperCase()} | ${PhaseDates[option.phase]} `}</SelectLabel>
                              {option.batches.map((batch) => (
                                <SelectItem key={batch.name} value={batch.name}>
                                  <span className="text-sm flex items-center space-x-2">
                                    <span className="font-bold">
                                      {batch?.name?.toUpperCase() || "N/A"}
                                    </span>

                                    <span
                                      className={`px-2 py-1 rounded text-xs font-medium ${batch?.gender?.toUpperCase() === "MALE" ? "text-blue-700 bg-blue-100 border-blue-200" : batch?.gender?.toUpperCase() === "FEMALE" ? "text-green-700 bg-green-100 border-green-200" : "text-gray-700 bg-gray-100 border-gray-200"}`}
                                    >
                                      {batch?.gender?.toUpperCase()}
                                    </span>
                                    <span
                                      className={`px-2 py-1 rounded text-xs font-medium ${batch?.medium === "ENGLISH" ? "text-blue-700 bg-blue-100 border-blue-200" : batch?.medium === "HINDI" ? "text-green-700 bg-green-100 border-green-200" : "text-gray-700 bg-gray-100 border-gray-200"}`}
                                    >
                                      {batch?.medium?.toUpperCase()}
                                    </span>
                                    <span
                                      className={`${batch?.timing?.toUpperCase() === "MORNING" ? "bg-blue-400" : "bg-orange-400"} ${batch?.isAdmissionOpen ? "border-green-200" : "border-red-200"} border rounded-md px-2 py-1`}
                                    >
                                      {batch?.timing?.toUpperCase()}
                                    </span>
                                    <span
                                      className={`px-2 py-1 rounded text-xs font-medium ${batch?.isAdmissionOpen ? "text-green-700 bg-green-100 border-green-200" : "text-red-700 bg-red-100 border-red-200"}`}
                                    >
                                      {batch?.isAdmissionOpen
                                        ? "OPEN"
                                        : "CLOSED"}
                                    </span>
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          ))}
                        </SelectContent>
                      </Select>
                      // </>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {isEditing && hasChanges && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex items-center">
            <Clock className="h-5 w-5 text-yellow-400" />
            <div className="ml-3 text-sm text-yellow-800">
              You have unsaved changes. Remember to save your updates.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpdateBatchAndStatus;
