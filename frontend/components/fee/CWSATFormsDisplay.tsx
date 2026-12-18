"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  getCwsatForms,
  getCwsatSessionDetails,
  updateCWSATPayment,
  exportCwsatDetails,
  searchCwsatStudents,
} from "@/server/sessions";
import {
  CWSATFormsResponse,
  SessionDetailsResponse,
  CWSATForm,
  SessionYear,
} from "@/types/cwsat";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
  Filter,
  FileText,
  Users,
  Download,
  RotateCcw,
  X,
  CreditCard,
  Banknote,
  FileSpreadsheet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import InvoiceModal from "@/components/invoices/InvoiceModal";
import { Invoice } from "@/types/payment";

interface SearchFilters {
  formNumber: string;
  studentName: string;
  mobileNumber: string;
  fatherName: string;
  motherName: string;
}

const initialSearchFilters: SearchFilters = {
  formNumber: "",
  studentName: "",
  mobileNumber: "",
  fatherName: "",
  motherName: "",
};

export default function CWSATFormsDisplay() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit] = useState(20);
  const [formsData, setFormsData] = useState<CWSATFormsResponse | null>(null);
  const role = useSelector((state: RootState) => state.auth.role);

  // Search Filter state
  const [searchFilters, setSearchFilters] =
    useState<SearchFilters>(initialSearchFilters);
  const [activeSearchFilters, setActiveSearchFilters] =
    useState<SearchFilters | null>(null);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searching, setSearching] = useState(false);
  const [isSearchCollapsed, setIsSearchCollapsed] = useState(false);

  // Export Modal state
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportStartDate, setExportStartDate] = useState<string>("");
  const [exportEndDate, setExportEndDate] = useState<string>("");
  const [exportSessionYear, setExportSessionYear] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  // Payment modal states
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const MAIL = useSelector((state: RootState) => state.auth.email);
  const [selectedForm, setSelectedForm] = useState<CWSATForm | null>(null);
  const [paymentMode, setPaymentMode] = useState<"offline" | "online" | null>(
    null,
  );
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [utrNumber, setUtrNumber] = useState<string>("");
  const [onlinePaymentMethod, setOnlinePaymentMethod] = useState<string>("");
  const [processingPayment, setProcessingPayment] = useState(false);

  // Invoice modal states
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [currentInvoice, setCurrentInvoice] = useState<Invoice | null>(null);

  // Fetch session years on mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse = await getCwsatSessionDetails();

        if (response.success && response.data?.ALL_SESSIONS) {
          const years = response.data.ALL_SESSIONS.map(
            (session: SessionYear) => session.sessionYear,
          );
          setSessionYears(years);
          if (years.length > 0) {
            setSelectedSessionYear(years[0]);
            setExportSessionYear(years[0]);
          }
        }
      } catch (error: any) {
        toast({
          title: "Error",
          description:
            error.response?.data?.message || "Failed to fetch session years",
          variant: "destructive",
        });
      }
    };

    fetchSessionYears();
  }, [toast]);

  // Set default export dates when startDate/endDate/sessionYear change
  useEffect(() => {
    if (startDate) setExportStartDate(startDate);
    if (endDate) setExportEndDate(endDate);
    if (selectedSessionYear) setExportSessionYear(selectedSessionYear);
  }, [startDate, endDate, selectedSessionYear]);

  // Fetch regular forms for the selected session year
  const fetchForms = async (pageToFetch: number = currentPage) => {
    if (!selectedSessionYear) {
      toast({
        title: "Validation Error",
        description: "Please select a session year",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response: CWSATFormsResponse = await getCwsatForms(
        selectedSessionYear,
        startDate || "",
        endDate || "",
        pageToFetch,
        pageLimit,
      );

      if (response.success) {
        setFormsData(response);
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to fetch forms",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch CWSAT forms",
        variant: "destructive",
      });
      setFormsData(null);
    } finally {
      setLoading(false);
    }
  };

  // Execute server-side search
  const executeSearch = async (pageToFetch: number, filters: SearchFilters) => {
    setSearching(true);
    setLoading(true);
    try {
      const response = await searchCwsatStudents({
        formNumber: filters.formNumber,
        studentName: filters.studentName,
        mobileNumber: filters.mobileNumber,
        fatherName: filters.fatherName,
        motherName: filters.motherName,
        sessionYear: selectedSessionYear || undefined,
        page: pageToFetch,
        limit: pageLimit,
      });

      if (response.success) {
        setFormsData(response);
        setIsSearchActive(true);
        setActiveSearchFilters(filters);
      } else {
        toast({
          title: "Search Error",
          description: response.message || "No matching forms found",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Search Failed",
        description:
          error.response?.data?.message ||
          error.message ||
          "Failed to search CWSAT students",
        variant: "destructive",
      });
    } finally {
      setSearching(false);
      setLoading(false);
    }
  };

  // Handle Search Submission
  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const hasAtLeastOne =
      searchFilters.formNumber.trim() !== "" ||
      searchFilters.studentName.trim() !== "" ||
      searchFilters.mobileNumber.trim() !== "" ||
      searchFilters.fatherName.trim() !== "" ||
      searchFilters.motherName.trim() !== "";

    if (!hasAtLeastOne) {
      toast({
        title: "Validation Error",
        description:
          "Please enter at least one search parameter (Form Number, Student Name, Mobile Number, Father's Name, or Mother's Name)",
        variant: "destructive",
      });
      return;
    }

    setCurrentPage(1);
    executeSearch(1, searchFilters);
  };

  // Clear / Exit Search
  const handleClearSearch = () => {
    setSearchFilters(initialSearchFilters);
    setActiveSearchFilters(null);
    setIsSearchActive(false);
    setCurrentPage(1);
    if (selectedSessionYear) {
      fetchForms(1);
    }
  };

  // Auto-fetch when session year or date changes (only if search is inactive)
  useEffect(() => {
    if (selectedSessionYear && !isSearchActive) {
      setCurrentPage(1);
      fetchForms(1);
    }
  }, [selectedSessionYear, startDate, endDate]);

  // Page navigation
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    if (isSearchActive && activeSearchFilters) {
      executeSearch(newPage, activeSearchFilters);
    } else {
      fetchForms(newPage);
    }
  };

  // Handle Export to Excel
  const handleExportExcel = async () => {
    if (!exportStartDate || !exportEndDate) {
      toast({
        title: "Validation Error",
        description: "Please select both Start Date and End Date (YYYY-MM-DD)",
        variant: "destructive",
      });
      return;
    }

    if (new Date(exportStartDate) > new Date(exportEndDate)) {
      toast({
        title: "Validation Error",
        description: "Start Date cannot be after End Date",
        variant: "destructive",
      });
      return;
    }

    setExporting(true);
    try {
      const response = await exportCwsatDetails({
        startDate: exportStartDate,
        endDate: exportEndDate,
        sessionYear:
          exportSessionYear && exportSessionYear !== "all"
            ? exportSessionYear
            : undefined,
      });

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `CWSAT_Details_${exportStartDate}_to_${exportEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: "CWSAT details exported to Excel successfully!",
      });
      setExportModalOpen(false);
    } catch (error: any) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description:
          error?.message ||
          error?.response?.data?.message ||
          "Failed to export CWSAT details",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const formsList = formsData?.data?.forms || [];

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Convert CWSAT form to invoice format
  const convertToInvoice = (form: CWSATForm): Invoice => {
    const gstRate = 0.18;
    const amount = form.payment?.amount || 0;
    const taxableValue = amount / (1 + gstRate);
    const cgst = taxableValue * 0.09;
    const sgst = taxableValue * 0.09;

    return {
      name: form.name || "N/A",
      invoiceNo: form.payment?.receiptNumber || "N/A",
      rollNumber: form.cwsatFormNumber || "N/A",
      paymentID: form.payment?.UTR || "N/A",
      batch: "CWSAT",
      amount: amount.toString(),
      date: form.payment?.dateOfReceipt
        ? new Date(form.payment.dateOfReceipt).toISOString()
        : new Date().toISOString(),
      address: form.address || "N/A",
      GST: {
        CGST: parseFloat(cgst.toFixed(2)),
        SGST: parseFloat(sgst.toFixed(2)),
        TAXABLE_VALUE: parseFloat(taxableValue.toFixed(2)),
        TOTAL_AMT_BF_TAX: parseFloat(taxableValue.toFixed(2)),
      },
      mode: form.payment?.mode === "online" ? "ONLINE" : "OFFLINE/CASH",
      desc: `CWSAT Exam Fee - ${form.targetClass}`,
      course: "CWSAT",
    };
  };

  const handlePrintInvoice = (form: CWSATForm) => {
    const invoice = convertToInvoice(form);
    setCurrentInvoice(invoice);
    setShowInvoiceModal(true);
  };

  const handlePayClick = (form: CWSATForm) => {
    setSelectedForm(form);
    setPaymentMode(null);
    setPaymentAmount("");
    setUtrNumber("");
    setOnlinePaymentMethod("");
    setPaymentModalOpen(true);
  };

  const handleConfirmPayment = async () => {
    if (!selectedForm || !paymentMode) return;

    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (paymentMode === "online") {
      if (!onlinePaymentMethod) {
        toast({
          title: "Validation Error",
          description: "Please select payment method",
          variant: "destructive",
        });
        return;
      }
      if (!utrNumber.trim()) {
        toast({
          title: "Validation Error",
          description: "Please enter UTR number for online payment",
          variant: "destructive",
        });
        return;
      }
    }

    setProcessingPayment(true);
    try {
      const paymentUpdateObj = {
        cwsatFormNumber: selectedForm.cwsatFormNumber,
        amount: parseFloat(paymentAmount),
        mode: paymentMode === "offline" ? false : true,
        utr: paymentMode === "online" ? utrNumber : undefined,
        paymentMethod:
          paymentMode === "online"
            ? `OFFLINE/${onlinePaymentMethod}`.toUpperCase()
            : `OFFLINE/CASH`,
        mail: MAIL,
      };

      await updateCWSATPayment(paymentUpdateObj);

      toast({
        title: "Success",
        description: `Payment of ${formatAmount(
          parseFloat(paymentAmount),
        )} processed successfully`,
      });
      setSelectedForm(null);
      setPaymentMode(null);
      setPaymentAmount("");
      setUtrNumber("");
      setOnlinePaymentMethod("");
      setPaymentModalOpen(false);

      if (isSearchActive && activeSearchFilters) {
        executeSearch(currentPage, activeSearchFilters);
      } else {
        fetchForms(currentPage);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to process payment",
        variant: "destructive",
      });
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header Banner */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader className="bg-[#139bab] text-white rounded-t-lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <FileText className="h-7 w-7 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">
                  CWSAT Forms
                </CardTitle>
                <p className="text-blue-100 text-sm">
                  View, search, manage, and export student CWSAT forms
                </p>
              </div>
            </div>

            {["STORE_ADMIN", "SUPER_ADMIN", "ACCOUNTS"].includes(role) && (
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => setExportModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export to Excel
                </Button>
                <div className="hidden md:block">
                  <Users className="h-14 w-14 text-white/80" />
                </div>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Search Filter Card */}
      <Card className="border border-blue-100 shadow-sm transition-all duration-200">
        <CardHeader
          onClick={() => setIsSearchCollapsed((prev) => !prev)}
          className="pb-3 bg-blue-50/50 rounded-t-lg cursor-pointer select-none hover:bg-blue-100/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-blue-900 flex items-center gap-2">
              <Search className="h-4 w-4 text-blue-600" />
              Search CWSAT Students
              {isSearchActive && (
                <Badge className="bg-blue-600 text-white hover:bg-blue-600 text-[10px] py-0 px-1.5 font-normal">
                  Active
                </Badge>
              )}
            </CardTitle>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-blue-600 font-medium">
                * At least one parameter is required
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSearchCollapsed((prev) => !prev);
                }}
                className="h-8 w-8 p-0 text-blue-700 hover:text-blue-900 hover:bg-blue-100/60"
                aria-label={
                  isSearchCollapsed ? "Expand Search" : "Collapse Search"
                }
              >
                {isSearchCollapsed ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          {!isSearchCollapsed && (
            <CardDescription className="text-xs text-gray-500 mt-1">
              Search across all CWSAT records by student name, form number,
              mobile number, father name, or mother name. You can fill multiple
              fields at once.
            </CardDescription>
          )}
        </CardHeader>
        {!isSearchCollapsed && (
          <CardContent className="pt-4">
            <form onSubmit={handleSearchSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {/* Student Name */}
                <div className="space-y-1">
                  <Label
                    htmlFor="search-studentName"
                    className="text-xs font-medium"
                  >
                    Student Name
                  </Label>
                  <Input
                    id="search-studentName"
                    placeholder="e.g., ARYAN"
                    value={searchFilters.studentName}
                    onChange={(e) =>
                      setSearchFilters({
                        ...searchFilters,
                        studentName: e.target.value,
                      })
                    }
                    className="h-9 text-sm"
                  />
                </div>

                {/* Form Number */}
                <div className="space-y-1">
                  <Label
                    htmlFor="search-formNumber"
                    className="text-xs font-medium"
                  >
                    Form Number
                  </Label>
                  <Input
                    id="search-formNumber"
                    placeholder="e.g., CW2026..."
                    value={searchFilters.formNumber}
                    onChange={(e) =>
                      setSearchFilters({
                        ...searchFilters,
                        formNumber: e.target.value,
                      })
                    }
                    className="h-9 text-sm"
                  />
                </div>

                {/* Mobile Number */}
                <div className="space-y-1">
                  <Label
                    htmlFor="search-mobileNumber"
                    className="text-xs font-medium"
                  >
                    Mobile Number
                  </Label>
                  <Input
                    id="search-mobileNumber"
                    placeholder="e.g., 9876543210"
                    value={searchFilters.mobileNumber}
                    onChange={(e) =>
                      setSearchFilters({
                        ...searchFilters,
                        mobileNumber: e.target.value,
                      })
                    }
                    className="h-9 text-sm"
                  />
                </div>

                {/* Father Name */}
                <div className="space-y-1">
                  <Label
                    htmlFor="search-fatherName"
                    className="text-xs font-medium"
                  >
                    Father Name
                  </Label>
                  <Input
                    id="search-fatherName"
                    placeholder="e.g., Ramesh"
                    value={searchFilters.fatherName}
                    onChange={(e) =>
                      setSearchFilters({
                        ...searchFilters,
                        fatherName: e.target.value,
                      })
                    }
                    className="h-9 text-sm"
                  />
                </div>

                {/* Mother Name */}
                <div className="space-y-1">
                  <Label
                    htmlFor="search-motherName"
                    className="text-xs font-medium"
                  >
                    Mother Name
                  </Label>
                  <Input
                    id="search-motherName"
                    placeholder="e.g., Sunita"
                    value={searchFilters.motherName}
                    onChange={(e) =>
                      setSearchFilters({
                        ...searchFilters,
                        motherName: e.target.value,
                      })
                    }
                    className="h-9 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                {isSearchActive && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearSearch}
                    className="h-9 text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear Search
                  </Button>
                )}
                <Button
                  type="submit"
                  size="sm"
                  disabled={searching || loading}
                  className="bg-blue-600 hover:bg-blue-700 h-9 text-xs px-4 flex items-center gap-1.5"
                >
                  {searching ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="h-3.5 w-3.5" />
                      Search
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        )}
      </Card>

      {/* Session & Date Filters (for browsing) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Browse by Session & Date Range
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Session Year
              </label>
              <Select
                value={selectedSessionYear}
                onValueChange={(val) => {
                  setSelectedSessionYear(val);
                  if (isSearchActive) {
                    setIsSearchActive(false);
                    setActiveSearchFilters(null);
                  }
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Select session year" />
                </SelectTrigger>
                <SelectContent>
                  {sessionYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Start Date (Optional)
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                End Date (Optional)
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Search Banner */}
      {isSearchActive && activeSearchFilters && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 rounded-lg flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className="bg-blue-600 text-white hover:bg-blue-600">
              Active Search
            </Badge>
            <span className="text-xs sm:text-sm">
              Showing results for:{" "}
              <strong>
                {[
                  activeSearchFilters.studentName &&
                    `Student: "${activeSearchFilters.studentName}"`,
                  activeSearchFilters.formNumber &&
                    `Form: "${activeSearchFilters.formNumber}"`,
                  activeSearchFilters.mobileNumber &&
                    `Mobile: "${activeSearchFilters.mobileNumber}"`,
                  activeSearchFilters.fatherName &&
                    `Father: "${activeSearchFilters.fatherName}"`,
                  activeSearchFilters.motherName &&
                    `Mother: "${activeSearchFilters.motherName}"`,
                ]
                  .filter(Boolean)
                  .join(" | ")}
              </strong>
              {formsData?.data?.pagination &&
                ` (${formsData.data.pagination.totalRecords} form(s) found)`}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearSearch}
            className="text-blue-700 hover:text-blue-900 hover:bg-blue-100 h-8 px-2 text-xs flex items-center gap-1"
          >
            <X className="h-3.5 w-3.5" />
            Exit Search
          </Button>
        </div>
      )}

      {/* Forms Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle>CWSAT Forms</CardTitle>
              <CardDescription className="text-xs text-gray-500 mt-1">
                {isSearchActive
                  ? `Search results: Showing ${formsList.length} of ${
                      formsData?.data?.pagination?.totalRecords ??
                      formsList.length
                    } matching forms`
                  : formsData &&
                    `Showing ${formsList.length} of ${
                      formsData.data.counts?.totalFormsInSession ??
                      formsData.data.pagination?.totalRecords ??
                      formsList.length
                    } forms in session ${selectedSessionYear}`}
              </CardDescription>
            </div>
            {["STORE_ADMIN", "SUPER_ADMIN", "ACCOUNTS"].includes(role) &&
              formsList.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExportModalOpen(true)}
                  className="text-xs h-8 flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                  Export Range
                </Button>
              )}
            {/* {formsList.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExportModalOpen(true)}
                className="text-xs h-8 flex items-center gap-1.5 self-start sm:self-auto"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                Export Range
              </Button>
            )} */}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-sm text-gray-600">
                {searching ? "Searching forms..." : "Loading forms..."}
              </span>
            </div>
          ) : formsList.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {isSearchActive
                ? "No CWSAT forms found matching your search criteria."
                : "No forms found for the selected criteria."}
            </div>
          ) : (
            <>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Form Number
                      </TableHead>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Course / Test Date
                      </TableHead>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Student Name / Contact
                      </TableHead>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Center
                      </TableHead>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Parents (Father / Mother)
                      </TableHead>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Amount / Receipt
                      </TableHead>
                      <TableHead className="font-bold text-black whitespace-nowrap">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formsList.map((form: CWSATForm) => (
                      <TableRow key={form._id}>
                        <TableCell className="text-brand-d font-bold whitespace-nowrap">
                          {form.cwsatFormNumber}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <p className="font-medium text-sm">
                            {form.targetClass || "-"}
                          </p>
                          <p className="text-xs font-semibold text-gray-600">
                            {formatDate(form.dateOfTest)}
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <p className="font-medium text-sm">
                            {form.name?.toUpperCase() || "-"}
                          </p>
                          <p className="text-xs font-semibold text-gray-600">
                            {form.mobileNumber
                              ? form.mobileNumber
                                  .slice(
                                    Math.max(0, form.mobileNumber.length - 4),
                                  )
                                  .padStart(10, "*")
                              : "-"}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs">
                          {form.centerAllocated
                            ? form.centerAllocated
                                .split(" ")
                                .splice(0, 4)
                                .join(" ")
                                .toUpperCase()
                            : "Not Allocated"}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <p className="text-sm font-medium">
                            {form.fatherName
                              ? form.fatherName.toUpperCase()
                              : "-"}
                          </p>
                          {form.motherName && (
                            <p className="text-xs text-gray-500">
                              M: {form.motherName.toUpperCase()}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <p className="text-center font-medium text-sm">
                            {form.payment?.amount
                              ? formatAmount(form.payment.amount)
                              : "-"}
                          </p>
                          <p className="text-xs font-semibold text-center text-gray-600">
                            {form.payment?.receiptNumber || "-"}
                          </p>
                        </TableCell>
                        <TableCell className="font-mono text-xs whitespace-nowrap">
                          {form.feesStatus !== "PAID" ? (
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handlePayClick(form);
                              }}
                            >
                              Pay
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handlePrintInvoice(form);
                              }}
                              className="border-brand-d"
                            >
                              Print Invoice
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {formsData && formsData.data.pagination && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
                  <div className="text-xs sm:text-sm text-muted-foreground">
                    Page {formsData.data.pagination.currentPage} of{" "}
                    {formsData.data.pagination.totalPages || 1} (
                    {formsData.data.pagination.totalRecords} total records)
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handlePageChange(Math.max(1, currentPage - 1))
                      }
                      disabled={
                        !formsData.data.pagination.hasPrevPage ||
                        currentPage <= 1 ||
                        loading
                      }
                      className="h-8 text-xs"
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <span className="text-xs font-medium px-2">
                      {formsData.data.pagination.currentPage}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={
                        !formsData.data.pagination.hasNextPage ||
                        currentPage >= formsData.data.pagination.totalPages ||
                        loading
                      }
                      className="h-8 text-xs"
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Export to Excel Dialog */}
      <Dialog open={exportModalOpen} onOpenChange={setExportModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              Export CWSAT Details to Excel
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Download student CWSAT records into an Excel (.xlsx) file by
              specifying a start date and an end date.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label
                  htmlFor="export-startDate"
                  className="text-xs font-semibold"
                >
                  Start Date *
                </Label>
                <Input
                  id="export-startDate"
                  type="date"
                  value={exportStartDate}
                  onChange={(e) => setExportStartDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="export-endDate"
                  className="text-xs font-semibold"
                >
                  End Date *
                </Label>
                <Input
                  id="export-endDate"
                  type="date"
                  value={exportEndDate}
                  onChange={(e) => setExportEndDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="export-sessionYear"
                className="text-xs font-semibold"
              >
                Session Year (Optional)
              </Label>
              <Select
                value={exportSessionYear}
                onValueChange={setExportSessionYear}
              >
                <SelectTrigger id="export-sessionYear" className="h-9 text-sm">
                  <SelectValue placeholder="All sessions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sessions</SelectItem>
                  {sessionYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExportModalOpen(false)}
              disabled={exporting}
              className="h-9 text-xs"
            >
              Cancel
            </Button>
            <Button
              onClick={handleExportExcel}
              disabled={exporting}
              className="bg-emerald-600 hover:bg-emerald-700 text-white h-9 text-xs flex items-center gap-1.5"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Exporting Excel...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Download Excel
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Modal */}
      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
            <DialogDescription>
              {selectedForm && (
                <div className="mt-2">
                  <p className="font-semibold">{selectedForm.name}</p>
                  <span className="text-sm">
                    Form: {selectedForm.cwsatFormNumber}
                  </span>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {!paymentMode ? (
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="h-24 flex flex-col gap-2"
                  onClick={() => setPaymentMode("offline")}
                >
                  <Banknote className="h-8 w-8" />
                  <span>Pay Offline</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-24 flex flex-col gap-2"
                  onClick={() => setPaymentMode("online")}
                >
                  <CreditCard className="h-8 w-8" />
                  <span>Pay Online</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">
                    {paymentMode === "offline"
                      ? "Offline Payment"
                      : "Online Payment"}
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPaymentMode(null);
                      setPaymentAmount("");
                      setUtrNumber("");
                      setOnlinePaymentMethod("");
                    }}
                  >
                    Change
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Amount *</Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="Enter amount"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    disabled={processingPayment}
                  />
                </div>

                {paymentMode === "online" && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="paymentMethod">Payment Method *</Label>
                      <Select
                        value={onlinePaymentMethod}
                        onValueChange={setOnlinePaymentMethod}
                        disabled={processingPayment}
                      >
                        <SelectTrigger id="paymentMethod">
                          <SelectValue placeholder="Select payment method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UPI">UPI</SelectItem>
                          <SelectItem value="CHEQUE">CHEQUE</SelectItem>
                          <SelectItem value="CARD">CARD</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="utr">UTR Number *</Label>
                      <Input
                        id="utr"
                        type="text"
                        placeholder="Enter UTR number"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        disabled={processingPayment}
                      />
                    </div>
                  </>
                )}

                <Button
                  className="w-full"
                  onClick={handleConfirmPayment}
                  disabled={processingPayment}
                >
                  {processingPayment ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Confirm Payment"
                  )}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Modal */}
      {showInvoiceModal && currentInvoice && (
        <Dialog open={showInvoiceModal} onOpenChange={setShowInvoiceModal}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>CWSAT Fee Invoice</DialogTitle>
              <DialogDescription>
                Invoice for {currentInvoice.name} - Form #
                {currentInvoice.rollNumber}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <InvoiceModal
                invoice={currentInvoice}
                desc={currentInvoice.desc}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
