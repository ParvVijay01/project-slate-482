import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import {
  AlertCircle,
  CheckCircle,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import toast from "react-hot-toast";
import { AlertDescription } from "../ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { sendStudentAbsentMessages } from "../../server/sendMessage";

const SendAbsentMessages = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFor, setUploadFor] = useState<"students" | "employees">(
    "students",
  );
  const [absentDate, setAbsentDate] = useState(today);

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
      setSelectedFile(file);
      // setUploadResult(null);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setSelectedFile(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("absentSheet", selectedFile);
      formData.append("date", absentDate);
      let response = null;
      if (uploadFor === "students") {
        response = await sendStudentAbsentMessages(formData);
      } else {
        response = await sendStudentAbsentMessages(formData);
      }

      toast.success(`Successfully sent messages`);
      handleClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload file",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="bg-transparent text-black border-green-300 hover:bg-green-100"
            onClick={() => setIsOpen(true)}
          >
            <Upload className="h-4 w-4 mr-2" />
            Send Absent Messages
          </Button>
        </DialogTrigger>
        <DialogContent aria-describedby={undefined} className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Send Absent Messages
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div className="text-sm text-gray-600">
              <p className="mt-1">
                Upload Excel (.xls, .xlsx) or CSV file with attendance records.
              </p>
            </div>
            <div className="flex flex-row justify-start gap-10 items-center">
              {/* Date Picker Section */}
              <div className="space-y-2">
                <Label
                  htmlFor="attendance-date"
                  className="text-base font-medium"
                >
                  Absent Date
                </Label>
                <Input
                  id="attendance-date"
                  type="date"
                  value={absentDate}
                  onChange={(e) => setAbsentDate(e.target.value)}
                  className="w-[200px]"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="message-send-to"
                  className="text-base font-medium"
                >
                  Send Absent Messages To
                </Label>
                <Select
                  value={uploadFor}
                  onValueChange={(value) =>
                    setUploadFor(value as "students" | "employees")
                  }
                >
                  <SelectTrigger id="message-send-to" className="w-[200px]">
                    <SelectValue placeholder="Send Messages To" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="students">Students</SelectItem>
                    <SelectItem value="employees">Employees</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* File Upload Section */}
            <div className="space-y-4">
              <Label htmlFor="file-upload" className="text-base font-medium">
                Select Excel File
              </Label>
              <div className="flex items-center gap-4">
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded flex items-center hover:bg-blue-700"
                >
                  <Upload className="h-4 w-4 mr-2" />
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

            {/* Action Buttons */}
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
                    Upload Attendance
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SendAbsentMessages;
