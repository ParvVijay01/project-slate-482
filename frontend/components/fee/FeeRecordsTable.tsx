"use client";

import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CreditCard, Search, Loader2, X, Copy, Link2 } from "lucide-react";
import { FeeRecord } from "./fee-types";
import {
  getStatusBadge,
  getStatusIcon,
  calculateFeeStatus,
} from "./fee-status-utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getFeeByRollNumber,
  getStudentsByNameMobileSession,
} from "../../server/server";
import { fetchAllSessionsAndCurrentSession } from "../../server/sessions";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { useRouter, useSearchParams } from "next/navigation";
import apiClient from "../../server/config";

// Helper function to convert backend status to frontend status
const convertBackendStatus = (
  backendStatus: "PAID" | "UNPAID" | "PARTIAL",
): "paid" | "partial" | "pending" => {
  switch (backendStatus) {
    case "PAID":
      return "paid";
    case "PARTIAL":
      return "partial";
    case "UNPAID":
      return "pending";
    default:
      return "pending";
  }
};

interface FeeRecordsTableProps {
  feeRecords: FeeRecord[];
  setDataStatusType: React.Dispatch<
    React.SetStateAction<"DEFAULT" | "PAID" | "PARTIAL">
  >;
  setPageNumber: React.Dispatch<number>;
  onViewDetails: (record: FeeRecord) => void;
  onAddInstallment: (record: FeeRecord) => void;
  onUpdateDiscount: (record: FeeRecord) => void;
  dataStatusType: string;
}

