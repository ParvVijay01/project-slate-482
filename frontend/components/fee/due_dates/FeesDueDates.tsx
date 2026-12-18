"use client";
import { FeesDueDate } from "@/types/FeesDueDates";
import React, { useEffect, useRef, useState } from "react";
import {
  exportUpcommingDueDates,
  getUpcommingDueDates,
  getPendingFeesByInstallment,
} from "@/server/fee";
import { exportPendingFeesByInstallment } from "@/server/fee";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";
import toast from "react-hot-toast";
import { SessionYear } from "@/types/cwsat";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  SquareChevronLeft,
  SquareChevronRight,
  CalendarClock,
  IndianRupee,
  AlertCircle,
} from "lucide-react";
import DueDateTable from "./DueDateTable";

type Filter = {
  date_range: number;
  sessionYear: string;
};

const DATE_RANGE_OPTIONS = [
  { label: "Next 7 Days", value: 7 },
  { label: "Next 15 Days", value: 15 },
  { label: "Next 30 Days", value: 30 },
  { label: "Next 60 Days", value: 60 },
  { label: "Next 90 Days", value: 90 },
  { label: "All Upcoming", value: 5000 },
];

const FeesDueDates = () => {
  const goToRef = useRef<HTMLInputElement>(null);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });

  const [filter, setFilter] = useState<Filter>({
    date_range: 30,
    sessionYear: "2026-2027",
  });

  const [feeDueDates, setFeesDueDates] = useState<FeesDueDate[]>([]);
  const [sessionYears, setSessionYears] = useState<SessionYear[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"upcoming" | "installment">(
    "upcoming",
  );
  const [installmentFilter, setInstallmentFilter] = useState<
    "first" | "second" | "Remaining"
  >("first");

  // Fetch session years on mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response = await fetchAllSessionsAndCurrentSession();
        if (response.success && response.data?.ALL_SESSIONS) {
          setSessionYears(response.data.ALL_SESSIONS);
          if (response.data.CURRENT_SESSION?.sessionYear?.sessionYear) {
            setFilter((prev) => ({
              ...prev,
              sessionYear:
                response.data.CURRENT_SESSION.sessionYear.sessionYear,
            }));
          }
        }
      } catch (error) {
        console.error("Error fetching session years:", error);
        toast.error("Failed to load session years");
      }
    };
    fetchSessionYears();
  }, []);

  const downloadDueDatesReport = async () => {
    // Implement report download logic here
    if (filter.date_range < 0 || !filter.sessionYear) {
      toast.error("Please select valid filters before downloading");
      return;
    }
    try {
      // Create blob from response
      toast.loading("Preparing report...");
      let response;
      if (activeTab === "installment") {
        response = await exportPendingFeesByInstallment(
          filter,
          pagination,
          installmentFilter,
        );
      } else {
        response = await exportUpcommingDueDates(filter);
      }
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const suffix =
        activeTab === "installment"
          ? `installment_${installmentFilter}`
          : "upcoming";
      link.download = `${filter.sessionYear}_FeesDueDates_${suffix}_${new Date().getTime()}.xlsx`;

      // Trigger download
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(`Fees due dates report downloaded successfully!`);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to download report",
      );
    }
  };

  useEffect(() => {
    const fetchFeesDueDates = async () => {
      try {
        setLoading(true);

        let data;
        if (activeTab === "installment") {
          data = await getPendingFeesByInstallment(
            filter,
            pagination,
            installmentFilter,
          );
        } else {
          data = await getUpcommingDueDates(filter, pagination);
        }

        // console.log(data);

        if (data?.success) {
          // backend returns array in `data` key for both endpoints
          setFeesDueDates(data.data ?? []);
          setPagination((prev) => ({
            ...prev,
            totalPages: data.totalPages ?? 1,
            totalItems: data.totalItems ?? 0,
          }));
        }
      } catch (error: any) {
        toast.error("Failed to fetch due dates");
      } finally {
        setLoading(false);
      }
    };

    fetchFeesDueDates();
  }, [filter, pagination.currentPage, activeTab, installmentFilter]);

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, currentPage: page }));
  };

  const totalPending = feeDueDates.reduce((acc, r) => acc + r.pendingAmount, 0);

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CalendarClock
            size={22}
            className="text-blue-600"
            strokeWidth={1.8}
          />
          <div>
            <h1 className="text-xl font-semibold text-gray-800">
              Upcoming Fee Due Dates
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Students with pending fees and approaching due dates
            </p>
          </div>
        </div>

        {/* Summary badge */}
        {/* {!loading && feeDueDates.length > 0 && (
          <div className="flex items-center gap-5">
            <div className="text-right">
              <p className="text-xs text-gray-400">Total Records</p>
              <p className="text-lg font-bold text-gray-700">
                {pagination.totalItems}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">Total Pending (this page)</p>
              <p className="text-lg font-bold text-red-500 flex items-center gap-0.5 justify-end">
                <IndianRupee size={15} />
                {totalPending.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        )} */}
      </div>

      {/* Filters */}
      {/* Tabs: Upcoming vs Installments */}
      <div className="flex gap-2">
        <button
          onClick={() => {
            setActiveTab("upcoming");
            setPagination((prev) => ({ ...prev, currentPage: 1 }));
          }}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === "upcoming"
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-700"
            }`}
        >
          Upcoming
        </button>

        <button
          onClick={() => {
            setActiveTab("installment");
            setPagination((prev) => ({ ...prev, currentPage: 1 }));
          }}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === "installment"
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-700"
            }`}
        >
          Installments
        </button>
      </div>
      <div className="h-2" />
      <Card className="border-gray-100 shadow-sm">
        <CardContent className="py-4 px-5">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">
                Session Year
              </label>
              <Select
                value={filter.sessionYear}
                onValueChange={(value) => {
                  setFilter((prev) => ({ ...prev, sessionYear: value }));
                  setPagination((prev) => ({ ...prev, currentPage: 1 }));
                }}
              >
                <SelectTrigger className="w-40 h-9 text-sm">
                  <SelectValue placeholder="Session Year" />
                </SelectTrigger>
                <SelectContent>
                  {sessionYears.map((sy) => (
                    <SelectItem key={sy._id} value={sy.sessionYear}>
                      {sy.sessionYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">
                Date Range
              </label>
              <Select
                value={String(filter.date_range)}
                onValueChange={(value) => {
                  setFilter((prev) => ({ ...prev, date_range: Number(value) }));
                  setPagination((prev) => ({ ...prev, currentPage: 1 }));
                }}
              >
                <SelectTrigger className="w-44 h-9 text-sm">
                  <SelectValue placeholder="Select range" />
                </SelectTrigger>
                <SelectContent>
                  {DATE_RANGE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={String(opt.value)}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">
                Items Per Page
              </label>
              <Select
                value={String(pagination.itemsPerPage)}
                onValueChange={(value) => {
                  setPagination((prev) => ({
                    ...prev,
                    itemsPerPage: Number(value),
                    currentPage: 1,
                  }));
                }}
              >
                <SelectTrigger className="w-24 h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 25, 50, 100].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {activeTab === "installment" && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-500">
                  Installment
                </label>
                <Select
                  value={installmentFilter}
                  onValueChange={(value) => {
                    setInstallmentFilter(value as any);
                    setPagination((prev) => ({ ...prev, currentPage: 1 }));
                  }}
                >
                  <SelectTrigger className="w-40 h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="first">First</SelectItem>
                    <SelectItem value="second">Second</SelectItem>
                    <SelectItem value="Remaining">Remaining</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              className="bg-green-600 hover:bg-green-700 px-4 py-1.5 h-9 rounded-lg text-sm font-medium text-white transition-colors mt-6"
              onClick={downloadDueDatesReport}
            >
              Download Report
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <DueDateTable records={feeDueDates} loading={loading} />

      {/* Pagination */}
      {!loading && feeDueDates.length > 0 && (
        <div className="w-full bg-white border-t border-gray-100 py-4 flex flex-row gap-8 items-center justify-center">
          <div className="flex flex-row gap-4 items-center">
            <SquareChevronLeft
              className={`transition-all duration-150 ${pagination.currentPage > 1
                  ? "hover:cursor-pointer text-gray-400 hover:text-blue-600"
                  : "text-gray-200 cursor-not-allowed"
                }`}
              size={28}
              strokeWidth={1.5}
              onClick={() => {
                if (pagination.currentPage > 1)
                  handlePageChange(pagination.currentPage - 1);
              }}
            />
            <span className="text-sm text-gray-500 font-medium px-2">
              {pagination.currentPage}{" "}
              <span className="text-gray-300 mx-1">/</span>{" "}
              {pagination.totalPages}
            </span>
            <SquareChevronRight
              onClick={() => {
                if (pagination.currentPage < pagination.totalPages)
                  handlePageChange(pagination.currentPage + 1);
              }}
              className={`transition-all duration-150 ${pagination.currentPage < pagination.totalPages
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
              ref={goToRef}
              placeholder="Go to..."
              className="text-sm px-3 py-1.5 w-24 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-gray-700 placeholder-gray-400 transition-colors"
            />
            <Button
              className="bg-blue-600 hover:bg-blue-700 px-4 py-1.5 h-8 rounded-lg text-sm font-medium text-white transition-colors"
              onClick={() => {
                if (goToRef.current) {
                  const page = Number(goToRef.current.value);
                  if (page > 0 && page <= pagination.totalPages) {
                    handlePageChange(page);
                  }
                }
              }}
            >
              Go
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeesDueDates;
