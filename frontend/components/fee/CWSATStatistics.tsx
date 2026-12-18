"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  getCwsatStatistics,
  getCwsatSessionDetails,
  exportCWSATDetails,
  exportDataByDateRangeAndModel,
} from "@/server/sessions";
import {
  CWSATStatisticsResponse,
  SessionDetailsResponse,
  SessionYear,
} from "@/types/cwsat";
import {
  Loader2,
  TrendingUp,
  DollarSign,
  FileText,
  CreditCard,
  Download,
} from "lucide-react";
import { useSelector } from "react-redux";
import { Button } from "@/components/ui/button";
import CwsatExportModal from "./CwsatExportModal";
import { RootState } from "../redux/store";
import { Input } from "../ui/input";

export default function CWSATStatistics() {
  const { toast } = useToast();
  const userRole = useSelector((state: RootState) => state.auth.role);
  const [loading, setLoading] = useState(false);
  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");
  const [filterCriteria, setFilterCriteria] = useState<{
    startDate: string;
    endDate: string;
    model: "cwsat";
  }>({
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    model: "cwsat",
  });
  const [statistics, setStatistics] = useState<CWSATStatisticsResponse | null>(
    null
  );
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Check if user has access
  const hasAccess = ["SUPER_ADMIN", "ADMIN", "ACCOUNTS"].includes(userRole);

  // Fetch session years on component mount
  useEffect(() => {
    if (!hasAccess) return;

    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse = await getCwsatSessionDetails();
        if (response.success && response.data?.ALL_SESSIONS) {
          const years = response.data.ALL_SESSIONS.map(
            (session: SessionYear) => session.sessionYear
          );
          setSessionYears(years);
          if (years.length > 0) {
            setSelectedSessionYear(years[0]);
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
  }, [toast, hasAccess]);

  // Fetch statistics when session year changes
  useEffect(() => {
    if (!hasAccess || !selectedSessionYear) return;

    const fetchStatistics = async () => {
      setLoading(true);
      try {
        const response: CWSATStatisticsResponse = await getCwsatStatistics(
          selectedSessionYear
        );

        if (response.success) {
          setStatistics(response);
        } else {
          toast({
            title: "Error",
            description: response.message || "Failed to fetch statistics",
            variant: "destructive",
          });
        }
      } catch (error: any) {
        toast({
          title: "Error",
          description:
            error.response?.data?.message || "Failed to fetch CWSAT statistics",
          variant: "destructive",
        });
        setStatistics(null);
      } finally {
        setLoading(false);
      }
    };

    fetchStatistics();
  }, [selectedSessionYear, toast, hasAccess]);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const handleDownloadExport = async () => {
    // TODO: Implement API call to download Excel data
    try {
      console.log("downloading");

      if (filterCriteria.startDate === "" || filterCriteria.endDate === "") {
        toast({
          title: "Error",
          description: "Please select valid start and end dates",
        });
        return;
      }

      const response = await exportDataByDateRangeAndModel(filterCriteria);
      // console.log(response);

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `CWSAT_${
        filterCriteria.startDate.toString().split("T")[0]
      }_${filterCriteria.endDate.toString().split("T")[0]}.xlsx`;
      a.click();

      window.URL.revokeObjectURL(url);

      toast({
        title: "Download Started",
        description: `Downloading records ${filterCriteria.startDate} to ${filterCriteria.endDate}`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.response?.data?.message || "unable to download",
      });
    }
    // Add your API call here
    // Example: await downloadCWSATExcel(selectedSessionYear, rangeStart, rangeEnd);
  };

  if (!hasAccess) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-lg font-semibold">Access Denied</p>
            <p className="text-sm mt-2">
              You don't have permission to view CWSAT statistics.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Session Year Selector */}
      <Card>
        <CardHeader>
          <CardTitle>CWSAT Statistics</CardTitle>
          <CardDescription>
            View comprehensive statistics for CWSAT forms
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-row justify-start items-center  gap-4">
            <div className="space-y-2 flex-1 flex flex-row justify-start items-center gap-4 flex-wrap ">
              {/* <div className="mt-2">
                <label className="text-sm font-medium">Session Year</label>
                <Select
                  value={selectedSessionYear}
                  onValueChange={setSelectedSessionYear}
                >
                  <SelectTrigger>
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
              </div> */}

              <div className="mt-2 w-52">
                <label className="text-sm font-medium">Start Date</label>
                <Input
                  type="date"
                  value={filterCriteria.startDate}
                  onChange={(e) => {
                    setFilterCriteria((prev) => {
                      return { ...prev, startDate: e.target.value };
                    });
                  }}
                />
              </div>
              <div className="mt-0 w-52">
                <label className="text-sm font-medium">End Date</label>
                <Input
                  type="date"
                  value={filterCriteria.endDate}
                  onChange={(e) => {
                    setFilterCriteria((prev) => {
                      return { ...prev, endDate: e.target.value };
                    });
                  }}
                />
              </div>
              <div className="mt-0">
                {statistics && (
                  <Button
                    onClick={() => {
                      handleDownloadExport();
                    }}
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
      ) : statistics ? (
        <>
          {/* Form Counts Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Form Submissions
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Total Forms Submitted</CardDescription>
                  <CardTitle className="text-3xl text-green-600">
                    {statistics.data.formCounts.totalFormsSubmittedAll}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Total Paid Forms</CardDescription>
                  <CardTitle className="text-3xl text-blue-600">
                    {statistics.data.formCounts.totalFormsSubmitted}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Unpaid Forms</CardDescription>
                  <CardTitle className="text-3xl text-red-600">
                    {statistics.data.formCounts.unpaidFormsCount ?? 0}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Online Forms</CardDescription>
                  <CardTitle className="text-3xl text-green-600">
                    {statistics.data.formCounts.onlineForms}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Offline Forms</CardDescription>
                  <CardTitle className="text-3xl text-orange-600">
                    {statistics.data.formCounts.offlineForms}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Amount Statistics Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Revenue Statistics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-2 border-blue-200 bg-blue-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    Total Amount Received
                  </CardDescription>
                  <CardTitle className="text-3xl text-blue-700">
                    {formatAmount(statistics.data.amounts.totalAmountReceived)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-2 border-green-200 bg-green-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <CreditCard className="h-4 w-4" />
                    Online Payment Amount
                  </CardDescription>
                  <CardTitle className="text-3xl text-green-700">
                    {formatAmount(statistics.data.amounts.onlinePaymentAmount)}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-2 border-orange-200 bg-orange-50/50">
                <CardHeader className="pb-3">
                  <CardDescription className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" />
                    Offline Payment Amount
                  </CardDescription>
                  <CardTitle className="text-3xl text-orange-700">
                    {formatAmount(statistics.data.amounts.offlinePaymentAmount)}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>
          </div>

          {/* Summary Card */}
          <Card className="border-2 border-primary">
            <CardHeader>
              <CardTitle>Session Summary</CardTitle>
              <CardDescription>
                Overview for {statistics.data.sessionYear}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-3 text-muted-foreground">
                    Form Distribution
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Online Percentage:</span>
                      <span className="font-semibold text-green-600">
                        {statistics.data.formCounts.totalFormsSubmitted > 0
                          ? (
                              (statistics.data.formCounts.onlineForms /
                                statistics.data.formCounts
                                  .totalFormsSubmitted) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Offline Percentage:</span>
                      <span className="font-semibold text-orange-600">
                        {statistics.data.formCounts.totalFormsSubmitted > 0
                          ? (
                              (statistics.data.formCounts.offlineForms /
                                statistics.data.formCounts
                                  .totalFormsSubmitted) *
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
                    Revenue Distribution
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Online Revenue:</span>
                      <span className="font-semibold text-green-600">
                        {statistics.data.amounts.totalAmountReceived > 0
                          ? (
                              (statistics.data.amounts.onlinePaymentAmount /
                                statistics.data.amounts.totalAmountReceived) *
                              100
                            ).toFixed(1)
                          : 0}
                        %
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Offline Revenue:</span>
                      <span className="font-semibold text-orange-600">
                        {statistics.data.amounts.totalAmountReceived > 0
                          ? (
                              (statistics.data.amounts.offlinePaymentAmount /
                                statistics.data.amounts.totalAmountReceived) *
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
        </>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12 text-muted-foreground">
              No statistics available for the selected session year
            </div>
          </CardContent>
        </Card>
      )}

      {/* Export Modal */}
      <CwsatExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        totalPaidForms={statistics?.data.formCounts.totalFormsSubmitted ?? 0}
        onDownload={handleDownloadExport}
      />
    </div>
  );
}
