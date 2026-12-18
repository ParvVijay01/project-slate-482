"use client";

import React, { useState, useEffect } from "react";
import {
  Edit,
  Save,
  X,
  User,
  Briefcase,
  Phone,
  Mail,
  Users2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import toast from "react-hot-toast";
import { updateStudentParentInfo } from "@/server/update-students";

interface UpdateParentInfo {
  studentId: string;
  occupation?: string;
  fatherName?: string;
  motherName?: string;
  parentContact?: string;

  parentWhatsapp?: string;
  email?: string;
}

interface UpdateParentInfoProps {
  initialData: UpdateParentInfo;
  // onUpdate?: (updatedData: UpdateParentInfo) => void;
  // onCancel?: () => void;
  isLoading?: boolean;
}

const UpdateParentInfo: React.FC<UpdateParentInfoProps> = ({
  initialData,
  // onUpdate,
  // onCancel,
  isLoading = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<UpdateParentInfo>(initialData);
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

  const handleInputChange = (field: keyof UpdateParentInfo, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = async () => {
    // if (onUpdate && hasChanges) {
    //   onUpdate(formData);
    // }
    if (formData.parentContact?.trim() === "") {
      toast.error("Parent contact number is required.");
      return;
    } else if (formData.parentWhatsapp?.trim() === "") {
      toast.error("Parent WhatsApp number is required.");
      return;
    }

    try {
      const response = await updateStudentParentInfo(
        initialData.studentId,
        formData
      );
      // console.log("id and formdata --->", response)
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

  interface FieldDefinition {
    key: keyof UpdateParentInfo;
    label: string;
    type: string;
    description?: string;
  }

  const fieldSections: {
    title: string;
    icon: React.ReactNode;
    fields: FieldDefinition[];
  }[] = [
    {
      title: "Parent Names",
      icon: <Users2 className="h-5 w-5" />,
      fields: [
        {
          key: "fatherName" as keyof UpdateParentInfo,
          label: "Father's Name",
          type: "text",
          description: "Full name of the father",
        },
        {
          key: "motherName" as keyof UpdateParentInfo,
          label: "Mother's Name",
          type: "text",
          description: "Full name of the mother",
        },
      ],
    },
    {
      title: "Professional Information",
      icon: <Briefcase className="h-5 w-5" />,
      fields: [
        {
          key: "occupation" as keyof UpdateParentInfo,
          label: "Occupation",
          type: "text",
          description: "Primary occupation of parent/guardian",
        },
      ],
    },
    {
      title: "Contact Information",
      icon: <Phone className="h-5 w-5" />,
      fields: [
        {
          key: "parentContact" as keyof UpdateParentInfo,
          label: "Parent Contact Number",
          type: "tel",
          description: "Primary contact number for parents",
        },

        {
          key: "parentWhatsapp" as keyof UpdateParentInfo,
          label: "Parent WhatsApp Number",
          type: "tel",
          description: "Primary WhatsApp number for parents",
        },
        {
          key: "email" as keyof UpdateParentInfo,
          label: "Email Address",
          type: "email",
          description: "Parent's email address for communication",
        },
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" id="parent-info">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Parent Information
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

      {/* Parent Overview Card */}
      {!isEditing &&
        (formData.fatherName || formData.motherName || formData.occupation) && (
          <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-purple-100 rounded-full">
                    <Users2 className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Family Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      {formData.fatherName && (
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">
                            Father: {formData.fatherName}
                          </span>
                        </div>
                      )}
                      {formData.motherName && (
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">
                            Mother: {formData.motherName}
                          </span>
                        </div>
                      )}
                      {formData.occupation && (
                        <div className="flex items-center space-x-2">
                          <Briefcase className="h-4 w-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">
                            Occupation: {formData.occupation}
                          </span>
                        </div>
                      )}
                      {formData.parentContact && (
                        <div className="flex items-center space-x-2">
                          <Phone className="h-4 w-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">
                            Contact: {formData.parentContact}
                          </span>
                        </div>
                      )}
                    </div>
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
                  <div
                    key={field.key}
                    className={`space-y-2 ${
                      section.fields.length === 1 ? "md:col-span-2" : ""
                    }`}
                  >
                    <Label htmlFor={field.key} className="text-sm font-medium">
                      {field.label}
                    </Label>
                    {field.description && (
                      <p className="text-xs text-gray-500 mb-2">
                        {field.description}
                      </p>
                    )}

                    {!isEditing ? (
                      <div className="p-3 bg-gray-50 rounded-md min-h-[40px] flex items-center">
                        <span className="text-sm">
                          {formData[field.key] || "Not provided"}
                        </span>
                      </div>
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
              <Edit className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-800">
                You have unsaved changes. Remember to save your updates.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Notice */}
      {isEditing && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Mail className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-800">
                <span className="font-medium">Privacy Note:</span> Parent
                information is kept confidential and used only for educational
                and emergency purposes.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpdateParentInfo;
