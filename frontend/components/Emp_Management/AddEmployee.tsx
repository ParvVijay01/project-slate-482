"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  UserRoundPlus,
  X,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import { toast } from "react-hot-toast";
import {
  createEmployee,
  uploadDocImage,
  getUsersForReportingManager,
} from "@/server/user";
import { uploadStudentImageFile } from "@/server/server";
import {
  EmployeeFormData,
  DocImage,
  Manager,
  INITIAL_FORM_DATA,
} from "./emp-types";

// Section components
import { BasicInfoSection } from "./BasicInfoSection";
import { ShiftDetailsSection } from "./ShiftDetailsSection";
import { LeaveDetailsSection } from "./LeaveDetailsSection";
import { ProfileImageSection } from "./ProfileImageSection";
import { DocumentsSection } from "./DocumentsSection";
import { BankDetailsSection } from "./BankDetailsSection";

export default function AddEmployee() {
  const [formData, setFormData] = useState<EmployeeFormData>(INITIAL_FORM_DATA);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Profile image state
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [isUploadingProfile, setIsUploadingProfile] = useState(false);
  const [uploadedProfileImage, setUploadedProfileImage] = useState<{
    public_id: string;
    url: string;
  } | null>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);

  // Document images state
  const [docImages, setDocImages] = useState<DocImage[]>([]);
  const [isUploadingDoc, setIsUploadingDoc] = useState<number | null>(null);
  const docInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Reporting managers
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);

  // Section collapse state
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    shift: true,
    leaves: true,
    profile: true,
    documents: true,
    bank: true,
  });

  useEffect(() => {
    fetchManagers();
  }, []);

  // ==================== DATA FETCHING ====================
  const fetchManagers = async () => {
    setLoadingManagers(true);
    try {
      const res = await getUsersForReportingManager();
      setManagers(res?.data || []);
    } catch (err) {
      console.error("Error fetching managers:", err);
    } finally {
      setLoadingManagers(false);
    }
  };

  // ==================== FORM HANDLERS ====================
  const toggleSection = (section: string) => {
    setExpandedSections((prev: any) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "workingHours" ||
        name === "totalLeaves" ||
        name === "leavesTaken" ||
        name === "availableWeekOff"
          ? Number(value)
          : value,
    }));
  };

  // ==================== PROFILE IMAGE ====================
  const handleProfileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileImage(file);
    setProfilePreview(URL.createObjectURL(file));
    setUploadedProfileImage(null);
  };

  const handleProfileUpload = async () => {
    if (!profileImage) return;
    setIsUploadingProfile(true);
    try {
      const res = await uploadStudentImageFile(profileImage);
      setUploadedProfileImage({
        public_id: res.data?.public_id || res.public_id,
        url: res.data?.url || res.url,
      });
      toast.success("Profile image uploaded!");
    } catch (err) {
      toast.error("Failed to upload profile image");
      console.error(err);
    } finally {
      setIsUploadingProfile(false);
    }
  };

  const removeProfile = () => {
    setProfileImage(null);
    setProfilePreview("");
    setUploadedProfileImage(null);
    if (profileInputRef.current) profileInputRef.current.value = "";
  };

  // ==================== DOCUMENT IMAGES ====================
  const addDocSlot = () => {
    if (docImages.length >= 4) {
      toast.error("Maximum 4 documents allowed");
      return;
    }
    setDocImages((prev) => [
      ...prev,
      {
        file: null,
        preview: "",
        name_in_doc: "",
        doc_type: "",
        uploaded: false,
        public_id: "",
        url: "",
      },
    ]);
  };

  const removeDocSlot = (index: number) => {
    setDocImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDocFileSelect = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocImages((prev) =>
      prev.map((doc, i) =>
        i === index
          ? {
              ...doc,
              file,
              preview: URL.createObjectURL(file),
              uploaded: false,
              public_id: "",
              url: "",
            }
          : doc
      )
    );
  };

  const handleDocFieldChange = (
    index: number,
    field: string,
    value: string
  ) => {
    setDocImages((prev) =>
      prev.map((doc, i) => (i === index ? { ...doc, [field]: value } : doc))
    );
  };

  const handleDocUpload = async (index: number) => {
    const doc = docImages[index];
    if (!doc.file) {
      toast.error("Please select a file first");
      return;
    }
    if (!formData.emp_id.trim()) {
      toast.error("Please fill Employee ID first");
      return;
    }
    if (!doc.doc_type) {
      toast.error("Please select document type");
      return;
    }
    setIsUploadingDoc(index);
    try {
      const res = await uploadDocImage(
        doc.file,
        doc.doc_type.toLowerCase(),
        formData.emp_id.trim()
      );
      const uploadedData = res.data || res;
      setDocImages((prev) =>
        prev.map((d, i) =>
          i === index
            ? {
                ...d,
                uploaded: true,
                public_id: uploadedData.public_id || "",
                url: uploadedData.url || "",
              }
            : d
        )
      );
      toast.success(`${doc.doc_type} uploaded successfully!`);
    } catch (err) {
      toast.error(`Failed to upload ${doc.doc_type}`);
      console.error(err);
    } finally {
      setIsUploadingDoc(null);
    }
  };

  // ==================== VALIDATION & SUBMIT ====================
  const validateForm = (): string => {
    if (!formData.username.trim()) return "Full name is required";
    if (!formData.emp_id.trim()) return "Employee ID is required";
    if (!formData.password.trim()) return "Password is required";
    if (!formData.email.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      return "Please enter a valid email";
    if (!formData.phone.trim()) return "Phone number is required";
    if (!/^\d{10}$/.test(formData.phone.trim()))
      return "Phone number must be 10 digits";
    if (!formData.designation) return "Designation is required";
    if (!formData.role) return "Role is required";
    return "";
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM_DATA);
    setFormError("");
    setProfileImage(null);
    setProfilePreview("");
    setUploadedProfileImage(null);
    setDocImages([]);
    if (profileInputRef.current) profileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const error = validateForm();
    if (error) {
      setFormError(error);
      toast.error(error);
      return;
    }

    if (profileImage && !uploadedProfileImage) {
      toast.error("Please upload the profile image first");
      return;
    }

    const unuploadedDocs = docImages.filter((d) => d.file && !d.uploaded);
    if (unuploadedDocs.length > 0) {
      toast.error("Please upload all selected document images first");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const payload: any = {
        username: formData.username.trim(),
        emp_id: formData.emp_id.trim(),
        password: formData.password,
        designation: formData.designation,
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        role: formData.role,
        shiftDetails: {
          shiftTiming: formData.shiftTiming,
          shiftStart: formData.shiftStart || "N/A",
          shiftEnd: formData.shiftEnd || "N/A",
          workingHours: formData.workingHours,
        },
        totalLeaves: formData.totalLeaves,
        leavesTaken: formData.leavesTaken,
        availableWeekOff: formData.availableWeekOff,
      };

      if (formData.reportingManager) {
        payload.reportingManager = formData.reportingManager;
      }

      if (uploadedProfileImage) {
        payload.image = uploadedProfileImage;
      }

      const uploadedDocs = docImages.filter((d) => d.uploaded && d.url);
      if (
        uploadedDocs.length > 0 ||
        formData.bank_name ||
        formData.account_number
      ) {
        payload.documents = {
          emp_id: formData.emp_id.trim(),
          doc_images: uploadedDocs.map((d) => ({
            public_id: d.public_id,
            url: d.url,
            name_in_doc: d.name_in_doc,
            doc_type: d.doc_type.toLowerCase(),
          })),
          bankDetails: {
            bank_name: formData.bank_name,
            account_number: formData.account_number,
            ifsc_code: formData.ifsc_code,
            account_holder_name: formData.account_holder_name,
          },
        };
      }

      await createEmployee(payload);
      toast.success("Employee added successfully!");
      resetForm();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to add employee";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==================== RENDER ====================
  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes slideIn {
              from { opacity: 0; transform: translateY(-10px); }
              to { opacity: 1; transform: translateY(0); }
            }
            @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            .animate-slideIn { animation: slideIn 0.3s ease-out; }
            .animate-fadeIn { animation: fadeIn 0.4s ease-out; }
          `,
        }}
      />

      <div className="max-w-5xl mx-auto">
        {/* Page Header */}
        <div className="flex items-center justify-center mb-8 animate-fadeIn">
          <div className="text-center">
            <div className="inline-flex items-center justify-center bg-[#0f7c89] p-3 rounded-2xl shadow-lg mb-4">
              <UserRoundPlus className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-[#0f7c89] mb-1">
              Add New Employee
            </h1>
            <p className="text-gray-500 text-sm">
              Fill in the details below to register a new employee
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {formError && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border-l-4 border-red-500 bg-red-50 animate-slideIn max-w-5xl mx-auto">
            <AlertCircle className="text-red-500 w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Error</p>
              <p className="text-sm text-red-700 mt-0.5">{formError}</p>
            </div>
            <button
              onClick={() => setFormError("")}
              className="text-red-500 hover:text-red-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <BasicInfoSection
            formData={formData}
            onChange={handleChange}
            isExpanded={expandedSections.basic}
            onToggle={() => toggleSection("basic")}
            isSubmitting={isSubmitting}
            managers={managers}
            loadingManagers={loadingManagers}
          />

          <ShiftDetailsSection
            formData={formData}
            onChange={handleChange}
            isExpanded={expandedSections.shift}
            onToggle={() => toggleSection("shift")}
            isSubmitting={isSubmitting}
          />

          <LeaveDetailsSection
            formData={formData}
            onChange={handleChange}
            isExpanded={expandedSections.leaves}
            onToggle={() => toggleSection("leaves")}
            isSubmitting={isSubmitting}
          />

          <ProfileImageSection
            profilePreview={profilePreview}
            profileImage={profileImage}
            uploadedProfileImage={uploadedProfileImage}
            isUploadingProfile={isUploadingProfile}
            isSubmitting={isSubmitting}
            isExpanded={expandedSections.profile}
            onToggle={() => toggleSection("profile")}
            onSelectImage={handleProfileSelect}
            onUploadImage={handleProfileUpload}
            onRemoveImage={removeProfile}
            profileInputRef={profileInputRef}
          />

          <DocumentsSection
            docImages={docImages}
            isExpanded={expandedSections.documents}
            onToggle={() => toggleSection("documents")}
            onAddDoc={addDocSlot}
            onRemoveDoc={removeDocSlot}
            onDocFileSelect={handleDocFileSelect}
            onDocFieldChange={handleDocFieldChange}
            onDocUpload={handleDocUpload}
            isUploadingDoc={isUploadingDoc}
            docInputRefs={docInputRefs}
          />

          <BankDetailsSection
            formData={formData}
            onChange={handleChange}
            isExpanded={expandedSections.bank}
            onToggle={() => toggleSection("bank")}
            isSubmitting={isSubmitting}
          />

          {/* Submit Buttons */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4 pb-8">
            <button
              type="button"
              onClick={resetForm}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-3 text-sm font-semibold rounded-xl border-2 border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" />
              Clear Form
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-10 py-3 text-sm font-bold rounded-xl bg-[#0f7c89] text-white shadow-lg hover:shadow-xl hover:bg-[#139bab] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-95"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin h-4 w-4 text-white" />
                  <span>Adding Employee...</span>
                </>
              ) : (
                <>
                  <UserRoundPlus className="h-4 w-4 text-white" />
                  <span>Add Employee</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer */}
        <div className="text-center pb-8">
          <div className="inline-flex items-center gap-2 text-xs text-gray-400 bg-white px-4 py-2 rounded-full border border-gray-100">
            <AlertCircle className="w-3.5 h-3.5" />
            Fields marked with <span className="text-red-500 font-bold">*</span>{" "}
            are required
          </div>
        </div>
      </div>
    </div>
  );
}