import React, { useRef } from "react";
import {
  ImageIcon,
  Upload,
  X,
  Check,
  LoaderCircle,
} from "lucide-react";
import { SectionHeader } from "./FormFields";

interface ProfileImageSectionProps {
  profilePreview: string;
  profileImage: File | null;
  uploadedProfileImage: { public_id: string; url: string } | null;
  isUploadingProfile: boolean;
  isSubmitting: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onSelectImage: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadImage: () => void;
  onRemoveImage: () => void;
  profileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const ProfileImageSection: React.FC<ProfileImageSectionProps> = ({
  profilePreview,
  profileImage,
  uploadedProfileImage,
  isUploadingProfile,
  isSubmitting,
  isExpanded,
  onToggle,
  onSelectImage,
  onUploadImage,
  onRemoveImage,
  profileInputRef,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <SectionHeader
      icon={ImageIcon}
      title="Profile Image"
      isExpanded={isExpanded}
      onToggle={onToggle}
    />
    {isExpanded && (
      <div className="p-5 pt-4 animate-fadeIn">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Preview */}
          <div className="relative w-32 h-32 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
            {profilePreview ? (
              <>
                <img
                  src={profilePreview}
                  alt="Profile preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={onRemoveImage}
                  className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors shadow-md"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
            ) : (
              <div className="text-center text-gray-400">
                <ImageIcon className="w-8 h-8 mx-auto mb-1" />
                <span className="text-xs">No image</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 flex-1">
            <input
              type="file"
              accept="image/*"
              ref={profileInputRef}
              onChange={onSelectImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => profileInputRef.current?.click()}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
            >
              <Upload className="w-4 h-4" />
              Select Image
            </button>
            {profileImage && !uploadedProfileImage && (
              <button
                type="button"
                onClick={onUploadImage}
                disabled={isUploadingProfile}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0f7c89] text-white text-sm font-medium hover:bg-[#139bab] transition-all duration-200 disabled:opacity-50"
              >
                {isUploadingProfile ? (
                  <>
                    <LoaderCircle className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Upload Image
                  </>
                )}
              </button>
            )}
            {uploadedProfileImage && (
              <div className="inline-flex items-center gap-2 text-sm text-green-600 font-medium">
                <Check className="w-4 h-4" />
                Image uploaded successfully
              </div>
            )}
            <p className="text-xs text-gray-400">
              Accepted: JPG, PNG, WEBP. Max 5MB.
            </p>
          </div>
        </div>
      </div>
    )}
  </div>
);