export function FeeRecordsTable({
  feeRecords,
  onViewDetails,
  setDataStatusType,
  onAddInstallment,
  onUpdateDiscount,
  dataStatusType,
  setPageNumber,
}: FeeRecordsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [recordsPerPage, setRecordsPerPage] = useState(50);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<any | null>(null);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Advanced search states
  const [searchMode, setSearchMode] = useState<"rollNumber" | "advanced">(
    "rollNumber",
  );
  const [studentName, setStudentName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [selectedSessionYear, setSelectedSessionYear] = useState("");
  const [sessionYears, setSessionYears] = useState<any[]>([]);
  const [advancedSearchResults, setAdvancedSearchResults] = useState<any[]>([]);
  const [paymentLinks, setPaymentLinks] = useState<
    Record<string, { url: string; isLoading: boolean }>
  >({});
  const [paymentLinkModal, setPaymentLinkModal] = useState<{
    record: FeeRecord | null;
    amount: string;
    mobileType: "student" | "parent" | "custom";
    mobileNumber: string;
  }>({
    record: null,
    amount: "",
    mobileType: "student",
    mobileNumber: "",
  });

  const ROLE = useSelector((state: RootState) => state.auth.role);
  const USER_EMAIL = useSelector((state: RootState) => state.auth.email);
  const ROUTER = useRouter();

  const SEARCH_PARAM = useSearchParams();

  // Use search result or original records based on search mode
  const displayRecords =
    isSearchMode && searchMode === "rollNumber" && searchResult
      ? [searchResult]
      : isSearchMode &&
          searchMode === "advanced" &&
          advancedSearchResults.length > 0
        ? advancedSearchResults
        : feeRecords;

  // Fetch session years on mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response = await fetchAllSessionsAndCurrentSession();
        if (response.success && response.data?.ALL_SESSIONS) {
          setSessionYears(response.data.ALL_SESSIONS);
          if (response.data.CURRENT_SESSION?.sessionYear?.sessionYear) {
            setSelectedSessionYear(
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

  // console.log("Display records:", displayRecords);

  // Calculate pagination for display records
  const totalPages = Math.ceil(displayRecords.length / recordsPerPage);
  const startIndex = (currentPage - 1) * recordsPerPage;
  const endIndex = startIndex + recordsPerPage;
  const currentRecords = displayRecords.slice(startIndex, endIndex);

  // Set loading state when component mounts
  useEffect(() => {
    setIsLoading(true);
    // Simulate loading delay - in a real app, this would be an API call
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  // Handle advanced search by name, mobile, and session year
  const handleAdvancedSearch = useCallback(async () => {
    if (!studentName.trim() || !selectedSessionYear) {
      toast.error(
        "Please fill in all search fields: name, mobile number, and session year",
      );
      return;
    }

    setIsSearching(true);
    setIsSearchMode(true);
    try {
      const result = await getStudentsByNameMobileSession(
        studentName.trim(),
        mobileNumber.trim(),
        selectedSessionYear,
      );
      console.log(result);

      if (result && result.data && result.data.length > 0) {
        setAdvancedSearchResults(result.data);
        toast.success(`Found ${result.data.length} student(s)`);
      } else {
        setAdvancedSearchResults([]);
        toast.error("No students found matching the search criteria");
      }
    } catch (error: any) {
      console.error("Error searching students:", error);
      toast.error(error.response?.data?.message || "Failed to search students");
      setAdvancedSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [studentName, mobileNumber, selectedSessionYear]);

  // Clear search and return to normal view
  const handleClearSearch = useCallback(() => {
    setSearchTerm("");
    setStudentName("");
    setMobileNumber("");
    setSearchResult(null);
    setAdvancedSearchResults([]);
    setIsSearchMode(false);
    setCurrentPage(1);
  }, []);

  // Search function to call backend API
  const handleSearch = useCallback(
    async (optionalSearchTerm?: string) => {
      const termToSearch =
        optionalSearchTerm !== undefined ? optionalSearchTerm : searchTerm;

      if (!termToSearch.trim()) {
        handleClearSearch();
        return;
      }

      // Check if search term is a valid roll number (numeric)
      const rollNumber = parseInt(termToSearch.trim());
      if (isNaN(rollNumber)) {
        toast.error("Please enter a valid roll number");
        return;
      }

      setIsSearching(true);
      try {
        const result = await getFeeByRollNumber(rollNumber);
        // console.log("Search result from backend:", result);

        // Handle different response formats from backend
        let feeRecord = null;
        if (result && typeof result === "object") {
          // Check if result has fees array (your current backend structure)
          if (
            result.fees &&
            Array.isArray(result.fees) &&
            result.fees.length > 0
          ) {
            // The fee data is in the fees array, but we need to combine it with student info
            const feeData = result.fees[0];
            feeRecord = {
              ...feeData,
              studentName: result.studentName,
              studentRollNo: result.fees[0].studentRollNo,
              batch: result.batch,
              studentMobile: result.studentMobile, // Student's mobile number
              parentMobile: result.parentMobile, // Parent's mobile number
              _id: feeData._id,
            };
            // console.log(
            //   "Using fee record from fees array with student info:",
            //   feeRecord
            // );
          } else if (result._id) {
            // Backend returns a single record object
            feeRecord = result;
            console.log("Using single record object:", feeRecord);
          }
        } else if (Array.isArray(result) && result.length > 0) {
          // Backend returns an array with records
          feeRecord = result[0];
          console.log("Using first record from array:", feeRecord);
        }

        if (feeRecord) {
          setSearchResult(feeRecord);
          setIsSearchMode(true);
          setCurrentPage(1);
          toast.success(`Found fee record for roll number ${rollNumber}`);
        } else {
          setSearchResult(null);
          setIsSearchMode(false);
          toast.error(`No fee record found for roll number ${rollNumber}`);
        }
      } catch (error) {
        console.error("Search error:", error);
        setSearchResult(null);
        setIsSearchMode(false);
        toast.error("Error searching for fee record");
      } finally {
        setIsSearching(false);
      }
    },
    [searchTerm, handleClearSearch],
  );

  // console.log(searchResult);

  // Handle search input changes
  const handleSearchInputChange = (value: string) => {
    setSearchTerm(value);
    // If user clears the input, automatically clear search
    if (!value.trim()) {
      handleClearSearch();
    }
  };

  // Handle Enter key press for search
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handlePageChange = (page: number) => {
    setIsLoading(true);
    setCurrentPage(page);
    // Simulate loading delay when changing pages - in a real app, this might be an API call
    setTimeout(() => {
      setIsLoading(false);
    }, 300);
  };

  const handleRecordsPerPageChange = (
    value: "DEFAULT" | "PAID" | "PARTIAL",
  ) => {
    setDataStatusType(value);
    setPageNumber(1);
  };

  const handleOpenPaymentLinkModal = useCallback((record: FeeRecord) => {
    const maxAllowedAmount = Number(
      record.pendingAmount || record.finalFees || 0,
    );

    if (!maxAllowedAmount || maxAllowedAmount <= 0) {
      toast.error("No pending fee amount is available for this record");
      return;
    }

    // Determine initial mobile type based on what's available
    const initialMobileType: "student" | "parent" | "custom" =
      record.studentMobile
        ? "student"
        : record.parentMobile
          ? "parent"
          : "custom";
    const initialMobileNumber =
      initialMobileType === "student"
        ? record.studentMobile || ""
        : initialMobileType === "parent"
          ? record.parentMobile || ""
          : "";

    setPaymentLinkModal({
      record,
      amount: String(maxAllowedAmount),
      mobileType: initialMobileType,
      mobileNumber: initialMobileNumber,
    });
  }, []);

  const handleGeneratePaymentLink = useCallback(
    async (
      record: FeeRecord,
      amountToCollect: number,
      mobileNumber?: string,
    ) => {
      if (!record.studentRollNo) {
        toast.error("Student roll number is missing");
        return;
      }

      if (!amountToCollect || amountToCollect <= 0) {
        toast.error("Please enter a valid payment link amount");
        return;
      }

      const maxAllowedAmount = Number(
        record.pendingAmount || record.finalFees || 0,
      );
      if (amountToCollect > maxAllowedAmount) {
        toast.error(
          `Amount must be less than or equal to the pending amount of ₹${maxAllowedAmount}`,
        );
        return;
      }

      setPaymentLinks((prev) => ({
        ...prev,
        [record._id]: {
          url: prev[record._id]?.url || "",
          isLoading: true,
        },
      }));

      try {
        const payload: Record<string, any> = {
          amount: amountToCollect,
          rollNo: Number(record.studentRollNo),
          generatedBy: USER_EMAIL || "loggedinuseremail@gmail.com",
        };

        if (mobileNumber && mobileNumber.trim().length > 0) {
          payload.mobileNumber = Number(mobileNumber.trim());
        }

        const response = await apiClient.post(
          "/api/payment/create-payment-link",
          payload,
        );

        const paymentUrl =
          response?.data?.link?.short_url || response?.data?.short_url || "";

        if (!paymentUrl) {
          throw new Error("No payment link URL returned from the server");
        }

        setPaymentLinks((prev) => ({
          ...prev,
          [record._id]: {
            url: paymentUrl,
            isLoading: false,
          },
        }));

        setPaymentLinkModal({
          record: null,
          amount: "",
          mobileType: "student",
          mobileNumber: "",
        });
        toast.success("Payment link generated successfully");
      } catch (error: any) {
        console.error("Error generating payment link:", error);
        setPaymentLinks((prev) => ({
          ...prev,
          [record._id]: {
            url: "",
            isLoading: false,
          },
        }));
        toast.error(
          error?.response?.data?.message ||
            "Failed to generate payment link. Please try again.",
        );
      }
    },
    [USER_EMAIL],
  );

  const handleCopyPaymentLink = async (record: FeeRecord) => {
    const paymentUrl = paymentLinks[record._id]?.url;

    if (!paymentUrl) {
      toast.error("Generate a payment link first");
      return;
    }

    try {
      await navigator.clipboard.writeText(paymentUrl);
      toast.success("Payment link copied to clipboard");
    } catch (error) {
      console.error("Failed to copy payment link:", error);
      toast.error("Unable to copy payment link");
    }
  };
  useEffect(() => {
    const QUERY = SEARCH_PARAM.get("find-fees");
    console.log(QUERY);

    if (QUERY && QUERY.startsWith("rn:")) {
      const ROLL_NUMBER = Number(QUERY.split(":")[1]);
      if (isNaN(ROLL_NUMBER)) {
        toast.error("Please enter a valid roll number");
        return;
      }
      // console.log(ROLL_NUMBER);

      setSearchTerm(ROLL_NUMBER.toString());
      handleSearch(ROLL_NUMBER.toString());
    }
  }, [SEARCH_PARAM, handleSearch]);
  // Only show pagination controls when not in search mode or when search has results
  const shouldShowPagination =
    totalPages > 1 && (!isSearchMode || (isSearchMode && searchResult));
  const paymentLinkDialog = paymentLinkModal.record ? (
    <PaymentLinkAmountDialog
      record={paymentLinkModal.record}
      amount={paymentLinkModal.amount}
      mobileType={paymentLinkModal.mobileType}
      mobileNumber={paymentLinkModal.mobileNumber}
      onAmountChange={(value) =>
        setPaymentLinkModal((prev) => ({ ...prev, amount: value }))
      }
      onMobileTypeChange={(type) => {
        const number =
          type === "student"
            ? paymentLinkModal.record?.studentMobile || ""
            : type === "parent"
              ? paymentLinkModal.record?.parentMobile || ""
              : "";
        setPaymentLinkModal((prev) => ({
          ...prev,
          mobileType: type,
          mobileNumber: number,
        }));
      }}
      onMobileNumberChange={(value) =>
        setPaymentLinkModal((prev) => ({ ...prev, mobileNumber: value }))
      }
      onClose={() =>
        setPaymentLinkModal({
          record: null,
          amount: "",
          mobileType: "student",
          mobileNumber: "",
        })
      }
      onConfirm={() => {
        const parsedAmount = Number(paymentLinkModal.amount);
        if (paymentLinkModal.record) {
          handleGeneratePaymentLink(
            paymentLinkModal.record,
            parsedAmount,
            paymentLinkModal.mobileNumber,
          );
        }
      }}
    />
  ) : null;

  return (
    <>
      {paymentLinkDialog}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Fee Records
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Show:</span>
                <Select
                  value={dataStatusType}
                  onValueChange={handleRecordsPerPageChange}
                  disabled={isSearchMode}
                >
                  <SelectTrigger className="w-[70px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DEFAULT">DEFAULT</SelectItem>
                    <SelectItem value="PAID">PAID</SelectItem>
                    <SelectItem value="PARTIAL">PARTIAL</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Search Mode Toggle */}
              <div className="flex items-center gap-1 border rounded-md p-1">
                <Button
                  variant={searchMode === "rollNumber" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => {
                    setSearchMode("rollNumber");
                    handleClearSearch();
                  }}
                  className="h-7 text-xs"
                >
                  By Roll No
                </Button>
                {/* <Button
                variant={searchMode === "advanced" ? "default" : "ghost"}
                size="sm"
                onClick={() => {
                  setSearchMode("advanced");
                  handleClearSearch();
                }}
                className="h-7 text-xs"
              >
                Advanced
              </Button> */}
              </div>
            </div>
          </div>

          {/* Search Input - Roll Number Mode */}
          {searchMode === "rollNumber" && (
            <div className="mt-3">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by roll number..."
                  value={searchTerm}
                  onChange={(e) => handleSearchInputChange(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="pl-8 pr-20 w-full md:w-[400px]"
                  disabled={isSearching}
                />
                <div className="absolute right-2 top-2 flex items-center gap-1">
                  {isSearching && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSearchMode && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearSearch}
                      className="h-6 w-6 p-0"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSearch()}
                    disabled={isSearching || !searchTerm.trim()}
                    className="h-6 w-6 p-0"
                  >
                    <Search className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Search results info */}
          <div className="text-sm text-muted-foreground mt-3">
            {isSearchMode
              ? searchMode === "rollNumber" && searchResult
                ? `Found 1 record for roll number ${searchTerm}`
                : searchMode === "advanced" && advancedSearchResults.length > 0
                  ? `Found ${advancedSearchResults.length} student(s)`
                  : "Searching..."
              : `Showing ${feeRecords.length} records`}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-white z-10">
                <TableRow>
                  <TableHead>Roll No.</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Final Fee</TableHead>
                  <TableHead>Paid Amount</TableHead>
                  <TableHead>Remaining</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentRecords.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-muted-foreground"
                    >
                      {isSearchMode ? (
                        `No fee record found for roll number "${searchTerm}"`
                      ) : isLoading ? (
                        <div className="flex justify-center items-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent mr-2"></div>
                          Loading fee records...
                        </div>
                      ) : (
                        "No fee records found"
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  currentRecords.map((record) => {
                    // const remainingAmount = record.finalFees - record.paidAmount;
                    // Use backend status if available, otherwise calculate
                    const status = record.status
                      ? convertBackendStatus(record.status)
                      : calculateFeeStatus(record.finalFees, record.paidAmount);

                    return (
                      <TableRow
                        key={record._id}
                        className={
                          record.paidAmount === 0 ? "bg-yellow-50" : ""
                        }
                      >
                        <TableCell className="font-medium">
                          {record.studentRollNo}
                          {record.paidAmount === 0 && (
                            <span className="ml-2 text-xs bg-yellow-200 text-yellow-800 px-1 py-0.5 rounded">
                              New
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{record.studentName}</TableCell>
                        <TableCell>₹{record.finalFees}</TableCell>
                        <TableCell>₹{record.paidAmount}</TableCell>
                        <TableCell>₹{record.pendingAmount}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(status)}
                            <span className={getStatusBadge(status)}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="flex gap-2 flex-col">
                          {/* Show Add Payment button only if there's remaining balance */}
                          {status !== "paid" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onAddInstallment(record)}
                                className="bg-blue-50 hover:bg-blue-100 border-blue-300 text-blue-700"
                              >
                                Add Payment
                              </Button>

                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleOpenPaymentLinkModal(record)
                                }
                                disabled={paymentLinks[record._id]?.isLoading}
                                className="bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-700"
                              >
                                {paymentLinks[record._id]?.isLoading ? (
                                  <>
                                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <Link2 className="mr-1 h-3 w-3" />
                                    Generate Payment Link
                                  </>
                                )}
                              </Button>
                            </>
                          )}

                          {/* Update Discount button */}
                          {ROLE !== "SUB_ACCOUNTS" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onUpdateDiscount(record)}
                              className="bg-purple-50 hover:bg-purple-100 border-purple-300 text-purple-700 mt-1"
                            >
                              Update Discount
                            </Button>
                          )}

                          {/* Always show View Details */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onViewDetails(record)}
                            className="mt-1"
                          >
                            View Details
                          </Button>

                          {paymentLinks[record._id]?.url && (
                            <div className="mt-1 rounded border bg-slate-50 p-2 text-xs">
                              <div className="mb-1 font-medium text-slate-700">
                                Payment URL
                              </div>
                              <div className="flex items-center gap-2">
                                <a
                                  href={paymentLinks[record._id].url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="truncate text-blue-600 underline"
                                >
                                  {paymentLinks[record._id].url}
                                </a>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleCopyPaymentLink(record)}
                                  className="h-7 px-2"
                                >
                                  <Copy className="mr-1 h-3 w-3" />
                                  Copy
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Show submissions count if any */}
                          {record.submissions &&
                            record.submissions.length > 0 && (
                              <span className="text-xs text-gray-500 mt-1">
                                {record.submissions.length} payment(s) made
                              </span>
                            )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {/* {shouldShowPagination && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="flex items-center gap-2"></div>
          </div>
        )} */}
        </CardContent>
      </Card>
    </>
  );
}

function PaymentLinkAmountDialog({
  record,
  amount,
  mobileType,
  mobileNumber,
  onAmountChange,
  onMobileTypeChange,
  onMobileNumberChange,
  onClose,
  onConfirm,
}: {
  record: FeeRecord | null;
  amount: string;
  mobileType: "student" | "parent" | "custom";
  mobileNumber: string;
  onAmountChange: (value: string) => void;
  onMobileTypeChange: (type: "student" | "parent" | "custom") => void;
  onMobileNumberChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!record) return null;

  const maxAllowedAmount = Number(
    record.pendingAmount || record.finalFees || 0,
  );

  const mobileOptions: {
    key: "student" | "parent" | "custom";
    label: string;
    value?: string;
  }[] = [
    { key: "student", label: "Student", value: record.studentMobile },
    { key: "parent", label: "Parent", value: record.parentMobile },
    { key: "custom", label: "Another Number" },
  ];

  return (
    <Dialog open={Boolean(record)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Payment Link</DialogTitle>
          <DialogDescription>
            Enter the amount and choose which mobile number to send the payment
            link to.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Amount */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Link amount{" "}
              <span className="text-muted-foreground font-normal">
                (max ₹{maxAllowedAmount})
              </span>
            </label>
            <Input
              type="number"
              min="1"
              max={maxAllowedAmount}
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
              placeholder="Enter amount"
            />
          </div>

          {/* Mobile selector */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Send link to</label>
            <div className="flex flex-col gap-2">
              {mobileOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onMobileTypeChange(opt.key)}
                  className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                    mobileType === opt.key
                      ? "border-primary bg-primary/5 font-medium"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  {/* Radio dot */}
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                      mobileType === opt.key
                        ? "border-primary"
                        : "border-muted-foreground"
                    }`}
                  >
                    {mobileType === opt.key && (
                      <span className="h-2 w-2 rounded-full bg-primary" />
                    )}
                  </span>
                  <span className="flex flex-1 items-center justify-between">
                    <span>{opt.label}</span>
                    {opt.value ? (
                      <span className="text-muted-foreground font-mono text-xs">
                        {opt.value}
                      </span>
                    ) : opt.key !== "custom" ? (
                      <span className="text-muted-foreground text-xs italic">
                        Not on record
                      </span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>

            {/* Custom number input */}
            {mobileType === "custom" && (
              <Input
                type="tel"
                maxLength={10}
                value={mobileNumber}
                onChange={(e) => onMobileNumberChange(e.target.value)}
                placeholder="Enter 10-digit mobile number"
                className="mt-2"
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>Generate Link</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
