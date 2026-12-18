"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  getAdmissionFormStatsByDateRange,
  exportDataByDateRangeAndModel,
} from "@/server/sessions";

import {
  Loader2,
  TrendingUp,
  DollarSign,
  FileText,
  Users,
  Download,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import {
  AdmissionDateRangeResponse,
  AdmissionForm,
} from "@/types/Admission";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdmissionStatistics() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<{
    startDate: string;
    endDate: string;
  }>({
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [responseData, setResponseData] =
    useState<AdmissionDateRangeResponse | null>(null);

  const [exportFilterCriteria] = useState<{
    startDate: string;
    endDate: string;
    model: "admission";
  }>({
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    model: "admission",
  });

  // Fetch data by date range
  const fetchData = useCallback(async () => {
    if (!dateRange.startDate || !dateRange.endDate) {
      toast({
        title: "Validation Error",
        description: "Please select both start and end dates",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response: AdmissionDateRangeResponse =
        await getAdmissionFormStatsByDateRange(
          dateRange.startDate,
          dateRange.endDate,
          currentPage,
          pageLimit,
        );

      if (response.success) {
        setResponseData(response);
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to fetch data",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          "Failed to fetch admission statistics",
        variant: "destructive",
      });
      setResponseData(null);
    } finally {
      setLoading(false);
    }
  }, [dateRange, currentPage, pageLimit, toast]);

  // Fetch on mount with today's date
  useEffect(() => {
    fetchData();
  }, []);

  // Fetch when page or limit changes (but not on initial mount)
  useEffect(() => {
    if (responseData) {
      fetchData();
    }
  }, [currentPage, pageLimit]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchData();
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleDownloadExport = async () => {
    try {
      if (dateRange.startDate === "" || dateRange.endDate === "") {
        toast({
          title: "Error",
          description: "Please select valid start and end dates",
        });
        return;
      }

      const response = await exportDataByDateRangeAndModel({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        model: "admission",
      });

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `admission_${
        dateRange.startDate.toString().split("T")[0]
      }_${dateRange.endDate.toString().split("T")[0]}.xlsx`;
      a.click();

      window.URL.revokeObjectURL(url);

      toast({
        title: "Download Started",
        description: `Downloading records ${dateRange.startDate} to ${dateRange.endDate}`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.response?.data?.message || "Unable to download",
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "PAID":
        return "default";
      case "PENDING_OFFLINE_VERIFICATION":
        return "secondary";
      case "PENDING_CONFIRMATION":
        return "outline";
      default:
        return "destructive";
    }
  };

  const counts = responseData?.data?.counts;
  const pagination = responseData?.data?.pagination;
  const forms = responseData?.data?.forms || [];

  return (
    <div className="space-y-6 p-6">
      {/* Date Range Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Admission Statistics</CardTitle>
          <CardDescription>
            View comprehensive statistics for admission forms by date range
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-row justify-start items-center gap-4">
            <div className="space-y-2 flex-1 flex flex-row justify-start items-center gap-4 flex-wrap">
              <div className="mt-2 w-52">
                <label className="text-sm font-medium">Start Date</label>
                <Input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => {
                    setDateRange((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }));
                  }}
                />
              </div>
              <div className="mt-0 w-52">
                <label className="text-sm font-medium">End Date</label>
                <Input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => {
                    setDateRange((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }));
                  }}
                />
              </div>
              <div className="mt-0">
                <Button
                  onClick={handleSearch}
                  className="bg-brand-n hover:bg-brand-n-dark text-white flex items-center gap-2 mt-4"
                >
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>
              <div className="mt-0">
                {responseData && (
                  <Button
                    onClick={handleDownloadExport}
                    className="bg-brand-n hover:bg-brand-n-dark text-white flex items-center gap-2 mt-4"
                  >
                    <Download className="h-4 w-4" />
                    Export Paid Data
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Loading statistics...</span>
            </div>
          </CardContent>
        </Card>
      ) : responseData ? (
        <>
          {/* Summary Cards */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Form Submissions
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Total Forms</CardDescription>
                  <CardTitle className="text-3xl text-blue-600">
                    {counts?.totalForms ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Total Paid Forms</CardDescription>
                  <CardTitle className="text-3xl text-green-600">
                    {counts?.totalPaidForms ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    Total Received Amount
                  </CardDescription>
                  <CardTitle className="text-3xl text-emerald-600">
                    {formatAmount(counts?.totalReceivedAmount ?? 0)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Unpaid Forms</CardDescription>
                  <CardTitle className="text-3xl text-red-600">
                    {(counts?.totalForms ?? 0) - (counts?.totalPaidForms ?? 0)}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Offline Forms Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Users className="h-5 w-5" />
              Offline Payments
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-2 border-orange-200 bg-orange-50/50">
                <CardHeader className="pb-3">
                  <CardDescription>Total Offline Forms</CardDescription>
                  <CardTitle className="text-3xl text-orange-700">
                    {counts?.offlineFormCount ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-2 border-orange-200 bg-orange-50/50">
                <CardHeader className="pb-3">
                  <CardDescription>Offline Paid Forms</CardDescription>
                  <CardTitle className="text-3xl text-orange-700">
                    {counts?.offlinePaidFormCount ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-2 border-orange-200 bg-orange-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    Offline Amount Received
                  </CardDescription>
                  <CardTitle className="text-3xl text-orange-700">
                    {formatAmount(counts?.totalOfflineAmount ?? 0)}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Online Forms Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Online Payments
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-2 border-green-200 bg-green-50/50">
                <CardHeader className="pb-3">
                  <CardDescription>Total Online Forms</CardDescription>
                  <CardTitle className="text-3xl text-green-700">
                    {counts?.onlineFormCount ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-2 border-green-200 bg-green-50/50">
                <CardHeader className="pb-3">
                  <CardDescription>Online Paid Forms</CardDescription>
                  <CardTitle className="text-3xl text-green-700">
                    {counts?.onlinePaidFormCount ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-2 border-green-200 bg-green-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    Online Amount Received
                  </CardDescription>
                  <CardTitle className="text-3xl text-green-700">
                    {formatAmount(counts?.totalOnlineAmount ?? 0)}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Financial Summary Card */}
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle>Financial Summary</CardTitle>
              <CardDescription>
                Total revenue for {dateRange.startDate} to {dateRange.endDate}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-3 text-muted-foreground">
                    Payment Distribution
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Online Percentage:</span>
                      <span className="font-semibold text-green-600">
                        {(counts?.totalForms ?? 0) > 0
                          ? (
                              ((counts?.onlineFormCount ?? 0) /
                                (counts?.totalForms ?? 1)) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Offline Percentage:</span>
                      <span className="font-semibold text-orange-600">
                        {(counts?.totalForms ?? 0) > 0
                          ? (
                              ((counts?.offlineFormCount ?? 0) /
                                (counts?.totalForms ?? 1)) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-3 text-muted-foreground">
                    Total Revenue
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Combined Amount:</span>
                      <span className="font-semibold text-blue-600 text-lg">
                        {formatAmount(counts?.totalReceivedAmount ?? 0)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Payment Success Rate:</span>
                      <span className="font-semibold text-green-600">
                        {(counts?.totalForms ?? 0) > 0
                          ? (
                              ((counts?.totalPaidForms ?? 0) /
                                (counts?.totalForms ?? 1)) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Forms Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Admission Forms</CardTitle>
                  <CardDescription>
                    Showing {forms.length} of{" "}
                    {pagination?.totalRecords ?? 0} forms
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium">Per page:</label>
                  <Select
                    value={pageLimit.toString()}
                    onValueChange={(value) => {
                      setPageLimit(parseInt(value));
                      setCurrentPage(1);
                    }}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {forms.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No forms found for the selected date range
                </div>
              ) : (
                <>
                  <div className="rounded-md border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Form #</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Course</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead>Mobile</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Payment Mode</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Receipt</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {forms.map((form: AdmissionForm) => (
                          <TableRow key={form._id}>
                            <TableCell className="font-medium">
                              {form.formNumber}
                            </TableCell>
                            <TableCell>{form.name}</TableCell>
                            <TableCell className="uppercase">
                              {form.course}
                            </TableCell>
                            <TableCell>{form.class}</TableCell>
                            <TableCell>{form.mobileNumber}</TableCell>
                            <TableCell>
                              <Badge
                                variant={getStatusBadgeVariant(
                                  form.feesStatus,
                                )}
                              >
                                {form.feesStatus}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {form.payment?.mode || "N/A"}
                            </TableCell>
                            <TableCell>
                              {form.payment?.amount
                                ? formatAmount(form.payment.amount)
                                : "N/A"}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {form.payment?.receiptNumber || "N/A"}
                            </TableCell>
                            <TableCell>{formatDate(form.date)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {pagination && (
                    <div className="flex items-center justify-between mt-4">
                      <div className="text-sm text-muted-foreground">
                        Page {pagination.currentPage} of{" "}
                        {pagination.totalPages} | Total Records:{" "}
                        {pagination.totalRecords}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentPage((prev) => Math.max(1, prev - 1))
                          }
                          disabled={!pagination.hasPrevPage || loading}
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" />
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setCurrentPage((prev) => prev + 1)
                          }
                          disabled={!pagination.hasNextPage || loading}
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
        </>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12 text-muted-foreground">
              No statistics available for the selected date range
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
