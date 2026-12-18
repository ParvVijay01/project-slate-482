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
  getAdmissionFormsBySessionYearDate,
  fetchAllSessionsAndCurrentSession,
} from "@/server/sessions";
// import { AdmissionFormsResponse, AdmissionForm } from "@/types/admission";
import { SessionDetailsResponse, SessionYear } from "@/types/cwsat";
import { ChevronLeft, ChevronRight, Loader2, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdmissionForm, AdmissionFormsResponse } from "@/types/Admission";

export default function AdmissionFormsDisplay() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [sessionYears, setSessionYears] = useState<SessionYear[]>([]);
  const [selectedSessionYearId, setSelectedSessionYearId] =
    useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [formsData, setFormsData] = useState<AdmissionFormsResponse | null>(
    null,
  );
  // Installment due date filters
  const [filterFirstDueDate, setFilterFirstDueDate] = useState<string>("");
  const [filterSecondDueDate, setFilterSecondDueDate] = useState<string>("");

  // Fetch session years on component mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse =
          await fetchAllSessionsAndCurrentSession();
        if (response.success && response.data?.ALL_SESSIONS) {
          setSessionYears(response.data.ALL_SESSIONS);
          if (response.data.ALL_SESSIONS.length > 0) {
            setSelectedSessionYearId(response.data.ALL_SESSIONS[0]._id);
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

  // Fetch admission forms
  const fetchForms = async () => {
    if (!selectedSessionYearId || !selectedDate) {
      toast({
        title: "Validation Error",
        description: "Please select session year and date",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response: AdmissionFormsResponse =
        await getAdmissionFormsBySessionYearDate(
          selectedSessionYearId,
          selectedDate,
          currentPage,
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
          error.response?.data?.message || "Failed to fetch admission forms",
        variant: "destructive",
      });
      setFormsData(null);
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch when filters change
  useEffect(() => {
    if (selectedSessionYearId && selectedDate) {
      setCurrentPage(1);
      fetchForms();
    }
  }, [selectedSessionYearId, selectedDate]);

  // Fetch when page changes
  useEffect(() => {
    if (selectedSessionYearId && selectedDate && formsData) {
      fetchForms();
    }
  }, [currentPage, pageLimit]);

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

  // Apply installment due date filters client-side
  const filteredForms = React.useMemo(() => {
    if (!formsData) return [];
    return formsData.data.forms.filter((form: any) => {
      const firstDue = form?.fees?.installments?.first?.dueDate;
      const secondDue = form?.fees?.installments?.second?.dueDate;

      if (filterFirstDueDate && firstDue) {
        const formDate = new Date(firstDue).toISOString().split("T")[0];
        if (formDate !== filterFirstDueDate) return false;
      } else if (filterFirstDueDate && !firstDue) {
        return false;
      }

      if (filterSecondDueDate && secondDue) {
        const formDate = new Date(secondDue).toISOString().split("T")[0];
        if (formDate !== filterSecondDueDate) return false;
      } else if (filterSecondDueDate && !secondDue) {
        return false;
      }

      return true;
    });
  }, [formsData, filterFirstDueDate, filterSecondDueDate]);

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

  return (
    <div className="space-y-6 p-6">
      {/* Statistics Summary */}
      {formsData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Forms</CardDescription>
              <CardTitle className="text-3xl">
                {formsData.data.counts.totalFormsInSession}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Paid Forms</CardDescription>
              <CardTitle className="text-3xl text-green-600">
                {formsData.data.counts.totalPaidForms}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Online Forms</CardDescription>
              <CardTitle className="text-3xl text-blue-600">
                {formsData.data.counts.onlineFormCount}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Offline Forms</CardDescription>
              <CardTitle className="text-3xl text-orange-600">
                {formsData.data.counts.offlineFormCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Session Year *</label>
              <Select
                value={selectedSessionYearId}
                onValueChange={setSelectedSessionYearId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select session year" />
                </SelectTrigger>
                <SelectContent>
                  {sessionYears.map((year) => (
                    <SelectItem key={year._id} value={year._id}>
                      {year.sessionYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Date *</label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Items per page</label>
              <Select
                value={pageLimit.toString()}
                onValueChange={(value) => setPageLimit(parseInt(value))}
              >
                <SelectTrigger>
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

            <div className="space-y-2 flex items-end">
              <Button
                onClick={fetchForms}
                className="w-full bg-brand-n hover:bg-brand-d"
              >
                Load Forms
              </Button>
            </div>
          </div>

          {/* Installment Due Date Filters */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-200">
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-2">
                📅 Installment Filters
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                1st Installment Due Date
              </label>
              <Input
                type="date"
                value={filterFirstDueDate}
                onChange={(e) => setFilterFirstDueDate(e.target.value)}
                placeholder="Filter by 1st due date"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                2nd Installment Due Date
              </label>
              <Input
                type="date"
                value={filterSecondDueDate}
                onChange={(e) => setFilterSecondDueDate(e.target.value)}
                placeholder="Filter by 2nd due date"
              />
            </div>
          </div>

          {(filterFirstDueDate || filterSecondDueDate) && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-gray-500">
                Showing {filteredForms.length} of{" "}
                {formsData?.data.forms.length ?? 0} results (filtered)
              </span>
              <button
                className="text-xs text-red-500 underline"
                onClick={() => {
                  setFilterFirstDueDate("");
                  setFilterSecondDueDate("");
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Forms Table */}
      <Card>
        <CardHeader>
          <CardTitle>Admission Forms</CardTitle>
          <CardDescription>
            {formsData && formsData.data.session && (
              <>
                Session: {formsData.data.session.sessionYear} | Showing{" "}
                {formsData.data.forms.length} of{" "}
                {formsData.data.counts.totalFormsInSession} forms
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Loading forms...</span>
            </div>
          ) : !formsData || formsData.data.forms.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {!selectedDate || !selectedSessionYearId
                ? "Please select session year and date to view forms"
                : "No forms found for the selected criteria"}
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
                      <TableHead className="text-blue-700">
                        1st Inst. Amt
                      </TableHead>
                      <TableHead className="text-blue-700">
                        1st Due Date
                      </TableHead>
                      <TableHead className="text-indigo-700">
                        2nd Inst. Amt
                      </TableHead>
                      <TableHead className="text-indigo-700">
                        2nd Due Date
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredForms.map((form: any) => (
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
                            variant={getStatusBadgeVariant(form.feesStatus)}
                          >
                            {form.feesStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>{form.payment?.mode || "N/A"}</TableCell>
                        <TableCell>
                          {form.payment?.amount
                            ? formatAmount(form.payment.amount)
                            : "N/A"}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {form.payment?.receiptNumber || "N/A"}
                        </TableCell>
                        <TableCell>{formatDate(form.date)}</TableCell>
                        {/* 1st Installment */}
                        <TableCell className="text-blue-700 font-semibold">
                          {form?.fees?.installments?.first?.amount
                            ? formatAmount(form.fees.installments.first.amount)
                            : "—"}
                        </TableCell>
                        <TableCell className="text-blue-600 text-sm">
                          {form?.fees?.installments?.first?.dueDate
                            ? formatDate(form.fees.installments.first.dueDate)
                            : "—"}
                        </TableCell>
                        {/* 2nd Installment */}
                        <TableCell className="text-indigo-700 font-semibold">
                          {form?.fees?.installments?.second?.amount
                            ? formatAmount(form.fees.installments.second.amount)
                            : "—"}
                        </TableCell>
                        <TableCell className="text-indigo-600 text-sm">
                          {form?.fees?.installments?.second?.dueDate
                            ? formatDate(form.fees.installments.second.dueDate)
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {formsData.data.pagination && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Page {formsData.data.pagination.currentPage} of{" "}
                    {formsData.data.pagination.totalPages} | Total Records:{" "}
                    {formsData.data.pagination.totalRecords}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={
                        !formsData.data.pagination.hasPrevPage || loading
                      }
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((prev) => prev + 1)}
                      disabled={
                        !formsData.data.pagination.hasNextPage || loading
                      }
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
    </div>
  );
}
