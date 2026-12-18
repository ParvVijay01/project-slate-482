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
import {
  AlertTriangle,
  CreditCard,
  FileSpreadsheet,
  Trash2,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import { bulkUploadFirstInstallment } from "@/server/server";

// import {
//   FileUploadSection,
//   UploadWarning,
//   FeeUploadResult,
// } from "./fee-upload";

interface UploadResponse {
  total: number;
  existed: string[];
  newInstallments: number;
  notFoundStudents: string[];
  saved: number;
}

type Props = {
  viewModal: boolean;
  setModal: React.Dispatch<React.SetStateAction<boolean>>;
  onUploadSuccess?: () => void;
};

const BulkFirstInstallmentUpload: React.FC<Props> = ({
  viewModal,
  setModal,
  onUploadSuccess,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResponse | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    if (
      !allowedTypes.includes(file.type) &&
      !file.name.endsWith(".xls") &&
      !file.name.endsWith(".xlsx")
    ) {
      toast.error("Please select a valid Excel file (.xls, .xlsx)");
      return;
    }

    setSelectedFile(file);
    setUploadResult(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }

    setIsUploading(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append("feeFile", selectedFile);

      const response = await bulkUploadFirstInstallment(formData);
      // const data = await response.json();

      // if (!response.ok) throw new Error(response.message || "Upload failed");

      setUploadResult(response);
      toast.success("First installment data uploaded successfully");

      if (onUploadSuccess) onUploadSuccess();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(
        error.message ||
          "Failed to upload file. Please check the format and try again."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setUploadResult(null);
    setIsUploading(false);
  };

  const handleClose = () => {
    setModal(false);
    resetForm();
  };

  return (
    <Dialog open={viewModal} onOpenChange={setModal}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="bg-transparent text-black border-yellow-600"
          onClick={() => setModal(true)}
        >
          <CreditCard className="h-4 w-4 mr-2" />
          First Installment Upload
        </Button>
      </DialogTrigger>

      <DialogContent aria-describedby={undefined} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Bulk First Installment Upload
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <p className="text-sm text-gray-600">
            Upload an Excel (.xls or .xlsx) file containing first installment
            details for multiple students.
          </p>

          <UploadWarning />

          <FileUploadSection
            selectedFile={selectedFile}
            onFileSelect={handleFileSelect}
            onFileRemove={() => setSelectedFile(null)}
          />

          {uploadResult && <FeeUploadResult result={uploadResult} />}

          <div className="flex justify-end gap-3">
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
              className="bg-yellow-600 hover:bg-yellow-700"
            >
              {isUploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Installment Data
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkFirstInstallmentUpload;

// import React from "react";

interface FileUploadSectionProps {
  selectedFile: File | null;
  onFileSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onFileRemove: () => void;
}

export const FileUploadSection: React.FC<FileUploadSectionProps> = ({
  selectedFile,
  onFileSelect,
  onFileRemove,
}) => {
  return (
    <div className="border-2 border-dashed rounded-lg p-6">
      <input
        type="file"
        id="file-upload"
        className="hidden"
        onChange={onFileSelect}
        accept=".xls,.xlsx"
      />
      {!selectedFile ? (
        <label
          htmlFor="file-upload"
          className="cursor-pointer flex flex-col items-center"
        >
          <FileSpreadsheet className="h-8 w-8 text-gray-400" />
          <span className="mt-2 text-sm text-gray-600">
            Click to select Excel file
          </span>
        </label>
      ) : (
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <FileSpreadsheet className="h-5 w-5 text-gray-400" />
            <span className="ml-2 text-sm">{selectedFile.name}</span>
          </div>
          <button onClick={onFileRemove}>
            <Trash2 className="h-5 w-5 text-red-500" />
          </button>
        </div>
      )}
    </div>
  );
};

export const UploadWarning: React.FC = () => {
  return (
    <div className="flex items-start gap-2 p-4 bg-yellow-50 rounded-lg">
      <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
      <div className="text-sm text-yellow-800">
        <p className="font-medium mb-1">Important:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Ensure your Excel file follows the required format</li>
          <li>All required fields must be filled correctly</li>
          <li>Student IDs must exist in the system</li>
        </ul>
      </div>
    </div>
  );
};

interface UploadResultProps {
  result: {
    total: number;
    existed: string[];
    newInstallments: number;
    notFoundStudents: string[];
    saved: number;
  };
}

export const FeeUploadResult: React.FC<UploadResultProps> = ({ result }) => {
  return (
    <div className="space-y-3">
      <h3 className="font-medium">Upload Results:</h3>
      <div className="space-y-2 text-sm">
        <p>Total records processed: {result.total}</p>
        <p>New installments added: {result.newInstallments}</p>
        <p>Records saved: {result.saved}</p>
        {result.existed.length > 0 && (
          <div>
            <p>Already existing records: {result.existed.length}</p>
            <ul className="list-disc list-inside ml-4 flex flex-row flex-wrap gap-2 max-h-[100px] overflow-y-auto">
              {result.existed.map((id) => (
                <li key={id}>{id}</li>
              ))}
            </ul>
          </div>
        )}
        {result.notFoundStudents.length > 0 && (
          <div>
            <p>Students not found: {result.notFoundStudents.length}</p>
            <ul className="list-disc list-inside ml-4 flex flex-row flex-wrap gap-2 max-h-[100px] overflow-y-auto">
              {result.notFoundStudents.map((id) => (
                <li key={id}>{id}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
