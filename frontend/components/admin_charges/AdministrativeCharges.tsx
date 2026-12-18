"use client";

import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import {
  exportAdminChargesDataAPI,
  fetchAdminChargesDataAPI,
  submitAdminChargesDataAPI,
  updateAdminChargesDataAPI,
} from "../../server/admincharges";
import {
  SquareChevronLeft,
  SquareChevronRight,
  Search,
  X,
  Plus,
  Edit,
  Loader2,
  Download,
  RefreshCw,
} from "lucide-react";
import { RingLoader } from "react-spinners";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Badge } from "../ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
// import { AddPaymentModal } from "./AddPaymentModal";
// import { UpdatePaymentModal } from "./UpdatePaymentModal";
import { AddPaymentModal } from "./AddPaymentModal";
import { UpdatePaymentModal } from "./UpdatePaymentModal";
import AdminChargesInvoice from "../invoices/AdminChargesInvoice";

// Types
interface AdminChargeRecord {
  _id: string;
  rollNo: number;
  qrCodeNumber: string;
  name: string;
  mobileNumber: string;
  course: string;
  paymentStatus: "PENDING_CONFIRMATION" | "PAID" | "FAILED";
  chargedFor?: string;
  payment: {
    amount: number;
    mode: string;
    dateOfReceipt: string;
    receiptNumber: string;
    UTR?: string;
    updatedBy: string;
    GST_INFO: {
      CGST: number;
      SGST: number;
      TAXABLE_VALUE: number;
    };
  };
  dateAndTimeIST: string;
}

interface FilterState {
  rollNo: string;
  startDate: string;
  endDate: string;
}

