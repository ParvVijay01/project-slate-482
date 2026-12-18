"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Upload,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle,
  X,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import toast from "react-hot-toast";
import {
  bulkUploadExamDetailedAnalysis,
  getDetailedAnalysisUploadStatus,
} from "../../server/server.js";

type Props = {
  testName: string;
  onUploadSuccess?: () => void;
};

const DetailedAnalysisUpload: React.FC<Props> = ({
  testName,
  onUploadSuccess,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [testNo, setTestNo] = useState<string>("");
  const [totalQuestions, setTotalQuestions] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [alreadyUploaded, setAlreadyUploaded] = useState(false);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ];

      if (
        !allowedTypes.includes(file.type) &&
        !file.name.endsWith(".xls") &&
        !file.name.endsWith(".xlsx") &&
        !file.name.endsWith(".csv")
      ) {
        toast.error("Please select a valid Excel file (.xls, .xlsx)");
        return;
      }

      // Validate file size (limit to 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        toast.error(
          "File size exceeds the 5MB limit. Please upload a smaller file.",
        );
        return;
      }

      setSelectedFile(file);
      setUploadResult(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }

    if (!testNo || parseInt(testNo) <= 0) {
      toast.error("Please enter a valid test number");
      return;
    }

    if (!totalQuestions || parseInt(totalQuestions) <= 0) {
      toast.error("Please enter a valid total questions count");
      return;
    }

    setIsUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("testName", testName);
      formData.append("testNo", testNo);
      formData.append("totalQuestions", totalQuestions);

      const response = await bulkUploadExamDetailedAnalysis(formData);

      toast.success(
        response.message || "Detailed analysis uploaded successfully",
      );
      resetForm();
      setIsOpen(false);
      onUploadSuccess?.();
    } catch (error: any) {
      console.error("Upload error:", error);
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload detailed analysis. Please try again.";
      setUploadResult({
        success: false,
        message,
      });
      toast.error(message);
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setTestNo("");
    setTotalQuestions("");
    setUploadResult(null);
    setIsUploading(false);
    setAlreadyUploaded(false);
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      resetForm();
    }
  };

  // Check if detailed analysis was already uploaded before opening the dialog
  const handleTriggerClick = async () => {
    setIsCheckingStatus(true);
    try {
      const response = await getDetailedAnalysisUploadStatus(testName);
      const uploaded = Boolean(
        response?.data?.service?.detailedAnalysisUploaded,
      );
      setAlreadyUploaded(uploaded);
      if (uploaded) {
        toast.error(
          "Detailed analysis is already uploaded for this test. You can still upload another sheet.",
        );
      }
    } catch (error) {
      console.error("Error checking detailed analysis status:", error);
      setAlreadyUploaded(false);
    } finally {
      setIsCheckingStatus(false);
      setIsOpen(true);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="bg-green-50 hover:bg-green-100 text-green-600 border-green-200"
        onClick={handleTriggerClick}
        disabled={isCheckingStatus}
      >
        <Upload className="h-4 w-4 mr-1" />
        {isCheckingStatus ? "Checking..." : "Analysis"}
      </Button>
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Upload Detailed Analysis
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div className="text-sm text-gray-600">
              <p className="mt-1">
                Upload the detailed analysis Excel (.xls, .xlsx) sheet for this
                test.
              </p>
            </div>

            {alreadyUploaded && (
              <Alert className="border-yellow-300 bg-yellow-50">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertDescription>
                  <p className="text-yellow-800">
                    Detailed analysis has already been uploaded for this test.
                    You can still upload another sheet if needed.
                  </p>
                </AlertDescription>
              </Alert>
            )}

            {/* Test Details Section */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label
                  htmlFor="analysis-testName"
                  className="text-base font-medium"
                >
                  Test Name
                </Label>
                <Input
                  id="analysis-testName"
                  type="text"
                  value={testName}
                  readOnly
                  disabled
                  className="w-full capitalize bg-gray-100"
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="analysis-testNo"
                  className="text-base font-medium"
                >
                  Test No
                </Label>
                <Input
                  id="analysis-testNo"
                  type="number"
                  min="1"
                  placeholder="e.g. 1"
                  value={testNo}
                  onChange={(e) => setTestNo(e.target.value)}
                  className="w-full"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="analysis-totalQuestions"
                  className="text-base font-medium"
                >
                  Total Questions
                </Label>
                <Input
                  id="analysis-totalQuestions"
                  type="number"
                  min="1"
                  placeholder="e.g. 180"
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(e.target.value)}
                  className="w-full"
                  required
                />
              </div>
            </div>

            {/* File Upload Section */}
            <div className="flex flex-row gap-4 items-center">
              <Label
                htmlFor="analysis-file-upload"
                className="text-base font-medium"
              >
                Select Excel File
              </Label>
              <div className="flex items-center gap-4">
                <label
                  htmlFor="analysis-file-upload"
                  className="cursor-pointer px-4 py-2 bg-blue-600 text-sm text-white rounded flex items-center hover:bg-blue-700"
                >
                  <Upload className="h-3 w-3 mr-2" />
                  {selectedFile ? "Change File" : "Choose File"}
                </label>
                <Input
                  id="analysis-file-upload"
                  type="file"
                  accept=".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {selectedFile && (
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>{selectedFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Upload Result */}
            {uploadResult && (
              <Alert
                className={
                  uploadResult.success
                    ? "border-green-200 bg-green-50"
                    : "border-red-200 bg-red-50"
                }
              >
                <AlertCircle
                  className={`h-4 w-4 ${
                    uploadResult.success ? "text-green-600" : "text-red-600"
                  }`}
                />
                <AlertDescription>
                  <p
                    className={
                      uploadResult.success ? "text-green-800" : "text-red-800"
                    }
                  >
                    {uploadResult.message}
                  </p>
                </AlertDescription>
              </Alert>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end items-center">
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={isUploading}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpload}
                  disabled={!selectedFile || isUploading}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Analysis
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DetailedAnalysisUpload;
