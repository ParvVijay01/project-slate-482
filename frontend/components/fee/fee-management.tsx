"use client";

import { useState, useEffect, useRef } from "react";
import {
  createFeeSubmission,
  getAllFees,
  updateFeesByDiscount,
  getStudentAddress,
  getStudentsByNameMobileSession,
  downloadReceiptsByDateRange,
} from "../../server/server";
import { exportACReceiptsByDateRange } from "../../server/payments";
import { DISCOUNT_APPROVERS } from "@/components/registrationforms/UpdateDiscountModal";
import { fetchAllSessionsAndCurrentSession } from "../../server/sessions";
import toast from "react-hot-toast";
import { FeeRecord, FeeFormData, PaymentData } from "./fee-types";
import { AddFeeRecordDialog } from "./AddFeeRecordDialog";
import { PaymentDialog } from "./PaymentDialog";
import { FeeDetailsDialog } from "./FeeDetailsDialog";
import { FeeRecordsTable } from "./FeeRecordsTable";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  SquareChevronLeft,
  SquareChevronRight,
  Download,
  Printer,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { RingLoader } from "react-spinners";
// import InvoiceModal from "../invoices/InvoiceModal";
import { Invoice } from "@/types/payment";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import InstallmentInvoice from "../invoices/InstallmentInvoice";
import { useSelector } from "react-redux";

