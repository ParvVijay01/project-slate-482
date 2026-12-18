"use client";

import React, { useState, useRef } from "react";
import {
  ImageIcon,
  Upload,
  X,
  Check,
  LoaderCircle,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { uploadStudentImageFile } from "@/server/server";
import { updateEmployeeImage } from "@/server/updateEmployee";
import { EmployeeData } from "./update-types";

interface UpdateProfileImageTabProps {
  employeeData: EmployeeData;
  empId: string;
}

const UpdateProfileImageTab: React.FC<UpdateProfileImageTabProps> = ({
  employeeData,
  empId,
}) => {
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState(
    employeeData?.image?.url || ""
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<{
    public_id: string;
    url: string;
  } | null>(
    employeeData?.image?.url
      ? { public_id: employeeData.image.public_id, url: employeeData.image.url }
      : null
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileImage(file);
    setProfilePreview(URL.createObjectURL(file));
    setUploadedImage(null);
  };

  const handleUpload = async () => {
    if (!profileImage) return;
    setIsUploading(true);
    try {
      const res = await uploadStudentImageFile(profileImage);
      const uploaded = {
        public_id: res.data?.public_id || res.public_id,
        url: res.data?.url || res.url,
      };
      setUploadedImage(uploaded);

      // Save to employee record
      await updateEmployeeImage({
        public_id: uploaded.public_id,
        url: uploaded.url,
        emp_id: empId,
      });
      setProfileImage(null);
      toast.success("Profile image updated successfully!");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to upload/update profile image";
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = () => {
    setProfileImage(null);
    if (employeeData?.image?.url) {
      setProfilePreview(employeeData.image.url);
      setUploadedImage({
        public_id: employeeData.image.public_id,
        url: employeeData.image.url,
      });
    } else {
      setProfilePreview("");
      setUploadedImage(null);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col sm:flex-row items-start gap-8">
          {/* Preview */}
          <div className="relative w-36 h-36 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
            {profilePreview ? (
              <>
                <img
                  src={profilePreview}
                  alt="Profile preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemove}
                  className="absolute top-1.5 right-1.5 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors shadow-md"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
            ) : (
              <div className="text-center text-gray-400">
                <ImageIcon className="w-10 h-10 mx-auto mb-1" />
                <span className="text-xs">No image</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 flex-1">
            <h3 className="text-sm font-bold text-gray-800">Profile Photo</h3>
            <p className="text-xs text-gray-500">
              Upload a new photo. Accepted: JPG, PNG, WEBP. Max 5MB.
            </p>
            <input
              type="file"
              accept="image/*"
              ref={inputRef}
              onChange={handleSelect}
              className="hidden"
            />
            <div className="flex flex-wrap gap-3 mt-1">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                Select Image
              </button>
              {profileImage && !uploadedImage && (
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0f7c89] text-white text-sm font-medium hover:bg-[#139bab] transition-all duration-200 disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <LoaderCircle className="w-4 h-4 animate-spin" />
                      Uploading & Saving...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload & Save
                    </>
                  )}
                </button>
              )}
            </div>
            {uploadedImage && !profileImage && (
              <div className="inline-flex items-center gap-2 text-sm text-green-600 font-medium mt-1">
                <Check className="w-4 h-4" />
                Image saved successfully
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateProfileImageTab;