export const AdminChargesTable = () => {
  const [records, setRecords] = useState<AdminChargeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] =
    useState<AdminChargeRecord | null>(null);

  // Export dialog state
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const goToPageRef = useRef<HTMLInputElement>(null);

  const EMAIL = useSelector((state: any) => state.auth.email);
  const ROLE = useSelector((state: any) => state.auth.role);

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const [filters, setFilters] = useState<FilterState>({
    rollNo: "",
    startDate: getTodayDate(),
    endDate: getTodayDate(),
  });

  const [appliedFilters, setAppliedFilters] = useState<FilterState>({
    rollNo: "",
    startDate: getTodayDate(),
    endDate: getTodayDate(),
  });

  // Fetch data
  const fetchData = async (page: number = 1) => {
    setIsLoading(true);
    try {
      const response = await fetchAdminChargesDataAPI(appliedFilters, page, 10);
      console.log(response);

      setRecords(response.data);
      setPageNumber(response.currentPage);
      setTotalPages(response.totalPages);
      setTotalRecords(response.totalRecords);
    } catch (error) {
      console.error("Error fetching admin charges:", error);
      toast.error("Failed to fetch administrative charges");
    } finally {
      setIsLoading(false);
    }
  };

  // Initial data load - today's data
  useEffect(() => {
    fetchData(1);
  }, [appliedFilters, pageNumber]);

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters });
    console.log(appliedFilters);

    setPageNumber(1);
  };

  const handleResetFilters = () => {
    const todayFilters = {
      rollNo: "",
      startDate: getTodayDate(),
      endDate: getTodayDate(),
    };
    setFilters(todayFilters);
    setAppliedFilters(todayFilters);
    setPageNumber(1);
  };

  const handleAddPayment = async (paymentData: {
    rollNo: number;
    amount: number;
    mode: string;
    UTR?: string;
    chargedFor: string;
  }) => {
    try {
      const payload = {
        ...paymentData,
        email: EMAIL,
      };

      const response = await submitAdminChargesDataAPI(payload);

      // Auto-close modal and refresh data after successful API call
      toast.success(response?.message || "Payment added successfully!");
      setIsAddModalOpen(false); // Always close modal after API success
      fetchData(pageNumber); // Refresh current page
    } catch (error: any) {
      console.error("Error adding payment:", error);
      toast.error(error.response?.data?.message || "Failed to add payment");
    }
  };

  const handleUpdatePayment = async (paymentData: {
    amount: number;
    mode: string;
    UTR?: string;
    chargedFor: string;
  }) => {
    if (!selectedRecord) return;

    try {
      const payload = {
        qrCodeNumber: selectedRecord.qrCodeNumber,
        email: EMAIL,
        ...paymentData,
      };

      const response = await updateAdminChargesDataAPI(payload);

      // Auto-close modal and refresh data after successful API call
      toast.success(response?.message || "Payment updated successfully!");
      setIsUpdateModalOpen(false); // Always close modal after API success
      setSelectedRecord(null); // Clear selected record
      fetchData(pageNumber); // Refresh current page
    } catch (error: any) {
      console.error("Error updating payment:", error);
      toast.error(error.response?.data?.message || "Failed to update payment");
    }
  };

  const handleUpdateClick = (record: AdminChargeRecord) => {
    setSelectedRecord(record);
    setIsUpdateModalOpen(true);
  };

  const handleRefresh = () => {
    fetchData(pageNumber);
    toast.success("Data refreshed!");
  };

  const handleExportData = async () => {
    if (!exportStartDate || !exportEndDate) {
      toast.error("Please select both start and end dates");
      return;
    }

    if (new Date(exportStartDate) > new Date(exportEndDate)) {
      toast.error("Start date must be before end date");
      return;
    }

    setIsExporting(true);
    try {
      const response = await exportAdminChargesDataAPI(
        exportStartDate,
        exportEndDate,
      );
      // console.log(response);

      let blob;

      // Check if response is already a blob or if it has a blob method
      if (response instanceof Blob) {
        blob = response;
      } else if (response && typeof response.blob === "function") {
        blob = await response.blob();
      } else if (response && response.data instanceof Blob) {
        blob = response.data;
      } else {
        // If response is raw data, create blob manually
        blob = new Blob([response], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Admin_Charges_${exportStartDate}_to_${exportEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Data exported successfully!");
      setShowExportDialog(false);
      setExportStartDate("");
      setExportEndDate("");
    } catch (error: any) {
      console.error("Error exporting data:", error);
      toast.error(error.message || "Failed to export data");
    } finally {
      setIsExporting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            Paid
          </Badge>
        );
      case "PENDING_CONFIRMATION":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
            Pending
          </Badge>
        );
      case "FAILED":
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            Failed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (isLoading && records.length === 0) {
    return (
      <div className="w-full h-screen flex justify-center items-center flex-col">
        <RingLoader color="#139bab" size={120} />
        <b>Loading Administrative Charges...</b>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Administrative Charges
          </h1>
          <p className="text-gray-600">
            Manage administrative charges and payments
          </p>
        </div>
        {["SUPER_ADMIN", "ACCOUNTS", "SUB_ACCOUNTS"].includes(ROLE) && (
          <div className="flex items-center gap-3">
            <Button
              onClick={handleRefresh}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            {["SUPER_ADMIN", "ACCOUNTS"].includes(ROLE) && (
              <Button
                onClick={() => setShowExportDialog(true)}
                variant="outline"
                className="flex items-center gap-2 bg-green-50 hover:bg-green-100 border-green-300 text-green-700"
              >
                <Download className="h-4 w-4" />
                Export
              </Button>
            )}

            <Button
              onClick={() => setShowFilters(!showFilters)}
              variant={showFilters ? "default" : "outline"}
              className="flex items-center gap-2"
            >
              <Search className="h-4 w-4" />
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Button>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Payment
            </Button>
          </div>
        )}
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white border rounded-lg p-4 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Filter Records</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Roll Number</label>
              <Input
                type="number"
                placeholder="Enter roll number..."
                value={filters.rollNo}
                onChange={(e) =>
                  setFilters({ ...filters, rollNo: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date</label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) =>
                  setFilters({ ...filters, startDate: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">End Date</label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) =>
                  setFilters({ ...filters, endDate: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">&nbsp;</label>
              <div className="flex gap-2">
                <Button
                  onClick={handleApplyFilters}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  <Search className="mr-2 h-4 w-4" />
                  Apply
                </Button>
                <Button variant="outline" onClick={handleResetFilters}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-3 text-sm text-gray-600">
            Total Records: <span className="font-medium">{totalRecords}</span>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white border rounded-lg shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Roll No</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Mobile</TableHead>
                {/* <TableHead>Course</TableHead> */}
                <TableHead>Status</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Charged For</TableHead>
                <TableHead>Date (IST)</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={15}
                    className="text-center py-8 text-gray-500"
                  >
                    No administrative charges found
                  </TableCell>
                </TableRow>
              ) : (
                records.map((record) => (
                  <TableRow key={record._id}>
                    <TableCell className="font-medium">
                      {record?.rollNo}
                    </TableCell>
                    <TableCell>{record?.name || "-"}</TableCell>
                    <TableCell>{record?.mobileNumber || "-"}</TableCell>
                    {/* <TableCell>{record?.course || "-"}</TableCell> */}
                    <TableCell>
                      {getStatusBadge(record.paymentStatus)}
                    </TableCell>
                    <TableCell>
                      ₹{record?.payment?.amount?.toLocaleString()}
                    </TableCell>
                    <TableCell>{record?.payment?.mode}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {record?.chargedFor ?? "-"}
                    </TableCell>

                    <TableCell className="text-xs">
                      {record?.dateAndTimeIST}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          disabled={
                            record.paymentStatus !== "PENDING_CONFIRMATION"
                          }
                          variant="outline"
                          onClick={() => handleUpdateClick(record)}
                          className="h-8 px-2"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        {/* <Button
                          size="sm"
                          disabled={
                            record.paymentStatus === "PENDING_CONFIRMATION"
                          }
                          variant="outline"
                          // onClick={() => handleDownloadClick(record)}
                          className="h-8 px-2"
                        >
                          <Download className="h-3 w-3" /> Download Invoice
                        </Button> */}
                        <AdminChargesInvoice invoice={record} />
                        {/* Placeholder for future actions */}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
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
                fetchData(pageNumber - 1);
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
                fetchData(pageNumber + 1);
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
            ref={goToPageRef}
            placeholder="Go to..."
            className="text-sm px-3 py-1.5 w-24 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-gray-700 placeholder-gray-400 transition-colors"
          />
          <Button
            className="hover:cursor-pointer bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded-lg text-sm font-medium text-white transition-colors"
            onClick={() => {
              if (goToPageRef.current) {
                const targetPage = Number(goToPageRef.current.value);
                if (targetPage > 0 && targetPage <= totalPages) {
                  setPageNumber(targetPage);
                  fetchData(targetPage);
                }
              }
            }}
          >
            Go
          </Button>
        </div>
      </div>

      {/* Modals */}
      <AddPaymentModal
        isOpen={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onSubmit={handleAddPayment}
      />

      <UpdatePaymentModal
        isOpen={isUpdateModalOpen}
        onOpenChange={setIsUpdateModalOpen}
        onSubmit={handleUpdatePayment}
        selectedRecord={selectedRecord}
      />

      {/* Export Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Administrative Charges
            </DialogTitle>
            <DialogDescription>
              Select date range to export administrative charges data to Excel
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date *</label>
              <Input
                type="date"
                value={exportStartDate}
                onChange={(e) => setExportStartDate(e.target.value)}
                disabled={isExporting}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date *</label>
              <Input
                type="date"
                value={exportEndDate}
                onChange={(e) => setExportEndDate(e.target.value)}
                disabled={isExporting}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowExportDialog(false);
                setExportStartDate("");
                setExportEndDate("");
              }}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleExportData}
              disabled={isExporting || !exportStartDate || !exportEndDate}
              className="bg-green-600 hover:bg-green-700"
            >
              {isExporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export Excel
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminChargesTable;