export function FeeManagement() {
  const [feeRecords, setFeeRecords] = useState<FeeRecord[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [dataStatusType, setDataStatusType] = useState<
    "DEFAULT" | "PAID" | "PARTIAL"
  >("DEFAULT");
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isFeeLoading, setIsFeeLoading] = useState(false);
  const refe = useRef<HTMLInputElement>(null);

  const [selectedStudent, setSelectedStudent] = useState<FeeRecord | null>(
    null,
  );
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [invoiceData, setInvoiceData] = useState<Invoice | null>(null);
  const [latestSubmission, setLatestSubmission] = useState<any>(null);
  const [isUpdateDiscountDialogOpen, setIsUpdateDiscountDialogOpen] =
    useState(false);
  const [updateDiscountLoading, setUpdateDiscountLoading] = useState(false);

  // Advanced search states
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);

  //* advance search option
  const [searchName, setSearchName] = useState("");
  const [searchMobile, setSearchMobile] = useState("");
  const [searchSessionYear, setSearchSessionYear] = useState("");

  const [sessionYears, setSessionYears] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<FeeRecord[]>([]);
  const [isSearchMode, setIsSearchMode] = useState(false);

  // Download receipts states
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [downloadStartDate, setDownloadStartDate] = useState("");
  const [downloadEndDate, setDownloadEndDate] = useState("");
  const [downloadSessionYear, setDownloadSessionYear] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  // Export AC/SM receipts states
  const [showExportACDialog, setShowExportACDialog] = useState(false);
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [exportType, setExportType] = useState<"AC" | "SM">("AC");
  const [isExporting, setIsExporting] = useState(false);

  const ROLE = useSelector((state: any) => state.auth.role);
  const EMAIL = useSelector((state: any) => state.auth.email);

  // Fetch all fee records on component mount
  useEffect(() => {
    const fetchFeeRecords = async () => {
      try {
        setIsFeeLoading(true);

        // seach pagination
        if (searchMobile || searchName || searchSessionYear) {
          const result = await getStudentsByNameMobileSession(
            searchName.trim(),
            searchMobile.trim(),
            searchSessionYear,
            pageNumber,
          );

          if (result && result.data && result.data.length > 0) {
            setSearchResults(result.data);
            setIsSearchMode(true);
            setPageNumber(result.currentPage);
            setTotalPages(result.totalPages);
            toast.success(`Found ${result.data.length} student(s)`);
          } else {
            setSearchResults([]);
            setIsSearchMode(false);
            setPageNumber(0);
            setTotalPages(0);
            toast.error("No students found matching the search criteria");
          }

          return;
        } else {
          const response = await getAllFees(pageNumber, 50, dataStatusType);
          // console.log("Fetched fee records:", response);
          setTotalPages(response.totalPages);
          setFeeRecords(response.data);
        }
      } catch (error) {
        console.error("Error fetching fee records:", error);
        toast.error("Failed to fetch fee records");
      } finally {
        setIsFeeLoading(false);
      }
    };

    fetchFeeRecords();
  }, [pageNumber, dataStatusType]);

  // Fetch session years on mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response = await fetchAllSessionsAndCurrentSession();
        if (response.success && response.data?.ALL_SESSIONS) {
          setSessionYears(response.data.ALL_SESSIONS);
          if (response.data.CURRENT_SESSION?.sessionYear?.sessionYear) {
            setSearchSessionYear(
              response.data.CURRENT_SESSION.sessionYear.sessionYear,
            );
            setDownloadSessionYear(
              response.data.CURRENT_SESSION.sessionYear.sessionYear,
            );
          }
        }
      } catch (error) {
        console.error("Error fetching session years:", error);
      }
    };
    fetchSessionYears();
  }, []);

  // Handle advanced search
  const handleAdvancedSearch = async () => {
    if (!searchName.trim() || !searchSessionYear) {
      toast.error(
        "Please fill in all search fields: name, mobile number, and session year",
      );
      return;
    }

    setIsSearching(true);
    try {
      const result = await getStudentsByNameMobileSession(
        searchName.trim(),
        searchMobile.trim(),
        searchSessionYear,
      );

      // console.log(result);

      if (result && result.data && result.data.length > 0) {
        setSearchResults(result.data);
        setIsSearchMode(true);
        setPageNumber(result.currentPage);
        setTotalPages(result.totalPages);
        toast.success(`Found ${result.data.length} student(s)`);
      } else {
        setSearchResults([]);
        setIsSearchMode(false);
        setPageNumber(0);
        setTotalPages(0);
        toast.error("No students found matching the search criteria");
      }
    } catch (error: any) {
      console.error("Error searching students:", error);
      toast.error(error.response?.data?.message || "Failed to search students");
      setSearchResults([]);
      setIsSearchMode(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle clear search
  const handleClearSearch = () => {
    setSearchName("");
    setSearchMobile("");
    setSearchResults([]);
    setIsSearchMode(false);
    setPageNumber(1);
    setShowAdvancedSearch(false);
  };

  // Helper function to convert FeeRecord to Invoice format
  const convertToInvoice = (record: FeeRecord, submission: any): Invoice => {
    const amount = submission.amount || 0;
    const taxableValue = amount / 1.18; // Remove 18% GST to get taxable value
    const cgst = taxableValue * 0.09; // 9% CGST
    const sgst = taxableValue * 0.09; // 9% SGST

    return {
      name: record.studentName || `Student ${record.studentRollNo}`,
      invoiceNo: submission.receiptNumber || `RCPT${Date.now()}`,
      rollNumber: String(record.studentRollNo),
      paymentID: submission.UTR || "N/A",
      batch: "Fee Payment",
      amount: String(amount),
      date: submission.dateOfReceipt || new Date().toISOString(),
      address: "N/A",
      GST: {
        CGST: Number(cgst.toFixed(2)),
        SGST: Number(sgst.toFixed(2)),
        TAXABLE_VALUE: Number(taxableValue.toFixed(2)),
        TOTAL_AMT_BF_TAX: Number(taxableValue.toFixed(2)),
      },
      mode: submission.mode || "CASH",
    };
  };

  const handleAddFeeRecord = async (formData: FeeFormData) => {
    try {
      // Calculate final fees
      const totalFees = parseFloat(formData.totalFees);
      const discount = parseFloat(formData.discount) || 0;
      const finalFees = totalFees - discount;
      const firstInstallmentAmount = parseFloat(
        formData.firstInstallmentAmount,
      );

      // Prepare fee data according to backend schema
      const feeData = {
        studentRollNo: parseInt(formData.studentRollNo),
        totalFees: totalFees,
        discount: discount,
        finalFees: finalFees,
        approvedBy: formData.approvedBy,
        paidAmount: firstInstallmentAmount,
        dueDate: new Date(formData.dueDate).toISOString(),
        mode: formData.firstInstallmentMode,
        dateOfReceipt: new Date(
          formData.firstInstallmentDateOfReceipt,
        ).toISOString(),
        receiptNumber: `RCPT${Date.now()}`,
        UTR: formData.firstInstallmentUTR || "",
      };

      // console.log("Creating fee record with data:", feeData);
      const response = await createFeeSubmission(feeData, EMAIL);

      // Refresh the data from server
      const updatedRecords = await getAllFees();
      setFeeRecords(updatedRecords.data);

      setIsAddDialogOpen(false);
      toast.success("Fee record created successfully!");
    } catch (error) {
      console.error("Error creating fee record:", error);
      toast.error("Failed to create fee record. Please try again.");
    }
  };

  const handlePayment = async (
    paymentData: PaymentData,
    studentRollNo: number,
  ) => {
    try {
      // For additional installments, we should use a different API endpoint or method
      // For now, using the same createFeeSubmission but with minimal data for installment
      const installmentData = {
        studentRollNo: studentRollNo,
        paidAmount: parseFloat(paymentData.paidAmount),
        mode: paymentData.mode,
        dateOfReceipt: paymentData.dateOfReceipt,
        receiptNumber: paymentData.receiptNumber,
        UTR: paymentData.UTR || "",
        remark: paymentData.remark || "NR",
        ...(paymentData.dueDate && {
          dueDate: new Date(paymentData.dueDate).toISOString(),
        }),
      };

      // console.log(installmentData);

      // return;
      // console.log("Adding payment installment with data:", installmentData);
      const response = await createFeeSubmission(installmentData, EMAIL);

      // console.log("Payment data:", response);

      // Refresh the data from server
      const updatedRecords = await getAllFees(pageNumber, 50, dataStatusType);
      setFeeRecords(updatedRecords.data);

      // Find the updated student record in current page
      let updatedStudent = updatedRecords.data.find(
        (r: FeeRecord) => r.studentRollNo === studentRollNo,
      );

      // If not found in current page (e.g., when searched by roll number),
      // use the response data or fetch from server
      if (!updatedStudent && response?.data) {
        updatedStudent = response.data;
      }

      // Always show success dialog even if we can't find the updated record
      if (updatedStudent) {
        // Get the latest submission (last one added)
        const latestSub =
          updatedStudent.submissions[updatedStudent.submissions.length - 1];
        setLatestSubmission(latestSub);

        // Fetch student address
        let studentAddress = "N/A";
        try {
          const addressResponse = await getStudentAddress(studentRollNo);
          if (addressResponse.success && addressResponse.data?.currentAddress) {
            studentAddress = addressResponse.data.currentAddress || "N/A";
          }
        } catch (error) {
          console.error("Error fetching student address:", error);
        }

        // Generate invoice
        const invoice = convertToInvoice(updatedStudent, {
          ...latestSub,
          amount: parseFloat(paymentData.paidAmount),
        });
        setInvoiceData({
          ...invoice,
          address: studentAddress,
          invoiceNo: response?.submission?.receiptNumber ?? invoice.invoiceNo,
          course: response?.submission?.course ?? "",
        });
        setSelectedStudent(updatedStudent);
      } else {
        // Fallback: create invoice from payment data
        const fallbackSubmission = {
          amount: parseFloat(paymentData.paidAmount),
          mode: paymentData.mode,
          dateOfReceipt: paymentData.dateOfReceipt,
          receiptNumber: paymentData.receiptNumber,
          UTR: paymentData.UTR,
        };
        setLatestSubmission(fallbackSubmission);

        // Fetch student address for fallback
        let studentAddress = "N/A";
        try {
          const addressResponse = await getStudentAddress(studentRollNo);
          if (addressResponse.success && addressResponse.data?.currentAddress) {
            studentAddress = addressResponse.data.currentAddress || "N/A";
          }
        } catch (error) {
          console.error("Error fetching student address:", error);
        }

        const invoice = convertToInvoice(selectedStudent!, fallbackSubmission);
        setInvoiceData({
          ...invoice,
          address: studentAddress,
          invoiceNo: response?.submission?.receiptNumber ?? invoice.invoiceNo,
          course: response?.submission?.course ?? "",
        });
      }

      setShowSuccessDialog(true);
      toast.success("Payment installment added successfully!");
    } catch (error: any) {
      console.error("Error submitting payment:", error);
      toast.error(
        error?.response?.data?.err ??
          "Failed to submit payment. Please try again.",
      );
    }
  };

  const handleViewDetails = (record: FeeRecord) => {
    console.log(record);

    setSelectedStudent(record);
    setIsDetailsDialogOpen(true);
  };

  const handleAddInstallment = (record: FeeRecord) => {
    setSelectedStudent(record);
    setIsPaymentDialogOpen(true);
  };

  const handleUpdateDiscount = (record: FeeRecord) => {
    setSelectedStudent(record);
    setIsUpdateDiscountDialogOpen(true);
  };

  const handleSubmitDiscountUpdate = async (data: {
    discount: number;
    approvedBy: string;
    remarks: string;
  }) => {
    if (!selectedStudent) return;

    try {
      setUpdateDiscountLoading(true);
      const response = await updateFeesByDiscount(
        {
          studentRollNo: selectedStudent.studentRollNo,
          discount: data.discount,
          approvedBy: data.approvedBy,
          remarks: data.remarks,
        },
        EMAIL,
      );

      toast.success(response.message || "Discount updated successfully!");

      // Refresh the data
      const updatedRecords = await getAllFees(pageNumber, 50, dataStatusType);
      setFeeRecords(updatedRecords.data);

      setIsUpdateDiscountDialogOpen(false);
      setSelectedStudent(null);
    } catch (error: any) {
      console.error("Error updating discount:", error);
      toast.error(error.response?.data?.message || "Failed to update discount");
    } finally {
      setUpdateDiscountLoading(false);
    }
  };

  const handleDownloadReceipts = async () => {
    if (!downloadStartDate || !downloadEndDate || !downloadSessionYear) {
      toast.error("Please select start date, end date, and session year");
      return;
    }

    if (new Date(downloadStartDate) > new Date(downloadEndDate)) {
      toast.error("Start date must be before end date");
      return;
    }

    setIsDownloading(true);
    try {
      const blob = await downloadReceiptsByDateRange(
        downloadStartDate,
        downloadEndDate,
        downloadSessionYear,
      );

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipts_${downloadStartDate}_to_${downloadEndDate}_${downloadSessionYear}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Receipts downloaded successfully!");
      setShowDownloadDialog(false);
    } catch (error: any) {
      console.error("Error downloading receipts:", error);
      toast.error(
        error.response?.data?.message || "Failed to download receipts",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleExportACReceipts = async () => {
    if (!exportStartDate || !exportEndDate) {
      toast.error("Please select start date and end date");
      return;
    }

    const start = new Date(exportStartDate);
    const end = new Date(exportEndDate);

    if (start > end) {
      toast.error("Start date must be before or equal to end date");
      return;
    }

    // Check if date range exceeds 90 days
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 180) {
      toast.error("Date range cannot exceed 180 days");
      return;
    }

    setIsExporting(true);
    try {
      const blob = await exportACReceiptsByDateRange(
        exportStartDate,
        exportEndDate,
        exportType,
      );

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${exportType}_receipts_${exportStartDate}_to_${exportEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(`${exportType} receipts exported successfully!`);
      setShowExportACDialog(false);
      // Reset form
      setExportStartDate("");
      setExportEndDate("");
      setExportType("AC");
    } catch (error: any) {
      console.error("Error exporting AC/SM receipts:", error);
      const errorMessage = error.message || "Failed to export receipts";
      toast.error(errorMessage);
    } finally {
      setIsExporting(false);
    }
  };

  if (isFeeLoading) {
    return (
      <div className="w-full h-screen flex justify-center items-center flex-col">
        <RingLoader color="#139bab" size={120} />
        <b>Fee Loading...</b>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {["SUPER_ADMIN", "ACCOUNTS", "SUB_ACCOUNTS"].includes(ROLE) && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Fee Management</h1>
            <p className="text-gray-600">
              Track student fees and payment installments
            </p>
          </div>
          <div className="flex items-center gap-3">
            {["SUPER_ADMIN", "ACCOUNTS"].includes(ROLE) && (
              <div className="flex flex-row gap-4 items-center justify-center">
                <Button
                  onClick={() => setShowDownloadDialog(true)}
                  variant="outline"
                  className="flex items-center gap-2 bg-green-50 hover:bg-green-100 border-green-300 text-green-700"
                >
                  <Download className="h-4 w-4" />
                  Download Receipts
                </Button>
                <Button
                  onClick={() => setShowExportACDialog(true)}
                  variant="outline"
                  className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100 border-blue-300 text-blue-700"
                >
                  <Download className="h-4 w-4" />
                  Export AC/SM
                </Button>
              </div>
            )}

            <Button
              onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
              variant={showAdvancedSearch ? "default" : "outline"}
              className="flex items-center gap-2"
            >
              <Search className="h-4 w-4" />
              {showAdvancedSearch ? "Hide Search" : "Advanced Search"}
            </Button>
            <AddFeeRecordDialog
              isOpen={isAddDialogOpen}
              onOpenChange={setIsAddDialogOpen}
              onSubmit={handleAddFeeRecord}
            />
          </div>
        </div>
      )}

      {/* Advanced Search Panel */}
      {showAdvancedSearch && (
        <div className="bg-white border rounded-lg p-4 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Search Students</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Student Name</label>
              <Input
                placeholder="Enter student name..."
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                disabled={isSearching}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Mobile Number</label>
              <Input
                placeholder="Enter mobile number..."
                value={searchMobile}
                onChange={(e) => setSearchMobile(e.target.value)}
                disabled={isSearching}
                type="tel"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Session Year</label>
              <Select
                value={searchSessionYear}
                onValueChange={setSearchSessionYear}
                disabled={isSearching}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select session year" />
                </SelectTrigger>
                <SelectContent>
                  {sessionYears.map((session) => (
                    <SelectItem key={session._id} value={session.sessionYear}>
                      {session.sessionYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">&nbsp;</label>
              <div className="flex gap-2">
                <Button
                  onClick={handleAdvancedSearch}
                  disabled={
                    isSearching || !searchName.trim() || !searchSessionYear
                  }
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Search
                    </>
                  )}
                </Button>
                {isSearchMode && (
                  <Button
                    variant="outline"
                    onClick={handleClearSearch}
                    disabled={isSearching}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
          {isSearchMode && searchResults.length > 0 && (
            <div className="mt-3 text-sm text-green-600 font-medium">
              Found {searchResults.length} student(s) matching your search
            </div>
          )}
        </div>
      )}

      <FeeRecordsTable
        feeRecords={isSearchMode ? searchResults : feeRecords}
        onViewDetails={handleViewDetails}
        onAddInstallment={handleAddInstallment}
        onUpdateDiscount={handleUpdateDiscount}
        setDataStatusType={setDataStatusType}
        dataStatusType={dataStatusType}
        setPageNumber={setPageNumber}
      />

      <PaymentDialog
        isOpen={isPaymentDialogOpen}
        onOpenChange={setIsPaymentDialogOpen}
        selectedStudent={selectedStudent}
        onSubmit={handlePayment}
      />

      <FeeDetailsDialog
        isOpen={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        selectedStudent={selectedStudent}
        setSelectedStudent={setSelectedStudent}
      />

      {/* Success Dialog with Invoice Options */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-green-600 flex items-center gap-2">
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Payment Added Successfully!
            </DialogTitle>
            <DialogDescription>
              {selectedStudent && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm">
                    Payment for{" "}
                    <span className="font-semibold">
                      {selectedStudent.studentName ||
                        `Roll No: ${selectedStudent.studentRollNo}`}
                    </span>{" "}
                    has been recorded.
                  </p>
                  {latestSubmission && (
                    <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Amount:</span>
                        <span className="font-semibold">
                          ₹{latestSubmission.amount?.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Receipt:</span>
                        <span className="font-mono text-xs">
                          {latestSubmission.receiptNumber}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status:</span>
                        <span
                          className={`font-semibold ${
                            selectedStudent.status === "PAID"
                              ? "text-green-600"
                              : "text-yellow-600"
                          }`}
                        >
                          {selectedStudent.status}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </DialogDescription>
          </DialogHeader>

          {invoiceData && (
            <div className="space-y-3 mt-4">
              <p className="text-sm font-medium text-gray-700">
                Download or print invoice:
              </p>
              <div className="flex gap-3">
                <div className="flex-1">
                  <InstallmentInvoice
                    invoice={invoiceData}
                    selectedStudent={selectedStudent}
                    desc={`Fees Installment Submission`}
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button
              onClick={() => {
                setShowSuccessDialog(false);
                setInvoiceData(null);
                setLatestSubmission(null);
              }}
              className="w-full"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="w-full bg-white border-t border-gray-100 py-5 flex flex-row gap-8 items-center justify-center my-2">
        <div className="flex flex-row gap-4 items-center">
          <SquareChevronLeft
            className={`transition-all duration-150 ${
              pageNumber > 1
                ? "hover:cursor-pointer text-gray-400 hover:text-blue-600"
                : "text-gray-200 cursor-not-allowed"
            }`}
            size={28}
            strokeWidth={1.5}
            onClick={() => {
              if (pageNumber > 1) {
                setPageNumber(pageNumber - 1);
              }
            }}
          />
          <span className="text-sm text-gray-500 font-medium px-2">
            {pageNumber} <span className="text-gray-300 mx-1">/</span>{" "}
            {totalPages}
          </span>
          <SquareChevronRight
            onClick={() => {
              if (pageNumber < totalPages) {
                setPageNumber(pageNumber + 1);
              }
            }}
            className={`transition-all duration-150 ${
              pageNumber < totalPages
                ? "hover:cursor-pointer text-gray-400 hover:text-blue-600"
                : "text-gray-200 cursor-not-allowed"
            }`}
            size={28}
            strokeWidth={1.5}
          />
        </div>

        <div className="flex flex-row gap-2 items-center">
          <input
            type="number"
            ref={refe}
            placeholder="Go to..."
            className="text-sm px-3 py-1.5 w-24 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-gray-700 placeholder-gray-400 transition-colors"
          />
          <Button
            color="white"
            className="hover:cursor-pointer bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded-lg text-sm font-medium text-white transition-colors"
            onClick={() => {
              if (refe.current) {
                if (
                  Number(refe.current.value) > 0 &&
                  Number(refe.current.value) < totalPages
                ) {
                  setPageNumber(Number(refe.current?.value || 1));
                }
              }
            }}
          >
            Go
          </Button>
        </div>
      </div>

      {/* Update Discount Dialog */}
      <Dialog
        open={isUpdateDiscountDialogOpen}
        onOpenChange={setIsUpdateDiscountDialogOpen}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Discount</DialogTitle>
            <DialogDescription>
              Update the discount amount and approval details for{" "}
              {selectedStudent?.studentName ||
                `Roll No: ${selectedStudent?.studentRollNo}`}
            </DialogDescription>
          </DialogHeader>

          {selectedStudent && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleSubmitDiscountUpdate({
                  discount: Number(formData.get("discount")),
                  approvedBy: formData.get("approvedBy") as string,
                  remarks: (formData.get("remarks") as string) || "",
                });
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <label htmlFor="studentInfo" className="text-sm font-medium">
                  Student Details
                </label>
                <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Roll No:</span>
                    <span className="font-semibold">
                      {selectedStudent.studentRollNo}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Fees:</span>
                    <span className="font-semibold">
                      ₹{selectedStudent.totalFees?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Current Discount:</span>
                    <span className="font-semibold text-green-600">
                      ₹{selectedStudent.discount?.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Current Final Fees:</span>
                    <span className="font-semibold">
                      ₹{selectedStudent.finalFees?.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="discount" className="text-sm font-medium">
                  New Discount Amount *
                </label>
                <Input
                  id="discount"
                  name="discount"
                  type="number"
                  required
                  defaultValue={selectedStudent.discount}
                  min="0"
                  max={selectedStudent.totalFees}
                  step="1"
                  placeholder="Enter new discount amount"
                />
                <p className="text-xs text-gray-500">
                  Final Fees will be calculated as: Total Fees - Discount
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="approvedBy" className="text-sm font-medium">
                  Approved By *
                </label>
                <select
                  id="approvedBy"
                  name="approvedBy"
                  required
                  defaultValue={selectedStudent.approvedBy || ""}
                  className="
                    w-full h-10
                    rounded-lg border border-gray-300 bg-white
                    px-3 text-sm text-gray-800
                    shadow-sm
                    focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                    hover:border-gray-400
                    disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
                  "
                >
                  <option value="">— Select Approver —</option>
                  {DISCOUNT_APPROVERS.map((approver) => (
                    <option key={approver.name} value={approver.name}>
                      {approver.name?.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="remarks" className="text-sm font-medium">
                  Remarks
                </label>
                <textarea
                  id="remarks"
                  name="remarks"
                  rows={3}
                  defaultValue={selectedStudent.remarks || ""}
                  placeholder="Enter remarks / reason for discount"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 hover:border-gray-400 resize-none"
                />
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsUpdateDiscountDialogOpen(false)}
                  disabled={updateDiscountLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateDiscountLoading}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {updateDiscountLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Discount"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Download Receipts Dialog */}
      <Dialog open={showDownloadDialog} onOpenChange={setShowDownloadDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Download Receipts by Date Range
            </DialogTitle>
            <DialogDescription>
              Select date range and session year to download receipts report
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date *</label>
              <Input
                type="date"
                value={downloadStartDate}
                onChange={(e) => setDownloadStartDate(e.target.value)}
                disabled={isDownloading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date *</label>
              <Input
                type="date"
                value={downloadEndDate}
                onChange={(e) => setDownloadEndDate(e.target.value)}
                disabled={isDownloading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Session Year *</label>
              <Select
                value={downloadSessionYear}
                onValueChange={setDownloadSessionYear}
                disabled={isDownloading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select session year" />
                </SelectTrigger>
                <SelectContent>
                  {sessionYears.map((session) => (
                    <SelectItem key={session._id} value={session.sessionYear}>
                      {session.sessionYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDownloadDialog(false)}
              disabled={isDownloading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDownloadReceipts}
              disabled={
                isDownloading ||
                !downloadStartDate ||
                !downloadEndDate ||
                !downloadSessionYear
              }
              className="bg-green-600 hover:bg-green-700"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export AC/SM Receipts Dialog */}
      <Dialog open={showExportACDialog} onOpenChange={setShowExportACDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export AC/SM Series Receipts
            </DialogTitle>
            <DialogDescription>
              Select receipt type and date range to export (max 90 days)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Receipt Type *</label>
              <Select
                value={exportType}
                onValueChange={(value: "AC" | "SM") => setExportType(value)}
                disabled={isExporting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select receipt type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AC">AC Series</SelectItem>
                  <SelectItem value="SM">SM Series</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date *</label>
              <Input
                type="date"
                value={exportStartDate}
                onChange={(e) => setExportStartDate(e.target.value)}
                disabled={isExporting}
                max={exportEndDate || undefined}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date *</label>
              <Input
                type="date"
                value={exportEndDate}
                onChange={(e) => setExportEndDate(e.target.value)}
                disabled={isExporting}
                min={exportStartDate || undefined}
              />
              {exportStartDate &&
                exportEndDate &&
                (() => {
                  const start = new Date(exportStartDate);
                  const end = new Date(exportEndDate);
                  const diffTime = Math.abs(end.getTime() - start.getTime());
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  return (
                    <p
                      className={`text-xs ${diffDays > 180 ? "text-red-500" : "text-gray-500"}`}
                    >
                      Selected range: {diffDays} days{" "}
                      {diffDays > 180 && "(exceeds 180 day limit)"}
                    </p>
                  );
                })()}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowExportACDialog(false);
                setExportStartDate("");
                setExportEndDate("");
                setExportType("AC");
              }}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleExportACReceipts}
              disabled={isExporting || !exportStartDate || !exportEndDate}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isExporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
