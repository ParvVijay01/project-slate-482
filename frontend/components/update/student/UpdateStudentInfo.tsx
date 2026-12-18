"use client";

import React, { useState, useEffect } from "react";
import {
  Edit,
  Save,
  X,
  User,
  School,
  Calendar,
  Users,
  CalendarIcon,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UpdateStudentF1Payload } from "@/types/update-student-f-1";
import { cn } from "@/lib/utils";
import { updateStudentInfo } from "@/server/update-students";
import toast from "react-hot-toast";

interface UpdateStudentInfoProps {
  initialData: UpdateStudentF1Payload;

  // onUpdate?: (updatedData: UpdateStudentF1Payload) => void;
  // onCancel?: () => void;
  rollNumber: string;
  isLoading?: boolean;
}

const UpdateStudentInfo: React.FC<UpdateStudentInfoProps> = ({
  initialData,
  // onUpdate,
  // onCancel,
  rollNumber,
  isLoading = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<UpdateStudentF1Payload>(initialData);
  const [hasChanges, setHasChanges] = useState(false);

  // console.log("initial data---> ", initialData)

  // Reset form data when initialData changes
  useEffect(() => {
    setFormData(initialData);
    setHasChanges(false);
  }, [initialData]);

  // Check for changes
  useEffect(() => {
    const hasDataChanged =
      JSON.stringify(formData) !== JSON.stringify(initialData);
    setHasChanges(hasDataChanged);
  }, [formData, initialData]);

  const handleInputChange = (
    field: keyof UpdateStudentF1Payload,
    value: string | Date
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value instanceof Date ? value.toISOString() : value,
    }));
  };

  const handleDateChange = (
    field: keyof UpdateStudentF1Payload,
    date: Date | undefined
  ) => {
    if (date) {
      setFormData((prev) => ({
        ...prev,
        [field]: date.toISOString(),
      }));
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = async () => {
    // if (onUpdate && hasChanges) {
    //   onUpdate(formData);
    // }
    try {
      const response = await updateStudentInfo(initialData.studentId, formData);
      // console.log("id and formdata --->", response);
      toast.success("Student information updated successfully");
    } catch (error) {
      console.log(error);
      toast.error("Erros in updating student information");
    } finally {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setFormData(initialData);
    setIsEditing(false);
    setHasChanges(false);
    // if (onCancel) {
    //   onCancel();
    // }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      return date.toISOString().split("T")[0];
    } catch {
      return dateString;
    }
  };

  const formatDisplayDate = (dateString?: string) => {
    if (!dateString) return "Not provided";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-GB");
    } catch {
      return dateString;
    }
  };

  const fieldSections = [
    {
      title: "Personal Information",
      icon: <User className="h-5 w-5" />,
      fields: [
        {
          key: "name" as keyof UpdateStudentF1Payload,
          label: "Full Name",
          type: "text",
        },
        {
          key: "DOB" as keyof UpdateStudentF1Payload,
          label: "Date of Birth",
          type: "date",
        },
        {
          key: "gender" as keyof UpdateStudentF1Payload,
          label: "Gender",
          type: "select",
          options: ["Male", "Female", "Other"],
        },
        {
          key: "category" as keyof UpdateStudentF1Payload,
          label: "Category",
          type: "select",
          options: ["General", "OBC", "SC", "ST", "Other"],
        },
      ],
    },
    {
      title: "Academic Information",
      icon: <School className="h-5 w-5" />,
      fields: [
        {
          key: "class" as keyof UpdateStudentF1Payload,
          label: "Class",
          type: "text",
        },
        {
          key: "previousSchoolName" as keyof UpdateStudentF1Payload,
          label: "Previous School Name",
          type: "text",
        },
        {
          key: "medium" as keyof UpdateStudentF1Payload,
          label: "Medium of Instruction",
          type: "text",
        },
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" id="basic-info">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Student Information
          </h1>
          <p className="text-gray-600 mt-1">
            Student Roll Number: {rollNumber}
          </p>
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

                    {!isEditing ? (
                      <div className="p-3 bg-gray-50 rounded-md min-h-[40px] flex items-center">
                        <span className="text-sm">
                          {field.type === "date"
                            ? formatDisplayDate(formData[field.key])
                            : formData[field.key] || "Not provided"}
                        </span>
                      </div>
                    ) : field.type === "select" ? (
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
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : field.type === "date" ? (
                      <Input
                        id={field.key}
                        type="date"
                        value={formatDate(formData[field.key])}
                        onChange={(e) =>
                          handleInputChange(field.key, e.target.value)
                        }
                        className="w-full"
                      />
                    ) : (
                      <Input
                        id={field.key}
                        type={field.type}
                        value={formData[field.key] || ""}
                        onChange={(e) =>
                          handleInputChange(field.key, e.target.value)
                        }
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        className="w-full"
                      />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Changes Indicator */}
      {isEditing && hasChanges && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Calendar className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-800">
                You have unsaved changes. Remember to save your updates.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpdateStudentInfo;
