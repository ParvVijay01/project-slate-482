"use client";

import React, { useState, useEffect } from "react";
import { Edit, Save, X, Shirt, Phone, Users, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UpdateStudentF2Payload } from "@/types/update-student-f-1";
import { updateStudentMetaInfo } from "@/server/server";
import toast from "react-hot-toast";

interface UpdateStudentMetaInfoProps {
  initialData: UpdateStudentF2Payload;
  onUpdate?: (updatedData: UpdateStudentF2Payload) => void;
  onCancel?: () => void;
  isLoading?: boolean;
}

const UpdateStudentMetaInfo: React.FC<UpdateStudentMetaInfoProps> = ({
  initialData,
  onUpdate,
  onCancel,
  isLoading = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<UpdateStudentF2Payload>(initialData);
  const [hasChanges, setHasChanges] = useState(false);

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
    field: keyof UpdateStudentF2Payload,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!hasChanges) {
      setIsEditing(false);
      return;
    }

    try {
      // Create payload matching backend expectations
      const payload = {
        tShirtSize: formData.tShirtSize,
        howDidYouHearAboutUs: formData.howDidYouHearAboutUs,
        programmeName: formData.programmeName,
        emergencyContact: formData.emergencyContact,
      };

      // Call the API with student ID
      await updateStudentMetaInfo(initialData.studentId, payload);

      // Call parent component's onUpdate if provided
      if (onUpdate) {
        onUpdate(formData);
      }

      toast.success("Student meta information updated successfully!");
      setIsEditing(false);
      setHasChanges(false);
    } catch (error: any) {
      console.error("Error updating student meta info:", error);
      toast.error(
        error?.response?.data?.message || "Failed to update student information"
      );
    }
  };

  const handleCancel = () => {
    setFormData(initialData);
    setIsEditing(false);
    setHasChanges(false);
    if (onCancel) {
      onCancel();
    }
  };

  const fieldSections = [
    {
      title: "Personal Preferences",
      icon: <Shirt className="h-5 w-5" />,
      fields: [
        {
          key: "tShirtSize" as keyof UpdateStudentF2Payload,
          label: "T-Shirt Size",
          type: "select" as const,
          options: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"] as const,
        },
      ],
    },
    {
      title: "Program Information",
      icon: <BookOpen className="h-5 w-5" />,
      fields: [
        {
          key: "programmeName" as keyof UpdateStudentF2Payload,
          label: "Programme Name",
          type: "text",
        },
        {
          key: "howDidYouHearAboutUs" as keyof UpdateStudentF2Payload,
          label: "How Did You Hear About Us?",
          type: "text",
        },
      ],
    },
    {
      title: "Emergency Contact",
      icon: <Phone className="h-5 w-5" />,
      fields: [
        {
          key: "emergencyContact" as keyof UpdateStudentF2Payload,
          label: "Emergency Contact Number",
          type: "tel",
        },
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" id="meta-info">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Student Meta Information
          </h1>
          {/* <p className="text-gray-600 mt-1">Student ID: {formData.studentId}</p> */}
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
                          {formData[field.key] || "Not provided"}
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
                          {(field as any).options?.map((option: string) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
              <Users className="h-5 w-5 text-yellow-400" />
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

export default UpdateStudentMetaInfo;
