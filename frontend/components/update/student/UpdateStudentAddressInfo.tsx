"use client";

import React, { useState, useEffect } from "react";
import { Edit, Save, X, MapPin, Phone, Mail, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { UpdateAddressDetailsPayload } from "@/types/update-student-f-1";
import toast from "react-hot-toast";
import { updateStudentAddressInfo } from "@/server/update-students";

interface UpdateStudentAddressInfoProps {
  initialData: UpdateAddressDetailsPayload;
  // onUpdate?: (updatedData: UpdateAddressDetailsPayload) => void;
  // onCancel?: () => void;
  isLoading?: boolean;
}

const UpdateStudentAddressInfo: React.FC<UpdateStudentAddressInfoProps> = ({
  initialData,
  // onUpdate,
  // onCancel,
  isLoading = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] =
    useState<UpdateAddressDetailsPayload>(initialData);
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
    field: keyof UpdateAddressDetailsPayload,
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
    // if (onUpdate && hasChanges) {
    //   onUpdate(formData);
    // }

    if (!formData?.whatsAppNumber || formData?.currentAddress?.trim() === "") {
      toast.error("WhatsApp number or Current address is required.");
      return;
    }

    try {
      const response = await updateStudentAddressInfo(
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

  const fieldSections = [
    {
      title: "Location Details",
      icon: <MapPin className="h-5 w-5" />,
      fields: [
        {
          key: "state" as keyof UpdateAddressDetailsPayload,
          label: "State",
          type: "text",
        },
        {
          key: "city" as keyof UpdateAddressDetailsPayload,
          label: "City",
          type: "text",
        },
        {
          key: "pinCode" as keyof UpdateAddressDetailsPayload,
          label: "PIN Code",
          type: "text",
        },
      ],
    },
    {
      title: "Address Information",
      icon: <Home className="h-5 w-5" />,
      fields: [
        {
          key: "permanentAddress" as keyof UpdateAddressDetailsPayload,
          label: "Permanent Address",
          type: "textarea",
        },
        {
          key: "currentAddress" as keyof UpdateAddressDetailsPayload,
          label: "Current Address",
          type: "textarea",
        },
      ],
    },
    {
      title: "Contact Information",
      icon: <Phone className="h-5 w-5" />,
      fields: [
        {
          key: "mobileNumber" as keyof UpdateAddressDetailsPayload,
          label: "Mobile Number",
          type: "tel",
          required: true,
        },
        {
          key: "whatsAppNumber" as keyof UpdateAddressDetailsPayload,
          label: "WhatsApp Number",
          type: "tel",
          required: true,
        },
        {
          key: "email" as keyof UpdateAddressDetailsPayload,
          label: "Email Address",
          type: "email",
        },
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" id="address-contact">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Student Address & Contact Information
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
                  <div
                    key={field.key}
                    className={`space-y-2 ${
                      field.type === "textarea" ? "md:col-span-2" : ""
                    }`}
                  >
                    <Label htmlFor={field.key} className="text-sm font-medium">
                      {field.label}
                      {field.required && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                    </Label>

                    {!isEditing ? (
                      <div className="p-3 bg-gray-50 rounded-md min-h-[40px] flex items-center">
                        <span className="text-sm">
                          {formData[field.key] || "Not provided"}
                        </span>
                      </div>
                    ) : field.type === "textarea" ? (
                      <Textarea
                        id={field.key}
                        value={formData[field.key] || ""}
                        onChange={(e) =>
                          handleInputChange(field.key, e.target.value)
                        }
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                        className="w-full min-h-[80px]"
                        rows={3}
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
                        required={field.required}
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
              <Mail className="h-5 w-5 text-yellow-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-800">
                You have unsaved changes. Remember to save your updates.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Required Field Notice */}
      {isEditing && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Phone className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-800">
                <span className="font-medium">Note:</span> Mobile number is
                required and must be provided.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UpdateStudentAddressInfo;
