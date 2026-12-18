"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FileText,
  Download,
  Search,
  Calendar,
  Users,
  Filter,
  RefreshCw,
  Phone,
  User,
  GraduationCap,
  Printer,
  ReceiptIndianRupee,
  SquarePen,
  Tag,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAdmissionRequestsByDate,
  getAdmissionRequestsByMobile,
  getAdmissionRequestByFormNumber,
  getAdmissionRequestByReceipt,
  sendDataToPromter,
} from "@/server/server";
import PrintRegistrationForm from "./PrintRegistrationForm";
import { IAdmissionRequests, Printable, Invoice } from "@/types/payment";
import { printFormPDF, downloadFormPDF } from "./generateFormPDF";
import InvoiceModal from "../invoices/InvoiceModal";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { getFormDetailsForVerification } from "@/server/sessions";
import { ConfirmAdmission } from "@/types/ConfirmAdmission";
import EditAndSaveFormDetails from "../admission/confirm/EditAndSaveFormDetails";
import DiscountDetailsModal from "./DiscountDetailsModal";
import UpdateDiscountModal from "./UpdateDiscountModal";
import PaymentModal from "./PaymentModal";
import UpdateAdmissionFormModal from "./UpdateAdmissionFormModal";
import { FaAmazonPay } from "react-icons/fa";

const ALLOWED_DISCOUNT_EMAILS = [
  "deepaknandwana11@gmail.com",
  "careerwillneet@gmail.com",
  "paraskota1991@gmail.com",
  "careerwilitteam@gmail.com",
  "cwparasjain@gmail.com",
  "priyank.vijay@gmail.com",
];

