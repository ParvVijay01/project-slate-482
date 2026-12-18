"use client";

import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Loader2, ImageIcon, X } from "lucide-react";
import { uploadStudentImageFile, updateStudentImage } from "@/server/server";
import toast from "react-hot-toast";

interface UpdateStudentImageProps {
  rollNumber: number;
  currentImage?: {
    public_id?: string;
    url?: string;
  };
}

const UpdateStudentImage: React.FC<UpdateStudentImageProps> = ({
  rollNumber,
  currentImage,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentImage?.url || null
  );
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size should be less than 5MB");
        return;
      }

      setSelectedFile(file);
      // Create preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveImage = async () => {
    if (!selectedFile) {
      toast.error("Please select an image first");
      return;
    }

    setIsSaving(true);
    try {
      // Step 1: Upload image to server
      toast.loading("Uploading image...", { id: "upload-progress" });
      const uploadResponse = await uploadStudentImageFile(selectedFile);

      if (!uploadResponse.image) {
        toast.error("Failed to upload image", { id: "upload-progress" });
        return;
      }

      toast.success("Image uploaded!", { id: "upload-progress" });

      // Step 2: Update student record with uploaded image
      toast.loading("Updating student record...", { id: "update-progress" });
      const updateResponse = await updateStudentImage(
        rollNumber,
        uploadResponse.image
      );

      if (updateResponse.success) {
        toast.success("Student image updated successfully!", {
          id: "update-progress",
        });
        // Reset form
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        // Update preview with new image
        setPreviewUrl(uploadResponse.image.url);
      } else {
        toast.error("Failed to update student image", {
          id: "update-progress",
        });
      }
    } catch (error: any) {
      console.error("Error saving image:", error);
      toast.dismiss("upload-progress");
      toast.dismiss("update-progress");
      toast.error(
        error.response?.data?.message || "Failed to save student image"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(currentImage?.url || null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    // <div></div>
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card className="max-w-4xl mx-auto p-6 space-y-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Update Student Image - Roll No: {rollNumber}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Image Preview */}
          {previewUrl && (
            <div className="flex justify-center">
              <div className="relative">
                <img
                  src={previewUrl}
                  alt="Student preview"
                  className="w-48 h-48 object-cover rounded-lg border-2 border-gray-300 shadow-md"
                />
                {selectedFile && (
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full"
                    onClick={handleClearSelection}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* File Input */}
          <div className="space-y-2">
            <Label htmlFor="image-upload">Select New Image</Label>
            <Input
              ref={fileInputRef}
              id="image-upload"
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={isSaving}
              className="cursor-pointer"
            />
            <p className="text-sm text-gray-500">
              Accepted formats: JPG, PNG, GIF (Max size: 5MB)
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Save Button */}
            <Button
              onClick={handleSaveImage}
              disabled={!selectedFile || isSaving}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <ImageIcon className="mr-2 h-4 w-4" />
                  Save Student Image
                </>
              )}
            </Button>

            {/* Clear Button */}
            {selectedFile && (
              <Button
                variant="outline"
                onClick={handleClearSelection}
                disabled={isSaving}
              >
                <X className="mr-2 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>

          {/* Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
            <h4 className="font-semibold text-blue-900 mb-2">Instructions:</h4>
            <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
              <li>Select an image file from your device</li>
              <li>
                Click "Save Student Image" to upload and update the student
                profile
              </li>
            </ol>
          </div>

          {/* Current Image Info */}
          {currentImage?.url && !selectedFile && (
            <div className="text-sm text-gray-600">
              <p className="font-medium">Current Image:</p>
              <p className="text-xs break-all mt-1">{currentImage.url}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UpdateStudentImage;
