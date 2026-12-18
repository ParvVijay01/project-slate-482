"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Upload,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle,
  X,
  Plus,
  Trash2,
  BookOpen,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import toast from "react-hot-toast";
import { bulkUploadTestReports } from "../../server/server.js";

type Props = {
  onUploadSuccess?: () => void;
};

type QuestionMarkings = {
  id: string;
  subject: string;
  totalMarks: number;
};

type TestDetails = {
  name: string;
  date: string;
  questionMarkings: QuestionMarkings[];
};

const TestReportBulkUpload: React.FC<Props> = ({ onUploadSuccess }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [testDetails, setTestDetails] = useState<TestDetails>({
    name: "",
    date: "",
    questionMarkings: [
      { id: crypto.randomUUID(), subject: "Physics", totalMarks: 180 },
      { id: crypto.randomUUID(), subject: "Chemistry", totalMarks: 180 },
      { id: crypto.randomUUID(), subject: "Biology", totalMarks: 360 },
    ],
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    message: string;
    successCount?: number;
    errorCount?: number;
    errors?: string[];
  } | null>(null);

  // Subject and Marks Management Functions
  const addSubject = () => {
    const newSubject: QuestionMarkings = {
      id: crypto.randomUUID(),
      subject: "",
      totalMarks: 100,
    };
    setTestDetails({
      ...testDetails,
      questionMarkings: [...testDetails.questionMarkings, newSubject],
    });
  };

  const removeSubject = (id: string) => {
    if (testDetails.questionMarkings.length <= 1) {
      toast.error("At least one subject is required");
      return;
    }
    setTestDetails({
      ...testDetails,
      questionMarkings: testDetails.questionMarkings.filter(
        (subject) => subject.id !== id,
      ),
    });
  };

  const updateSubject = (
    id: string,
    field: keyof QuestionMarkings,
    value: string | number,
  ) => {
    setTestDetails({
      ...testDetails,
      questionMarkings: testDetails.questionMarkings.map((subject) =>
        subject.id === id ? { ...subject, [field]: value } : subject,
      ),
    });
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/csv",
      ];

      if (
        !allowedTypes.includes(file.type) &&
        !file.name.endsWith(".xls") &&
        !file.name.endsWith(".xlsx") &&
        !file.name.endsWith(".csv")
      ) {
        toast.error(
          "Please select a valid Excel file (.xls, .xlsx) or CSV file",
        );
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
      toast.success(
        "File selected successfully. Click 'Upload Test Reports' to process the data.",
      );
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }

    setIsUploading(true);
    setUploadResult(null);

    try {
      if (testDetails.name === "" || testDetails.date === "") {
        toast.error("Please enter test name and date");
        return;
      }

      // Validate subjects
      const invalidSubjects = testDetails.questionMarkings.filter(
        (subject) => !subject.subject.trim() || subject.totalMarks <= 0,
      );
      if (invalidSubjects.length > 0) {
        toast.error(
          "Please fill in all subject names and ensure total marks are greater than 0",
        );
        return;
      }
      const formData = new FormData();
      formData.append("scoresFile", selectedFile);
      formData.append("name", testDetails.name);
      formData.append("date", testDetails.date);
      formData.append(
        "questionMarkings",
        JSON.stringify(testDetails.questionMarkings),
      );

      // return;
      const response = await bulkUploadTestReports(formData);

      setUploadResult({
        success: true,
        message: response.message || "Test reports uploaded successfully",
        successCount: response.successCount,
        errorCount: response.errorCount,
        errors: response.errors,
      });

      if (response.successCount > 0) {
        toast.success(
          `Successfully uploaded ${response.successCount} test reports`,
        );
        // Reset everything after successful upload
        setSelectedFile(null);
        setTestDetails({
          name: "",
          date: "",
          questionMarkings: [
            { id: crypto.randomUUID(), subject: "Physics", totalMarks: 180 },
            { id: crypto.randomUUID(), subject: "Chemistry", totalMarks: 180 },
            { id: crypto.randomUUID(), subject: "Biology", totalMarks: 360 },
          ],
        });
        setUploadResult(null);
        setIsUploading(false);
        setIsOpen(false); // Close the dialog on successful upload
        onUploadSuccess?.();
        return; // Don't show error toast if success
      }

      if (response.errorCount > 0) {
        toast.error(`${response.errorCount} records failed to upload`);
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      setUploadResult({
        success: false,
        message:
          error.response?.data?.message ||
          "Failed to upload test reports. Please try again.",
        errors: error.response?.data?.errors || [],
      });
      toast.error("Upload failed. Please check the file format and try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setTestDetails({
      name: "",
      date: "",
      questionMarkings: [
        { id: crypto.randomUUID(), subject: "Physics", totalMarks: 180 },
        { id: crypto.randomUUID(), subject: "Chemistry", totalMarks: 180 },
        { id: crypto.randomUUID(), subject: "Biology", totalMarks: 360 },
      ],
    });
    setUploadResult(null);
    setIsUploading(false);
  };

  const handleClose = () => {
    setIsOpen(false);
    resetForm();
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="bg-transparent text-black border-blue-600"
          onClick={() => setIsOpen(true)}
        >
          <Upload className="h-4 w-4 mr-2" />
          Bulk Upload
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Bulk Upload Test Reports
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="text-sm text-gray-600">
            <p className="mt-1">
              Upload Excel (.xls, .xlsx) or CSV file with test report records.
            </p>
            <p className="mt-2">
              File should contain columns for: Roll Number, and marks for each
              subject (
              {testDetails.questionMarkings.map((s) => s.subject).join(", ")}).
              All fields marked as required must be filled.
            </p>
          </div>

          {/* Test Details Section */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="testName" className="text-base font-medium">
                Test Name
              </Label>
              <Input
                id="testName"
                type="text"
                placeholder="Enter test name"
                value={testDetails.name}
                onChange={(e) =>
                  setTestDetails({
                    ...testDetails,
                    name: e.target.value,
                  })
                }
                className="w-full"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="testDate" className="text-base font-medium">
                Test Date
              </Label>
              <Input
                id="testDate"
                type="date"
                value={testDetails.date}
                onChange={(e) =>
                  setTestDetails({
                    ...testDetails,
                    date: e.target.value,
                  })
                }
                className="w-full"
                required
              />
            </div>
          </div>

          {/* Subjects and Total Marks Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Subjects & Total Marks
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSubject}
                className="flex items-center gap-2 text-blue-600 border-blue-600 hover:bg-blue-50"
              >
                <Plus className="h-4 w-4" />
                Add Subject
              </Button>
            </div>

            <div className="space-y-3 max-h-48 overflow-y-auto">
              {testDetails.questionMarkings.map((subject, index) => (
                <div
                  key={subject.id}
                  className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200"
                >
                  <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </div>

                  <div className="flex-1 grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`subject-${subject.id}`}
                        className="text-sm font-medium text-gray-700"
                      >
                        Subject Name
                      </Label>
                      <Select
                        value={subject.subject}
                        onValueChange={(value) =>
                          updateSubject(subject.id, "subject", value)
                        }
                      >
                        <SelectTrigger className="border-blue-300 focus:border-blue-500 focus:ring-blue-200">
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Physics">Physics</SelectItem>
                          <SelectItem value="Chemistry">Chemistry</SelectItem>
                          <SelectItem value="Biology">Biology</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor={`marks-${subject.id}`}
                        className="text-sm font-medium text-gray-700"
                      >
                        Total Marks
                      </Label>
                      <Input
                        id={`marks-${subject.id}`}
                        type="number"
                        min="1"
                        max="1000"
                        placeholder="Total marks"
                        value={subject.totalMarks}
                        onChange={(e) =>
                          updateSubject(
                            subject.id,
                            "totalMarks",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="border-blue-300 focus:border-blue-500 focus:ring-blue-200"
                        required
                      />
                    </div>
                  </div>

                  {testDetails.questionMarkings.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeSubject(subject.id)}
                      className="text-red-600 border-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-green-800">
                  Total Subjects:
                </span>
                <span className="text-sm font-bold text-green-900">
                  {testDetails.questionMarkings.length}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-sm font-medium text-green-800">
                  Total Maximum Marks:
                </span>
                <span className="text-sm font-bold text-green-900">
                  {testDetails.questionMarkings.reduce(
                    (sum, subject) => sum + subject.totalMarks,
                    0,
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* File Upload Section */}
          <div className="flex flex-row gap-4 items-center">
            <Label htmlFor="file-upload" className="text-base font-medium">
              Select Excel File
            </Label>
            <div className="flex items-center gap-4">
              <label
                htmlFor="file-upload"
                className="cursor-pointer px-4 py-2 bg-blue-600 text-sm text-white rounded flex items-center hover:bg-blue-700"
              >
                <Upload className="h-3 w-3 mr-2" />
                {selectedFile ? "Change File" : "Choose File"}
              </label>
              <Input
                id="file-upload"
                type="file"
                accept=".xls,.xlsx,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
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

          {/* Upload Results */}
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
                <div className="space-y-2">
                  <p
                    className={
                      uploadResult.success ? "text-green-800" : "text-red-800"
                    }
                  >
                    {uploadResult.message}
                  </p>
                  {uploadResult.successCount !== undefined && (
                    <p className="text-sm text-green-700">
                      ✓ Successfully uploaded: {uploadResult.successCount} test
                      reports
                    </p>
                  )}
                  {uploadResult.errorCount !== undefined &&
                    uploadResult.errorCount > 0 && (
                      <p className="text-sm text-red-700">
                        ✗ Failed to upload: {uploadResult.errorCount} test
                        reports
                      </p>
                    )}
                  {uploadResult.errors && uploadResult.errors.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-medium text-red-700">
                        Errors:
                      </p>
                      <ul className="text-sm text-red-600 list-disc list-inside space-y-1">
                        {uploadResult.errors.slice(0, 5).map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                        {uploadResult.errors.length > 5 && (
                          <li>
                            ... and {uploadResult.errors.length - 5} more errors
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end items-center">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleClose}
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
                    Upload Test Reports
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TestReportBulkUpload;