const RegistrationForms = () => {
  const [admissionRequests, setAdmissionRequests] = useState<
    IAdmissionRequests[]
  >([]);
  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [selectedRequest, setSelectedRequest] =
    useState<IAdmissionRequests | null>(null);
  const [loading, setLoading] = useState(false);
  const [mobileSearch, setMobileSearch] = useState<string>("");
  const [formNumberSearch, setFormNumberSearch] = useState<string>("");
  const [receiptSearch, setReceiptSearch] = useState<string>("");
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [admissionStatus, setAdmissionStatus] = useState<"ACTIVE" | "INACTIVE">(
    "INACTIVE",
  );
  const [searchMode, setSearchMode] = useState<
    "date" | "mobile" | "formNumber" | "receipt"
  >("date");
  const ROLE = useAppSelector((state: RootState) => state.auth.role);

  const MAIL = useAppSelector((state: RootState) => state.auth.email);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    limit: 10,
  });
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printFormData, setPrintFormData] = useState<IAdmissionRequests | null>(
    null,
  );
  const [invoiceData, setInvoiceData] = useState<Invoice | null>(null);
  const LOGED_IN_EMAIL = useAppSelector((state: RootState) => state.auth.email);
  const LOGED_IN_ROLE = useAppSelector((state: RootState) => state.auth.role);
  const LOGED_IN_COUNTER = useAppSelector(
    (state: RootState) => state?.auth?.counterNumber ?? -1,
  );

  // Confirmation modal states
  const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
  const [selectedFormForConfirmation, setSelectedFormForConfirmation] =
    useState<ConfirmAdmission | null>(null);
  const [loadingConfirmationFormId, setLoadingConfirmationFormId] = useState<
    string | null
  >(null);

  // Discount view modal
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [selectedDiscountRequest, setSelectedDiscountRequest] =
    useState<IAdmissionRequests | null>(null);

  // Update discount modal
  const [updateDiscountModalOpen, setUpdateDiscountModalOpen] = useState(false);
  const [
    selectedRequestForDiscountUpdate,
    setSelectedRequestForDiscountUpdate,
  ] = useState<IAdmissionRequests | null>(null);

  // Payment modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedFormForPayment, setSelectedFormForPayment] =
    useState<IAdmissionRequests | null>(null);

  // Update form modal
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [selectedFormForUpdate, setSelectedFormForUpdate] =
    useState<IAdmissionRequests | null>(null);

  // Fetch admission requests
  const fetchAdmissionRequests = async (page = 1) => {
    try {
      setLoading(true);
      let response;

      if (searchMode === "mobile" && mobileSearch.trim()) {
        response = await getAdmissionRequestsByMobile(
          mobileSearch.trim(),
          page,
          pagination.limit,
        );
      } else if (searchMode === "formNumber" && formNumberSearch.trim()) {
        response = await getAdmissionRequestByFormNumber(
          formNumberSearch.trim(),
        );
      } else if (searchMode === "receipt" && receiptSearch.trim()) {
        response = await getAdmissionRequestByReceipt(receiptSearch.trim());
      } else {
        response = await getAdmissionRequestsByDate(
          startDate,
          endDate,
          page,
          pagination.limit,
          selectedCourse,
          admissionStatus,
        );
      }
      // console.log("API Response:", response); // Debug log

      // Handle different possible response structures
      let admissionData = [];
      if (searchMode === "formNumber" || searchMode === "receipt") {
        // Form number and receipt search return single object
        if (response.data && response.data.admissionRequest) {
          admissionData = [response.data.admissionRequest];
        } else if (
          response.data &&
          typeof response.data === "object" &&
          response.data._id
        ) {
          admissionData = [response.data];
        } else {
          admissionData = [];
        }
      } else if (Array.isArray(response.data.admissionRequests)) {
        admissionData = response.data.admissionRequests;
      } else if (Array.isArray(response.data)) {
        admissionData = response.data;
      } else {
        admissionData = [];
      }

      setAdmissionRequests(admissionData);
      // console.log(response.data.pagination);

      // Handle pagination based on search mode
      if (searchMode === "formNumber" || searchMode === "receipt") {
        setPagination({
          currentPage: 1,
          totalPages: 1,
          totalRecords: admissionData.length,
          limit: pagination.limit,
        });
      } else {
        setPagination({
          currentPage:
            response?.data?.pagination?.currentPage || response?.page || 1,
          totalPages:
            response?.data?.pagination?.totalPages || response?.pages || 1,
          totalRecords:
            response?.data?.pagination?.totalRecords ||
            response?.total ||
            admissionData.length,
          limit: pagination.limit,
        });
      }
    } catch (error: any) {
      console.error("Fetch error:", error);
      toast.error(error.message || "Failed to fetch admission requests");
      setAdmissionRequests([]);
      setPagination({
        currentPage: 1,
        totalPages: 1,
        totalRecords: 0,
        limit: pagination.limit,
      });
    } finally {
      setLoading(false);
    }
  };

  // console.log(pagination);

  // Handle mobile search
  const handleMobileSearch = () => {
    if (!mobileSearch.trim()) {
      toast.error("Please enter a mobile number");
      return;
    }
    setSearchMode("mobile");
    fetchAdmissionRequests(1);
  };

  // Handle form number search
  const handleFormNumberSearch = () => {
    if (!formNumberSearch.trim()) {
      toast.error("Please enter a form number");
      return;
    }
    setSearchMode("formNumber");
    fetchAdmissionRequests(1);
  };

  // Handle receipt search
  const handleReceiptSearch = () => {
    if (!receiptSearch.trim()) {
      toast.error("Please enter a receipt number");
      return;
    }
    setSearchMode("receipt");
    fetchAdmissionRequests(1);
  };

  // Handle date search
  const handleDateSearch = () => {
    setSearchMode("date");
    setMobileSearch("");
    setFormNumberSearch("");
    setReceiptSearch("");
    fetchAdmissionRequests(1);
  };

  // Clear search and reset to date mode
  const handleClearSearch = () => {
    setSearchMode("date");
    setMobileSearch("");
    setFormNumberSearch("");
    setReceiptSearch("");
    fetchAdmissionRequests(1);
  };

  // Handle print form
  const handlePrintForm = async (request: IAdmissionRequests) => {
    try {
      toast.loading("Preparing print...", { id: "pdf-print" });

      const printableData: Printable = {
        formNumber: request.formNumber,
        receipt: request?.payment?.receiptNumber ?? "N/A",
      };

      const sessionYear = request?.sessionYear?.sessionYear ?? "N/A";
      await updatePromterDisplay(request);
      await printFormPDF(request, printableData, String(sessionYear));

      toast.success("Print dialog opened!", { id: "pdf-print" });
    } catch (error) {
      console.error("Error printing PDF:", error);
      toast.error("Failed to print. Please try again.", { id: "pdf-print" });
    }
  };

  const handleDownloadForm = async (request: IAdmissionRequests) => {
    try {
      toast.loading("Downloading PDF...", { id: "pdf-download" });

      const printableData: Printable = {
        formNumber: request.formNumber,
        receipt: request?.payment?.receiptNumber ?? "N/A",
      };

      const sessionYear = request?.sessionYear?.sessionYear ?? "N/A";

      await downloadFormPDF(request, printableData, String(sessionYear));

      toast.success("PDF downloaded successfully!", { id: "pdf-download" });
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast.error("Failed to download PDF. Please try again.", {
        id: "pdf-download",
      });
    }
  };

  // View details handler
  const handleViewDetails = (request: IAdmissionRequests) => {
    setSelectedRequest(request);
    setIsDetailsOpen(true);
  };

  // Load data on component mount and date change
  useEffect(() => {
    fetchAdmissionRequests(1);
  }, [startDate, endDate, selectedCourse, admissionStatus]);

  // Helper function to safely render values
  const safeRender = (value: any): string => {
    if (value === null || value === undefined) return "N/A";
    if (typeof value === "object") {
      // Handle session year objects or other objects
      if (value.year) return String(value.year);
      if (value._id) return String(value._id);
      if (value.name) return String(value.name);
      return "N/A";
    }
    return String(value);
  };

  const updatePromterDisplay = async (request: IAdmissionRequests) => {
    try {
      await sendDataToPromter({
        formNumber: request.formNumber,
        counterNumber: LOGED_IN_COUNTER, // You can modify this as needed
        priority:
          LOGED_IN_ROLE === "SUPER_ADMIN"
            ? 10
            : LOGED_IN_ROLE === "ACCOUNTS"
              ? 10
              : LOGED_IN_ROLE === "SUB_ACCOUNTS"
                ? 5
                : 1, // You can modify this as needed
        name: request.name,
        mobileNumber: request.mobileNumber,
      });
    } catch (error: any) {
      console.log(error);
      toast.error(
        error?.response?.data?.message || "Failed to initiate payment",
      );
    }
  };

  // Handle payment button click
  const handlePayClick = async (request: IAdmissionRequests) => {
    setSelectedFormForPayment(request);
    setPaymentModalOpen(true);
    // call the promter api here and pass the response to payment modal
    await updatePromterDisplay(request);
  };

  // Helper function to convert admission request to invoice format
  const convertToInvoice = (request: IAdmissionRequests): Invoice => {
    const amount = request.payment?.amount || 0;
    const taxableValue = amount / 1.18; // Remove 18% GST to get taxable value
    const cgst = taxableValue * 0.09; // 9% CGST
    const sgst = taxableValue * 0.09; // 9% SGST

    return {
      name: request.name,
      invoiceNo: request.payment?.receiptNumber || String(request.formNumber),
      rollNumber: String(request.formNumber),
      paymentID: request.payment?.paymentId || request.payment?.UTR || "N/A",
      batch: `${request.class} - ${request.course}`,
      amount: String(amount),
      date: request.payment?.dateOfReceipt || request.createdAt,
      address: request.permanentAddress || request.currentAddress || "N/A",
      GST: {
        CGST: Number(cgst.toFixed(2)),
        SGST: Number(sgst.toFixed(2)),
        TAXABLE_VALUE: Number(taxableValue.toFixed(2)),
        TOTAL_AMT_BF_TAX: Number(taxableValue.toFixed(2)),
      },
      mode: request.payment?.mode || "N/A",
    };
  };

  // Handle download invoice
  const handleDownloadInvoice = (request: IAdmissionRequests) => {
    if (request.feesStatus !== "PAID") {
      toast.error("Invoice can only be downloaded for paid forms");
      return;
    }

    if (!request.payment || !request.payment.amount) {
      toast.error("Payment information not available");
      return;
    }

    const invoice = convertToInvoice(request);
    setInvoiceData({ ...invoice, desc: "Form Fees", course: request.course });
  };

  // Handle confirm admission button click
  const handleConfirmClick = async (request: IAdmissionRequests) => {
    try {
      setLoadingConfirmationFormId(String(request.formNumber));
      const response = await getFormDetailsForVerification(request.formNumber);
      await updatePromterDisplay(request);
      setSelectedFormForConfirmation(response.data);
      setConfirmationModalOpen(true);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to load form details",
      );
    } finally {
      setLoadingConfirmationFormId(null);
    }
  };

  const handleOpenUpdateModal = async (request: IAdmissionRequests) => {
    setSelectedFormForUpdate(request);
    setUpdateModalOpen(true);
    await updatePromterDisplay(request);
  };

  // Get status badge color
  const getStatusBadge = (status: string) => {
    const colors = {
      PAID: "bg-green-100 text-green-800",
      UNPAID: "bg-red-100 text-red-800",
      PARTIAL: "bg-yellow-100 text-yellow-800",
      PENDING: "bg-blue-100 text-blue-800",
    };
    return colors[status as keyof typeof colors] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="max-w-screen mx-auto space-y-6">
        {/* Header Section */}
        <Card className="bg-brand-n text-white border-0 overflow-hidden">
          <CardHeader className="relative p-8">
            <div className="absolute -right-8 -top-8 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute -left-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-6">
                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/30">
                  <FileText className="h-8 w-8 text-white" />
                </div>
                <div>
                  <CardTitle className="text-3xl font-bold tracking-tight">
                    Registration Forms
                  </CardTitle>
                  <p className="text-blue-100 text-sm mt-1 font-medium">
                    View and manage student admission requests
                  </p>
                </div>
              </div>
              <div className="hidden lg:block">
                <Users className="h-20 w-20 text-white" />
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Search and Filter Section */}
        <Card className="bg-white/95 backdrop-blur-sm border border-gray-100   transition-shadow">
          <CardContent className="p-8">
            <div className="flex flex-row justify-start items-center gap-4 flex-wrap">
              {/* Date Search */}
              <div className="">
                <Label
                  htmlFor="date"
                  className="text-sm font-medium text-gray-700 flex items-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Search by Date Range
                </Label>
                <div className="flex gap-2 mt-1">
                  <div className="flex-1">
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                      disabled={searchMode !== "date"}
                      placeholder="Start Date"
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                      disabled={searchMode !== "date"}
                      placeholder="End Date"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-row justify-center items-center gap-4">
                {/* Mobile Search */}
                <div className="flex-1">
                  <Label
                    htmlFor="mobile"
                    className="text-sm font-medium text-gray-700 flex items-center gap-2"
                  >
                    <Phone className="h-4 w-4" />
                    Search by Mobile
                  </Label>
                  <Input
                    id="mobile"
                    type="text"
                    placeholder="Enter mobile number"
                    value={mobileSearch}
                    onChange={(e) => setMobileSearch(e.target.value)}
                    className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                    disabled={searchMode !== "mobile"}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleMobileSearch();
                      }
                    }}
                  />
                </div>

                {/* Form Number Search */}
                <div className="flex-1">
                  <Label
                    htmlFor="formNumber"
                    className="text-sm font-medium text-gray-700 flex items-center gap-2"
                  >
                    <FileText className="h-4 w-4" />
                    Search by Form No.
                  </Label>
                  <Input
                    id="formNumber"
                    type="text"
                    placeholder="Enter form number"
                    value={formNumberSearch}
                    onChange={(e) => setFormNumberSearch(e.target.value)}
                    className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                    disabled={searchMode !== "formNumber"}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleFormNumberSearch();
                      }
                    }}
                  />
                </div>

                {/* Receipt Search */}
                <div className="flex-1">
                  <Label
                    htmlFor="receipt"
                    className="text-sm font-medium text-gray-700 flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Search by Receipt
                  </Label>
                  <Input
                    id="receipt"
                    type="text"
                    placeholder="Enter receipt number"
                    value={receiptSearch}
                    onChange={(e) => setReceiptSearch(e.target.value)}
                    className="mt-1 border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                    disabled={searchMode !== "receipt"}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleReceiptSearch();
                      }
                    }}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    onClick={() => {
                      if (searchMode === "mobile") {
                        handleMobileSearch();
                      } else if (searchMode === "formNumber") {
                        handleFormNumberSearch();
                      } else if (searchMode === "receipt") {
                        handleReceiptSearch();
                      } else {
                        handleDateSearch();
                      }
                    }}
                    disabled={loading}
                    className="bg-[#139bab] text-white flex items-center gap-2"
                  >
                    {loading ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    {loading ? "Loading..." : "Search"}
                  </Button>

                  {(searchMode === "mobile" ||
                    searchMode === "formNumber" ||
                    searchMode === "receipt" ||
                    mobileSearch ||
                    formNumberSearch ||
                    receiptSearch) && (
                    <Button
                      onClick={handleClearSearch}
                      disabled={loading}
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Clear
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Course Select */}
                  <div className="relative">
                    <select
                      name="course"
                      id="course"
                      value={selectedCourse}
                      onChange={(e) => setSelectedCourse(e.target.value)}
                      disabled={searchMode !== "date"}
                      className="
        h-10 min-w-[180px]
        rounded-lg border border-gray-300 bg-white
        px-3 pr-8 text-sm text-gray-800
        shadow-sm
        focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
        hover:border-gray-400
        disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
      "
                    >
                      <option value="">All Courses</option>
                      <option value="nurture">Nurture</option>
                      <option value="enthuse">Enthuse</option>
                      <option value="achiever">Achiever</option>
                      <option value="cw-nts">CW-NTS</option>
                      <option value="study-material">Study Material</option>
                    </select>
                  </div>

                  {/* Status Select */}
                  <div className="relative">
                    <select
                      name="status"
                      id="status"
                      value={admissionStatus}
                      onChange={(e) =>
                        setAdmissionStatus(
                          e.target.value as "ACTIVE" | "INACTIVE",
                        )
                      }
                      disabled={searchMode !== "date"}
                      className="
        h-10 min-w-[140px]
        rounded-lg border border-gray-300 bg-white
        px-3 pr-8 text-sm font-medium
        shadow-sm
        focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
        hover:border-gray-400
        disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
      "
                    >
                      <option value="">Admission Status</option>
                      <option value="INACTIVE">Inactive</option>
                      <option value="ACTIVE">Active</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Search Mode Toggle */}
            <div className="mt-4 flex items-center gap-4">
              <span className="text-sm font-medium text-gray-600">
                Search Mode:
              </span>
              <div className="flex gap-2">
                <Button
                  // variant={searchMode === "date" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSearchMode("date");
                    setMobileSearch("");
                    setFormNumberSearch("");
                    setReceiptSearch("");
                  }}
                  className={`text-xs hover:bg-brand-d hover:text-white hover:shadow-md ${
                    searchMode === "date"
                      ? "bg-brand-n text-white"
                      : "bg-white text-black"
                  }`}
                >
                  <Calendar className="h-3 w-3 mr-1" />
                  Date
                </Button>
                <Button
                  // variant={searchMode === "mobile" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSearchMode("mobile");
                    setFormNumberSearch("");
                    setReceiptSearch("");
                  }}
                  className={`text-xs hover:bg-brand-d hover:text-white hover:shadow-md ${
                    searchMode === "mobile"
                      ? "bg-brand-n text-white"
                      : "bg-white text-black"
                  }`}
                >
                  <Phone className="h-3 w-3 mr-1" />
                  Mobile
                </Button>
                <Button
                  // variant={searchMode === "formNumber" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSearchMode("formNumber");
                    setMobileSearch("");
                    setReceiptSearch("");
                  }}
                  className={`text-xs hover:bg-brand-d hover:text-white hover:shadow-md  ${
                    searchMode === "formNumber"
                      ? "bg-brand-n text-white"
                      : "bg-white text-black"
                  }`}
                >
                  <FileText className="h-3 w-3 mr-1" />
                  Form No.
                </Button>
                <Button
                  // variant={searchMode === "receipt" ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setSearchMode("receipt");
                    setMobileSearch("");
                    setFormNumberSearch("");
                  }}
                  className={`text-xs hover:bg-brand-d hover:text-white hover:shadow-md  ${
                    searchMode === "receipt"
                      ? "bg-brand-n text-white"
                      : "bg-white text-black"
                  }`}
                >
                  <Download className="h-3 w-3 mr-1" />
                  Receipt
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-0 shadow-md hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#139bab] to-[#0d7a8a] rounded-xl flex items-center justify-center shadow-md">
                  <FileText className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm font-medium">
                    Total Forms
                  </p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {pagination.totalRecords}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100/50 border-0 shadow-md hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm font-medium">
                    Current Page
                  </p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {pagination.currentPage}/{pagination.totalPages}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 border-0 shadow-md hover:shadow-lg transition-all hover:scale-105">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center shadow-md">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-gray-600 text-sm font-medium">
                    Date Range
                  </p>
                  <p className="text-sm font-bold text-gray-900 mt-1">
                    {new Date(startDate).toDateString()} –{" "}
                    {new Date(endDate).toDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Table */}
        <Card className="bg-white border border-gray-100 shadow-xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200 p-6">
            <CardTitle className="flex items-center gap-3 text-gray-900 text-xl font-bold">
              <div className="w-8 h-8 bg-[#139bab] rounded-lg flex items-center justify-center">
                <Filter className="h-4 w-4 text-white" />
              </div>
              Admission Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto bg-white">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-200">
                    <TableHead className="font-bold text-gray-900 py-4 px-6">
                      F.N.
                    </TableHead>
                    <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Fees
                    </TableHead>
                    {/* <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Status
                    </TableHead> */}
                    <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Name
                    </TableHead>
                    <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Course
                    </TableHead>
                    {/* <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Mobile
                    </TableHead>
                    <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Category
                    </TableHead> */}
                    {/* <TableHead className="font-bold text-gray-900 py-4 px-6">
                      Discounted
                    </TableHead> */}
                    <TableHead className="font-bold text-gray-900 py-4 px-6 text-center">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8">
                        <div className="flex items-center justify-center gap-2">
                          <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
                          <span className="text-gray-600">
                            Loading admission requests...
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : !Array.isArray(admissionRequests) ||
                    admissionRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8">
                        <div className="flex flex-col items-center gap-3">
                          <FileText className="h-12 w-12 text-gray-300" />
                          <div>
                            <p className="text-gray-500 font-medium">
                              No admission requests found
                            </p>
                            <p className="text-gray-400 text-sm">
                              Try selecting a different date
                            </p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    Array.isArray(admissionRequests) &&
                    admissionRequests.map((request, idx) => (
                      <TableRow
                        key={request._id}
                        className={`border-b border-gray-100 hover:bg-blue-50/50 transition-colors duration-200 ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/30"}`}
                      >
                        <TableCell className="font-bold text-[#139bab] py-4 px-6">
                          {request.formNumber || "N/A"}
                        </TableCell>
                        {/* <TableCell className="py-4 px-6">
                          {request.feesStatus === "PAID" ? (
                            <BadgeCheck className="text-brand-d" />
                          ) : (
                    
                            <>
                              {request?.course === "cw-nts" ||
                              request.course?.startsWith("cw-nts") ||
                              request?.course === "study-material" ||
                              request.course?.startsWith("study-material") ? (
                                <>
                                  <span
                                    className={`px-4 py-2 rounded-full bg-yellow-400 text-black`}
                                  >
                                    N/R
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span
                                    className={`px-4 py-2 rounded-full bg-red-700 text-white`}
                                  >
                                    UNPAID
                                  </span>
                                </>
                              )}
                            </>
                          )}
                        </TableCell> */}
                        <TableCell className="py-4 px-6">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${request?.admissionStatus?.toUpperCase() === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}
                          >
                            {request?.admissionStatus?.toUpperCase() ?? "N/A"}
                          </span>
                        </TableCell>
                        <TableCell className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-[#139bab]" />
                            <span className="font-medium text-gray-800">
                              {String(request?.name?.toUpperCase() || "N/A")}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <GraduationCap className="h-4 w-4 text-purple-600" />
                            <span className="text-gray-700 font-medium">
                              {String(request.course?.toUpperCase() || "N/A")}
                            </span>
                          </div>
                        </TableCell>
                        {/* <TableCell className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-amber-600" />
                            <span className="text-gray-700 font-medium">
                              {String(request.mobileNumber || "N/A")
                                ?.slice(-4)
                                .padStart(
                                  String(request.mobileNumber || "N/A").length,
                                  "*",
                                )}
                            </span>
                          </div>
                        </TableCell> */}
                        {/* <TableCell className="py-4 px-6">
                          <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded">
                            {String(request?.course?.toUpperCase() || "N/A")}
                          </span>
                        </TableCell> */}
                        {/* <TableCell className="py-4 px-6">
                          <span
                            className={`hover:cursor-pointer text-xs font-semibold ${request?.discount?.isAlreadyDiscounted ? "text-green-600 bg-green-100" : "text-red-600 bg-red-100"} px-2 py-1 rounded`}
                            onClick={() => {
                              if (request?.discount?.isAlreadyDiscounted) {
                                setSelectedDiscountRequest(request);
                                setDiscountModalOpen(true);
                              } else {
                                toast.error(
                                  "No discount has been given for this student.",
                                );
                              }
                            }}
                          >
                            {String(
                              request?.discount?.isAlreadyDiscounted
                                ? "YES"
                                : "NO",
                            )}
                          </span>
                        </TableCell> */}

                        <TableCell className="py-4 px-6">
                          <div className="flex items-center gap-2 justify-center  flex-wrap">
                            {/* Confirm Button - Only for INACTIVE status */}
                            {[
                              "ACCOUNTS",
                              "SUPER_ADMIN",
                              "SUB_ACCOUNTS",
                            ].includes(ROLE) && (
                              <>
                                {request?.admissionStatus?.toUpperCase() ===
                                  "INACTIVE" &&
                                  (request.course === "cw-nts" ? (
                                    <Button
                                      onClick={() =>
                                        handleConfirmClick(request)
                                      }
                                      size="sm"
                                      title="Confirm Admission"
                                      disabled={
                                        loadingConfirmationFormId ===
                                        String(request.formNumber)
                                      }
                                      className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white flex items-center gap-2 shadow-md"
                                    >
                                      {loadingConfirmationFormId ===
                                      String(request.formNumber) ? (
                                        <RefreshCw className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="h-3 w-3" />
                                      )}
                                    </Button>
                                  ) : (
                                    <Button
                                      onClick={() =>
                                        handleConfirmClick(request)
                                      }
                                      size="sm"
                                      title="Confirm Admission"
                                      disabled={
                                        loadingConfirmationFormId ===
                                          String(request.formNumber) ||
                                        request.feesStatus !== "PAID"
                                      }
                                      className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white flex items-center gap-2 shadow-md"
                                    >
                                      {loadingConfirmationFormId ===
                                      String(request.formNumber) ? (
                                        <RefreshCw className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="h-3 w-3" />
                                      )}
                                    </Button>
                                  ))}
                              </>
                            )}
                            {request?.course === "cw-nts" ||
                            request.course?.startsWith("cw-nts") ||
                            request?.course === "study-material" ||
                            request.course?.startsWith("study-material") ? (
                              <>
                                {" "}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  title="Print Form"
                                  disabled={true}
                                  onClick={() => handlePrintForm(request)}
                                  className="flex items-center gap-1 text-brand-l hover:text-brand-d hover:bg-brand-l/20FNO"
                                >
                                  <Printer className="h-3 w-3 text-brand-l" />
                                </Button>
                              </>
                            ) : (
                              <>
                                {" "}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  title="Print Form"
                                  disabled={request.feesStatus !== "PAID"}
                                  onClick={() => handlePrintForm(request)}
                                  className="flex items-center gap-1 text-brand-l hover:text-brand-d hover:bg-brand-l/20FNO"
                                >
                                  <Printer className="h-3 w-3 text-brand-l" />
                                </Button>
                              </>
                            )}
                            {request?.course === "cw-nts" ||
                            request.course?.startsWith("cw-nts") ||
                            request?.course === "study-material" ||
                            request.course?.startsWith("study-material") ? (
                              <></>
                            ) : (
                              <>
                                {request.feesStatus === "PAID" ? (
                                  <Button
                                    onClick={() =>
                                      handleDownloadInvoice(request)
                                    }
                                    title="Download Invoice"
                                    size="sm"
                                    className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
                                    disabled={request?.payment?.mode?.startsWith(
                                      "CWSAT Verified Student",
                                    )}
                                  >
                                    <ReceiptIndianRupee className="h-3 w-3" />
                                    {/* Invoice */}
                                  </Button>
                                ) : (
                                  <Button
                                    onClick={() => handlePayClick(request)}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                                    title="Pay Admission Form Fees"
                                  >
                                    <FaAmazonPay
                                      size={24}
                                      className="h-3 w-3"
                                    />
                                    {/* Pay */}
                                  </Button>
                                )}
                              </>
                            )}

                            <Button
                              onClick={() => handleOpenUpdateModal(request)}
                              size="sm"
                              title="Update Form"
                              variant="outline"
                              className="flex items-center gap-2 border-brand-l text-brand-d hover:bg-brand-l/20"
                            >
                              <SquarePen className="h-3 w-3" />
                              {/* Update */}
                            </Button>

                            {/* Update Discount Button */}
                            {/* {!request?.discount?.isAlreadyDiscounted && */}
                            {!(request.admissionStatus === "ACTIVE") &&
                              ALLOWED_DISCOUNT_EMAILS.includes(MAIL) && (
                                <Button
                                  onClick={() => {
                                    setSelectedRequestForDiscountUpdate(
                                      request,
                                    );
                                    setUpdateDiscountModalOpen(true);
                                  }}
                                  disabled={request.feesStatus !== "PAID"}
                                  size="sm"
                                  title="Apply Discount"
                                  className="bg-orange-500 hover:bg-orange-600 text-white"
                                >
                                  <Tag className="h-3 w-3" />
                                </Button>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {pagination.totalRecords > 0 && (
              <div className="flex items-center justify-between p-6 bg-gradient-to-r from-gray-50 to-gray-100 border-t border-gray-200">
                <div className="text-sm font-medium text-gray-700">
                  Showing{" "}
                  <span className="font-bold text-[#139bab]">
                    {(pagination.currentPage - 1) * pagination.limit + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-bold text-[#139bab]">
                    {Math.min(
                      pagination.currentPage * pagination.limit,
                      pagination.totalRecords,
                    )}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-[#139bab]">
                    {pagination.totalRecords}
                  </span>{" "}
                  results
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      fetchAdmissionRequests(pagination.currentPage - 1)
                    }
                    disabled={pagination.currentPage === 1 || loading}
                    className="hover:bg-[#139bab] hover:text-white border-gray-300"
                  >
                    ← Previous
                  </Button>
                  <span className="px-4 py-2 text-sm font-bold bg-white border border-gray-200 rounded-lg text-[#139bab]">
                    Page {pagination.currentPage}/{pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      fetchAdmissionRequests(pagination.currentPage + 1)
                    }
                    disabled={
                      pagination.currentPage === pagination.totalPages ||
                      loading
                    }
                    className="hover:bg-[#139bab] hover:text-white border-gray-300"
                  >
                    Next →
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Details Modal */}
        <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-white to-gray-50">
            <DialogHeader className="border-b border-gray-200 pb-4">
              <DialogTitle className="flex items-center gap-3 text-2xl font-bold">
                <div className="w-8 h-8 bg-[#139bab] rounded-lg flex items-center justify-center">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                Admission Details - Form #{selectedRequest?.formNumber}
              </DialogTitle>
            </DialogHeader>

            {selectedRequest && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                {/* Personal Information */}
                <div className="space-y-4">
                  <h3 className="font-bold text-lg text-gray-900 border-b-2 border-[#139bab] pb-3 flex items-center gap-2">
                    <User className="h-5 w-5 text-[#139bab]" />
                    Personal Information
                  </h3>

                  <div className="space-y-3">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Full Name
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.name || "N/A")}
                      </p>
                    </div>

                    <div className="bg-green-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Class
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.class || "N/A")}
                      </p>
                    </div>

                    <div className="bg-purple-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Course
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.course || "N/A")}
                      </p>
                    </div>

                    {selectedRequest.DOB && (
                      <div className="bg-indigo-50 p-3 rounded-lg">
                        <label className="text-sm font-medium text-gray-600">
                          Date of Birth
                        </label>
                        <p className="text-lg font-semibold text-gray-800">
                          {new Date(selectedRequest.DOB).toLocaleDateString()}
                        </p>
                      </div>
                    )}

                    {selectedRequest.gender && (
                      <div className="bg-pink-50 p-3 rounded-lg">
                        <label className="text-sm font-medium text-gray-600">
                          Gender
                        </label>
                        <p className="text-lg font-semibold text-gray-800">
                          {selectedRequest.gender}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact & Family Information */}
                <div className="space-y-4">
                  <h3 className="font-bold text-lg text-gray-900 border-b-2 border-[#139bab] pb-3 flex items-center gap-2">
                    <Phone className="h-5 w-5 text-[#139bab]" />
                    Contact & Family
                  </h3>

                  <div className="space-y-3">
                    <div className="bg-orange-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Mobile Number
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.mobileNumber || "N/A")}
                      </p>
                    </div>

                    {selectedRequest.email && (
                      <div className="bg-cyan-50 p-3 rounded-lg">
                        <label className="text-sm font-medium text-gray-600">
                          Email
                        </label>
                        <p className="text-lg font-semibold text-gray-800">
                          {String(selectedRequest.email || "N/A")}
                        </p>
                      </div>
                    )}

                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Father's Name
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.parent?.fatherName || "N/A")}
                      </p>
                    </div>

                    <div className="bg-red-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Mother's Name
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.parent?.motherName || "N/A")}
                      </p>
                    </div>

                    <div className="bg-teal-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Parent Contact
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {String(selectedRequest.parent?.parentContact || "N/A")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div className="md:col-span-2 space-y-4">
                  <h3 className="font-bold text-lg text-gray-900 border-b-2 border-[#139bab] pb-3 flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-[#139bab]" />
                    Additional Information
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {selectedRequest.city && (
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <label className="text-sm font-medium text-gray-600">
                          City
                        </label>
                        <p className="text-lg font-semibold text-gray-800">
                          {String(selectedRequest.city || "N/A")}
                        </p>
                      </div>
                    )}

                    {selectedRequest.state && (
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <label className="text-sm font-medium text-gray-600">
                          State
                        </label>
                        <p className="text-lg font-semibold text-gray-800">
                          {String(selectedRequest.state || "N/A")}
                        </p>
                      </div>
                    )}

                    <div className="bg-gray-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Session Year
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {safeRender(
                          selectedRequest?.sessionYear?.sessionYear || "N/A",
                        )}
                      </p>
                    </div>

                    <div className="bg-gray-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Fees Status
                      </label>
                      <p
                        className={`text-lg font-semibold px-2 py-1 rounded text-center ${getStatusBadge(
                          selectedRequest.feesStatus,
                        )}`}
                      >
                        {selectedRequest.feesStatus}
                      </p>
                    </div>

                    <div className="bg-gray-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Created At
                      </label>
                      <p className="text-lg font-semibold text-gray-800">
                        {new Date(
                          selectedRequest.createdAt,
                        ).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {selectedRequest.permanentAddress && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <label className="text-sm font-medium text-gray-600">
                        Permanent Address
                      </label>
                      <p className="text-gray-800">
                        {selectedRequest.permanentAddress}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="md:col-span-2 flex justify-end gap-3 pt-6 border-t border-gray-200">
                  <Button
                    variant="outline"
                    onClick={() => setIsDetailsOpen(false)}
                    className="border-gray-300 hover:bg-gray-100"
                  >
                    Close
                  </Button>
                  <Button
                    onClick={() => handlePrintForm(selectedRequest)}
                    className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white flex items-center gap-2 shadow-md"
                  >
                    <Printer className="h-4 w-4" />
                    Print Form
                  </Button>
                  <Button
                    onClick={() => handleDownloadForm(selectedRequest)}
                    className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white flex items-center gap-2 shadow-md"
                  >
                    <Download className="h-4 w-4" />
                    Download Form
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Print Modal */}
        <PrintRegistrationForm
          isOpen={isPrintModalOpen}
          onClose={() => {
            setIsPrintModalOpen(false);
            setPrintFormData(null);
          }}
          formData={printFormData}
        />

        {/* Payment Modal */}
        <PaymentModal
          isOpen={paymentModalOpen}
          onClose={setPaymentModalOpen}
          request={selectedFormForPayment}
          mail={MAIL}
          onSuccess={() => fetchAdmissionRequests(pagination.currentPage)}
        />

        {/* Update Form Modal */}
        <UpdateAdmissionFormModal
          isOpen={updateModalOpen}
          onClose={setUpdateModalOpen}
          request={selectedFormForUpdate}
          onSuccess={() => fetchAdmissionRequests(pagination.currentPage)}
        />

        {/* Invoice Modal */}
        {invoiceData && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative border border-gray-200">
              <button
                onClick={() => setInvoiceData(null)}
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 bg-gradient-to-br from-gray-100 to-gray-50 rounded-full p-2 shadow-lg z-10 hover:shadow-xl transition-all"
              >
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
              <div className="p-8">
                <InvoiceModal invoice={invoiceData} />
              </div>
            </div>
          </div>
        )}

        {/* Discount Details Modal */}
        <DiscountDetailsModal
          isOpen={discountModalOpen}
          onClose={setDiscountModalOpen}
          request={selectedDiscountRequest}
        />

        {/* Update Discount Modal */}
        <UpdateDiscountModal
          isOpen={updateDiscountModalOpen}
          onClose={setUpdateDiscountModalOpen}
          selectedRequestForDiscountUpdate={selectedRequestForDiscountUpdate}
          setSelectedRequestForDiscountUpdate={
            setSelectedRequestForDiscountUpdate
          }
          request={selectedRequestForDiscountUpdate}
          loggedInEmail={MAIL}
          onSuccess={() => fetchAdmissionRequests(pagination.currentPage)}
        />

        {/* Confirm Admission Modal */}
        <Dialog
          open={confirmationModalOpen}
          onOpenChange={setConfirmationModalOpen}
        >
          <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto bg-white">
            <DialogHeader className="border-b border-gray-200 pb-4">
              <DialogTitle className="flex items-center gap-3 text-2xl font-bold">
                <CheckCircle2 className="h-6 w-6 text-blue-600" />
                Confirm Admission
              </DialogTitle>
            </DialogHeader>

            {selectedFormForConfirmation && (
              <div className="py-4">
                <EditAndSaveFormDetails
                  data={selectedFormForConfirmation}
                  setFormDetails={
                    ((updatedData: ConfirmAdmission) => {
                      setSelectedFormForConfirmation(updatedData);
                    }) as React.Dispatch<React.SetStateAction<ConfirmAdmission>>
                  }
                  setFound={() => {
                    setConfirmationModalOpen(false);
                    // Refresh the forms list after confirmation
                    fetchAdmissionRequests(pagination.currentPage);
                  }}
                />
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default RegistrationForms;
