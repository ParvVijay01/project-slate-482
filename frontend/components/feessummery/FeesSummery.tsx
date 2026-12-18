"use client";

import React, { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  DollarSign,
  Users,
  CreditCard,
  TrendingUp,
  AlertCircle,
  FileText,
  Download,
  Calendar,
  Hash,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import {
  getStudentStatsBySessionYear,
  getSubmissionsByDate,
  fetchAllSessionsAndCurrentSession,
} from "@/server/sessions";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DateBasedResponse,
  Pagination,
  SessionYearBasedResponse,
  SearchMode,
  Statistics,
  Submission,
  SessionYear,
} from "./types";

const FeesSummery = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [searchMode, setSearchMode] = useState<SearchMode>("sessionYear");

  // Session Year Search State
  const [sessionYears, setSessionYears] = useState<SessionYear[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");

  // Date Search State
  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  // Common State
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filterApplied, setFilterApplied] = useState<string>("");

  // Fetch session years on mount
  React.useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response = await fetchAllSessionsAndCurrentSession();
        if (response.success && response.data?.ALL_SESSIONS) {
          setSessionYears(response.data.ALL_SESSIONS);
          // Set current session as default
          if (response.data.CURRENT_SESSION?.sessionYear?.sessionYear) {
            setSelectedSessionYear(
              response.data.CURRENT_SESSION.sessionYear.sessionYear
            );
          }
        }
      } catch (error) {
        console.error("Error fetching session years:", error);
        toast({
          title: "Error",
          description: "Failed to load session years",
          variant: "destructive",
        });
      }
    };
    fetchSessionYears();
  }, [toast]);

  // Fetch statistics by session year
  const fetchStatisticsBySessionYear = async () => {
    if (!selectedSessionYear) {
      toast({
        title: "Validation Error",
        description: "Please select a session year",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setError(null);
    setSubmissions([]);
    setPagination(null);

    try {
      const response: SessionYearBasedResponse =
        await getStudentStatsBySessionYear(selectedSessionYear);

      if (response.success && response.data?.statistics) {
        setStatistics(response.data.statistics);
        setFilterApplied(`Session Year: ${response.data.filter.sessionYear}`);
        toast({
          title: "Success",
          description: response.message || "Statistics fetched successfully",
        });
      } else {
        throw new Error(response.message || "Failed to fetch statistics");
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Failed to fetch fee statistics";
      setError(errorMessage);
      setStatistics(null);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch submissions by date
  const fetchSubmissionsByDate = async (page: number = 1) => {
    if (!startDate || !endDate) {
      toast({
        title: "Validation Error",
        description: "Please select both start and end dates",
        variant: "destructive",
      });
      return;
    }

    if (!selectedSessionYear) {
      toast({
        title: "Validation Error",
        description: "Please select a session year",
        variant: "destructive",
      });
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast({
        title: "Validation Error",
        description: "Start date must be before or equal to end date",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response: DateBasedResponse = await getSubmissionsByDate(
        startDate,
        endDate,
        selectedSessionYear,
        page,
        20
      );

      if (response.success && response.data?.statistics) {
        setStatistics(response.data.statistics);
        setSubmissions(response.data.submissions || []);
        setPagination(response.data.pagination);
        setCurrentPage(page);
        setFilterApplied(
          `Date Range: ${formatDate(startDate)} to ${formatDate(
            endDate
          )} | Session: ${selectedSessionYear}`
        );
        toast({
          title: "Success",
          description: response.message || "Submissions fetched successfully",
        });
      } else {
        throw new Error(response.message || "Failed to fetch submissions");
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Failed to fetch submissions";
      setError(errorMessage);
      setStatistics(null);
      setSubmissions([]);
      setPagination(null);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle search
  const handleSearch = () => {
    if (searchMode === "sessionYear") {
      fetchStatisticsBySessionYear();
    } else {
      fetchSubmissionsByDate(1);
    }
  };

  // Handle page change
  const handlePageChange = (newPage: number) => {
    if (searchMode === "date") {
      fetchSubmissionsByDate(newPage);
    }
  };

  // Toggle search mode
  const toggleSearchMode = (mode: SearchMode) => {
    setSearchMode(mode);
    setStatistics(null);
    setSubmissions([]);
    setPagination(null);
    setError(null);
    setFilterApplied("");
    setCurrentPage(1);
  };

  // Format currency
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "IST",
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  };

  // Calculate percentage
  const getPercentage = (amount: number, total: number) => {
    if (total === 0) return 0;
    return ((amount / total) * 100).toFixed(1);
  };

  // Sort payment modes by amount
  const sortedPaymentModes = statistics?.paymentModes
    ? [...statistics.paymentModes].sort((a, b) => b.amount - a.amount)
    : [];

  // Top 10 payment modes
  const topPaymentModes = sortedPaymentModes.slice(0, 10);

  // Export to CSV
  const exportToCSV = () => {
    if (!statistics) return;

    const csvRows = [
      ["Payment Mode", "Count", "Amount", "Percentage"],
      ...sortedPaymentModes.map((mode) => [
        mode.mode,
        mode.count.toString(),
        mode.amount.toString(),
        getPercentage(mode.amount, statistics.totalAmountCollected) + "%",
      ]),
    ];

    if (searchMode === "date" && submissions.length > 0) {
      csvRows.push([]);
      csvRows.push(["Submissions Detail"]);
      csvRows.push([
        "Roll No",
        "Name",
        "Class",
        "Batch",
        "Amount",
        "Mode",
        "Receipt",
        "UTR",
      ]);
      submissions.forEach((sub) => {
        csvRows.push([
          sub.studentRollNo.toString(),
          sub.studentName,
          sub.class,
          sub.batch,
          sub.amount.toString(),
          sub.mode,
          sub.receiptNumber,
          sub.UTR || "-",
        ]);
      });
    }

    const csvContent = csvRows.map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fee-statistics-${searchMode}-${filterApplied.replace(
      /[^a-zA-Z0-9]/g,
      "-"
    )}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Fee Payment Statistics
        </h1>
        <p className="text-gray-600 mt-1">
          View comprehensive payment statistics and collection data
        </p>
      </div>

      {/* Search Mode Toggle */}
      <div className="flex flex-row gap-4">
        <Card className="w-[30%]">
          <CardHeader>
            <CardTitle>Search Mode</CardTitle>
            <CardDescription>
              Choose how you want to filter the statistics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button
                onClick={() => toggleSearchMode("sessionYear")}
                variant={searchMode === "sessionYear" ? "default" : "outline"}
                className={`flex items-center gap-2  ${
                  searchMode === "sessionYear"
                    ? "bg-brand-d text-white hover:bg-brand-d-dark"
                    : "text-black"
                }`}
              >
                <Hash className="h-4 w-4" />
                By Session Year
              </Button>
              <Button
                onClick={() => toggleSearchMode("date")}
                variant={searchMode === "date" ? "default" : "outline"}
                className={`flex items-center gap-2 ${
                  searchMode === "date"
                    ? "bg-brand-d text-white hover:bg-brand-d-dark"
                    : "text-black"
                }`}
              >
                <Calendar className="h-4 w-4" />
                By Date
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Filter Section */}
        <Card className="w-[70%]">
          <CardHeader>
            <CardTitle>
              {searchMode === "sessionYear"
                ? "Filter by Session Year"
                : "Filter by Date Range"}
            </CardTitle>
            <CardDescription>
              {searchMode === "sessionYear"
                ? "Select a session year to view fee statistics"
                : "Select a session year and date range to view fee submissions"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-4">
              {searchMode === "sessionYear" ? (
                <div className="flex-1 max-w-xs space-y-2">
                  <Label htmlFor="sessionYear">Session Year</Label>
                  <Select
                    value={selectedSessionYear}
                    onValueChange={setSelectedSessionYear}
                  >
                    <SelectTrigger id="sessionYear">
                      <SelectValue placeholder="Select session year" />
                    </SelectTrigger>
                    <SelectContent>
                      {sessionYears.map((session) => (
                        <SelectItem
                          key={session._id}
                          value={session.sessionYear}
                        >
                          {session.sessionYear}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <>
                  <div className="flex-1 max-w-xs space-y-2">
                    <Label htmlFor="sessionYearDate">Session Year</Label>
                    <Select
                      value={selectedSessionYear}
                      onValueChange={setSelectedSessionYear}
                    >
                      <SelectTrigger id="sessionYearDate">
                        <SelectValue placeholder="Select session year" />
                      </SelectTrigger>
                      <SelectContent>
                        {sessionYears.map((session) => (
                          <SelectItem
                            key={session._id}
                            value={session.sessionYear}
                          >
                            {session.sessionYear}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex-1 max-w-xs space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleSearch();
                        }
                      }}
                    />
                  </div>
                  <div className="flex-1 max-w-xs space-y-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleSearch();
                        }
                      }}
                    />
                  </div>
                </>
              )}
              <Button
                onClick={handleSearch}
                disabled={loading}
                className="bg-brand-d text-white hover:bg-brand-d-dark"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Get Statistics
                  </>
                )}
              </Button>
              {statistics && (
                <Button
                  onClick={exportToCSV}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Loading statistics...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics Display */}
      {statistics && !loading && (
        <>
          {/* Summary Cards */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Overview Statistics
              {filterApplied && (
                <span className="text-sm font-normal text-gray-500">
                  ({filterApplied})
                </span>
              )}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-2 border-blue-200 bg-blue-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    Total Students
                  </CardDescription>
                  <CardTitle className="text-3xl text-blue-700">
                    {statistics.totalStudents.toLocaleString()}
                  </CardTitle>
                </CardHeader>
              </Card>

              <Card className="border-2 border-green-200 bg-green-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <CreditCard className="h-4 w-4" />
                    Total Submissions
                  </CardDescription>
                  <CardTitle className="text-3xl text-green-700">
                    {statistics.totalSubmissions.toLocaleString()}
                  </CardTitle>
                </CardHeader>
              </Card>

              <Card className="border-2 border-purple-200 bg-purple-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    Total Amount Collected
                  </CardDescription>
                  <CardTitle className="text-3xl text-purple-700">
                    {formatAmount(statistics.totalAmountCollected)}
                  </CardTitle>
                </CardHeader>
              </Card>

              {/* <Card className="border-2 border-orange-200 bg-orange-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    Avg. per Student
                  </CardDescription>
                  <CardTitle className="text-3xl text-orange-700">
                    {formatAmount(
                      statistics.totalAmountCollected / statistics.totalStudents
                    )}
                  </CardTitle>
                </CardHeader>
              </Card> */}
            </div>
          </div>

          {/* Top 10 Payment Modes */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Top 10 Payment Modes
            </h3>
            <Card>
              <CardContent className="pt-6">
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Payment Mode</TableHead>
                        <TableHead className="text-right">
                          Transaction Count
                        </TableHead>
                        <TableHead className="text-right">
                          Total Amount
                        </TableHead>
                        <TableHead className="text-right">Percentage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topPaymentModes.map((mode, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">
                            {index + 1}
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">{mode.mode}</span>
                          </TableCell>
                          <TableCell className="text-right">
                            {mode.count.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-green-600">
                            {formatAmount(mode.amount)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {getPercentage(
                                mode.amount,
                                statistics.totalAmountCollected
                              )}
                              %
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* All Payment Modes */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              All Payment Modes ({statistics.paymentModes.length})
            </h3>
            <Card>
              <CardContent className="pt-6">
                <div className="rounded-md border max-h-[600px] overflow-y-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-white z-10">
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Payment Mode</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">%</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedPaymentModes.map((mode, index) => (
                        <TableRow
                          key={index}
                          className={index < 10 ? "bg-blue-50/30" : ""}
                        >
                          <TableCell className="font-medium">
                            {index + 1}
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                index < 10 ? "font-semibold text-blue-700" : ""
                              }
                            >
                              {mode.mode}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            {mode.count.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right text-green-600 font-medium">
                            {formatAmount(mode.amount)}
                          </TableCell>
                          <TableCell className="text-right text-sm text-gray-600">
                            {getPercentage(
                              mode.amount,
                              statistics.totalAmountCollected
                            )}
                            %
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Submissions Table (Date-based search only) */}
          {searchMode === "date" && submissions.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Submission Details ({pagination?.totalRecords || 0} records)
              </h3>
              <Card>
                <CardContent className="pt-6">
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">#</TableHead>
                          <TableHead>Roll No</TableHead>
                          <TableHead>Student Name</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead>Batch</TableHead>
                          <TableHead>Session Year</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead>Mode</TableHead>
                          <TableHead>Receipt</TableHead>
                          <TableHead>UTR</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {submissions.map((submission, index) => (
                          <TableRow key={submission._id}>
                            <TableCell className="font-medium">
                              {(currentPage - 1) * 20 + index + 1}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-mono">
                                {submission.studentRollNo}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium">
                              {submission.studentName}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {submission.class}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {submission.batch}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {submission.session}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-semibold text-green-600">
                              {formatAmount(submission.amount)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  submission.mode === "UPI"
                                    ? "default"
                                    : submission.mode === "CASH"
                                    ? "secondary"
                                    : "outline"
                                }
                              >
                                {submission.mode}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {submission.receiptNumber}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground max-w-[150px] truncate">
                              {submission.UTR || "-"}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {formatDate(submission.dateOfReceipt)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination Controls */}
                  {pagination && pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {(currentPage - 1) * pagination.limit + 1} to{" "}
                        {Math.min(
                          currentPage * pagination.limit,
                          pagination.totalRecords
                        )}{" "}
                        of {pagination.totalRecords} records
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={!pagination.hasPrevPage || loading}
                          variant="outline"
                          size="sm"
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" />
                          Previous
                        </Button>
                        <div className="flex items-center gap-1">
                          {Array.from(
                            { length: pagination.totalPages },
                            (_, i) => i + 1
                          )
                            .filter((page) => {
                              // Show first page, last page, current page, and adjacent pages
                              return (
                                page === 1 ||
                                page === pagination.totalPages ||
                                Math.abs(page - currentPage) <= 1
                              );
                            })
                            .map((page, idx, arr) => (
                              <React.Fragment key={page}>
                                {idx > 0 && arr[idx - 1] !== page - 1 && (
                                  <span className="px-2 text-muted-foreground">
                                    ...
                                  </span>
                                )}
                                <Button
                                  onClick={() => handlePageChange(page)}
                                  disabled={loading}
                                  variant={
                                    page === currentPage ? "default" : "outline"
                                  }
                                  size="sm"
                                  className="w-10"
                                >
                                  {page}
                                </Button>
                              </React.Fragment>
                            ))}
                        </div>
                        <Button
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={!pagination.hasNextPage || loading}
                          variant="outline"
                          size="sm"
                        >
                          Next
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Summary Card */}
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
              <CardDescription>
                Overview of payment distribution
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h4 className="font-semibold mb-3 text-muted-foreground">
                    Submission Metrics
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Submissions per Student:</span>
                      <span className="font-semibold">
                        {(
                          statistics.totalSubmissions / statistics.totalStudents
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Payment Methods:</span>
                      <span className="font-semibold">
                        {statistics.paymentModes.length}
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-3 text-muted-foreground">
                    Average Amounts
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Per Submission:</span>
                      <span className="font-semibold text-green-600">
                        {formatAmount(
                          statistics.totalAmountCollected /
                            statistics.totalSubmissions
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Per Student:</span>
                      <span className="font-semibold text-blue-600">
                        {formatAmount(
                          statistics.totalAmountCollected /
                            statistics.totalStudents
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-3 text-muted-foreground">
                    Collection Status
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Total Collected:</span>
                      <span className="font-semibold text-purple-600 text-lg">
                        {formatAmount(statistics.totalAmountCollected)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Empty State */}
      {!statistics && !loading && !error && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium">No Statistics Available</p>
              <p className="text-sm mt-2">
                {searchMode === "sessionYear"
                  ? 'Select a session year and click "Get Statistics" to view payment data'
                  : 'Select a date range and click "Get Statistics" to view submissions'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FeesSummery;
