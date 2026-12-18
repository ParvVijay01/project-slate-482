"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getAllKits, getKitLogEntries, exportKitLogEntries } from "@/server/server";
import { KitItem } from "@/types/kits";
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Loader2,
  Package,
  PackagePlus,
  RefreshCw,
  ScrollText,
  TrendingUp,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

interface KitLogEntry {
  _id: string;
  name: string;
  description: string;
  totalQty: number;
  date: string;
  notes: string;
  action: string;
  createdAt: string;
  updatedAt: string;
}

interface KitSummary {
  name: string;
  totalAddedQty: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface LogResponse {
  success: boolean;
  kitSummary: KitSummary[];
  entries: KitLogEntry[];
  pagination: Pagination;
}

const ACTION_BADGE: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  add: {
    bg: "bg-brand-n/10 border-brand-n/30",
    text: "text-brand-d",
    label: "ADD",
  },
  remove: {
    bg: "bg-red-50 border-red-200",
    text: "text-red-700",
    label: "REMOVE",
  },
  return: {
    bg: "bg-brand-l/10 border-brand-l/30",
    text: "text-brand-d",
    label: "RETURN",
  },
  distribute: {
    bg: "bg-brand-d/10 border-brand-d/30",
    text: "text-brand-d",
    label: "DISTRIBUTE",
  },
};

function getActionStyle(action: string) {
  return (
    ACTION_BADGE[action?.toLowerCase()] ?? {
      bg: "bg-gray-50 border-gray-200",
      text: "text-gray-600",
      label: action?.toUpperCase() ?? "-",
    }
  );
}

const today = new Date().toISOString().split("T")[0];
const monthStart = new Date(new Date().setDate(1)).toISOString().split("T")[0];

const Reports = () => {
  // Filter state
  const [startDate, setStartDate] = useState<string>(monthStart);
  const [endDate, setEndDate] = useState<string>(today);
  const [kitName, setKitName] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);
  const LIMIT = 10;

  // Data state
  const [kits, setKits] = useState<KitItem[]>([]);
  const [kitsLoading, setKitsLoading] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [data, setData] = useState<LogResponse | null>(null);

  // Fetch kit list for the dropdown
  useEffect(() => {
    (async () => {
      try {
        setKitsLoading(true);
        const allKits = await getAllKits();
        setKits(allKits ?? []);
      } catch {
        toast.error("Failed to load kit list");
      } finally {
        setKitsLoading(false);
      }
    })();
  }, []);

  const fetchReport = async (pg = page) => {
    if (!startDate || !endDate) {
      toast.error("Please select start and end dates");
      return;
    }
    try {
      setLoading(true);
      const result = await getKitLogEntries({
        startDate,
        endDate,
        page: pg,
        limit: LIMIT,
        kitName,
      });
      setData(result);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ?? "Failed to fetch report",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPage(1);
    fetchReport(1);
  };

  const handleExport = async () => {
    if (!startDate || !endDate) {
      toast.error("Please select start and end dates");
      return;
    }
    try {
      setDownloading(true);
      const blob = await exportKitLogEntries({ startDate, endDate });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `KIT_LOG_ENTRIES_${startDate.replace(/-/g, "")}_${endDate.replace(/-/g, "")}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Report downloaded successfully");
    } catch (error: any) {
      toast.error(error?.message ?? "Failed to download report");
    } finally {
      setDownloading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchReport(newPage);
  };

  return (
    <div className="space-y-3">
      {/* Filter Bar */}
      <div className="bg-white border border-brand-n/20 rounded-lg px-4 py-3">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={15} className="text-brand-n" />
          <span className="text-sm font-semibold text-brand-d">
            Kit Log Report
          </span>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {/* Start Date */}
          <div className="flex flex-col gap-1 min-w-[140px]">
            <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">
              <CalendarDays size={11} />
              Start Date
            </label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 text-xs border-brand-n/30 focus:border-brand-n"
            />
          </div>

          {/* End Date */}
          <div className="flex flex-col gap-1 min-w-[140px]">
            <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">
              <CalendarDays size={11} />
              End Date
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 text-xs border-brand-n/30 focus:border-brand-n"
            />
          </div>

          {/* Kit Name */}
          <div className="flex flex-col gap-1 min-w-[200px]">
            <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">
              <Package size={11} />
              Kit Name
            </label>
            <Select value={kitName} onValueChange={setKitName}>
              <SelectTrigger className="h-8 text-xs border-gray-300">
                <SelectValue placeholder="Select kit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs font-semibold">
                  — All Kits —
                </SelectItem>
                {kitsLoading ? (
                  <SelectItem value="__loading" disabled className="text-xs">
                    Loading...
                  </SelectItem>
                ) : (
                  kits.map((kit) => (
                    <SelectItem
                      key={kit._id}
                      value={kit.name}
                      className="text-xs"
                    >
                      {kit.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Search Button */}
          <Button
            size="sm"
            onClick={handleSearch}
            disabled={loading}
            className="h-8 text-xs bg-brand-n text-white hover:bg-brand-d self-end"
          >
            {loading ? (
              <Loader2 size={13} className="mr-1.5 animate-spin" />
            ) : (
              <BarChart3 size={13} className="mr-1.5" />
            )}
            {loading ? "Loading..." : "Generate Report"}
          </Button>

          {/* Download Button */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleExport}
            disabled={downloading || !startDate || !endDate}
            className="h-8 text-xs border-brand-n/30 text-brand-n hover:bg-brand-n/5 self-end"
          >
            {downloading ? (
              <Loader2 size={13} className="mr-1.5 animate-spin" />
            ) : (
              <Download size={13} className="mr-1.5" />
            )}
            {downloading ? "Downloading..." : "Download Excel"}
          </Button>

          {data && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setData(null);
                setPage(1);
              }}
              className="h-8 text-xs border-brand-n/30 text-brand-n/70 hover:bg-brand-n/5 self-end"
            >
              <RefreshCw size={13} className="mr-1.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {data && data.kitSummary.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          {data.kitSummary.map((ks) => (
            <div
              key={ks.name}
              className="bg-white border border-brand-n/20 rounded-lg px-3 py-2.5 flex items-start gap-2"
            >
              <div className="mt-0.5">
                <PackagePlus size={14} className="text-brand-n" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-brand-n/60 uppercase tracking-wide truncate">
                  {ks.name}
                </p>
                <p className="text-lg font-bold text-brand-d leading-tight">
                  {ks.totalAddedQty}
                </p>
                <p className="text-[10px] text-brand-n/60">total added qty</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Entries Table */}
      {data && (
        <div className="bg-white border border-brand-n/20 rounded-lg overflow-hidden">
          {/* Table header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-brand-n/10">
            <div className="flex items-center gap-2">
              <ScrollText size={15} className="text-brand-n" />
              <span className="text-sm font-semibold text-brand-d">
                Log Entries
              </span>
              <span className="text-xs text-brand-n/60">
                ({data.pagination.total} records)
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <TrendingUp size={12} />
              Page {data.pagination.page} of {data.pagination.totalPages}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-brand-n/5 border-b border-brand-n/10">
                  <th className="text-left px-3 py-2 font-semibold text-gray-500 whitespace-nowrap">
                    #
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Kit Name
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Action
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Qty
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Date
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Notes
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Description
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Created At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-gray-400"
                    >
                      No entries found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  data.entries.map((entry, idx) => {
                    const actionStyle = getActionStyle(entry.action);
                    return (
                      <tr
                        key={entry._id}
                        className="hover:bg-brand-n/5 transition-colors"
                      >
                        <td className="px-3 py-2 text-brand-n/40">
                          {(data.pagination.page - 1) * LIMIT + idx + 1}
                        </td>
                        <td className="px-3 py-2 font-semibold text-brand-d whitespace-nowrap">
                          {entry.name}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold ${actionStyle.bg} ${actionStyle.text}`}
                          >
                            {actionStyle.label}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono font-semibold text-brand-d">
                          {entry.totalQty}
                        </td>
                        <td className="px-3 py-2 text-brand-n/70 whitespace-nowrap">
                          {new Date(entry.date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-3 py-2">
                          <span className="px-1.5 py-0.5 rounded bg-brand-n/5 text-brand-n border border-brand-n/20 text-[10px] font-medium">
                            {entry.notes}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-brand-n/60 max-w-[200px] truncate">
                          {entry.description}
                        </td>
                        <td className="px-3 py-2 text-brand-n/40 whitespace-nowrap">
                          {new Date(entry.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-brand-n/10">
              <span className="text-xs text-brand-n/60">
                Showing{" "}
                {Math.min(
                  (data.pagination.page - 1) * LIMIT + 1,
                  data.pagination.total,
                )}
                –
                {Math.min(
                  data.pagination.page * LIMIT,
                  data.pagination.total,
                )}{" "}
                of {data.pagination.total}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={data.pagination.page <= 1 || loading}
                  onClick={() => handlePageChange(data.pagination.page - 1)}
                  className="h-7 w-7 p-0 border-brand-n/20 text-brand-n/60"
                >
                  <ChevronLeft size={14} />
                </Button>

                {/* Page number pills */}
                {Array.from(
                  { length: data.pagination.totalPages },
                  (_, i) => i + 1,
                )
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === data.pagination.totalPages ||
                      Math.abs(p - data.pagination.page) <= 1,
                  )
                  .reduce<(number | "...")[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - (arr[idx - 1] as number) > 1) {
                      acc.push("...");
                    }
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="text-xs text-gray-400 px-1"
                      >
                        …
                      </span>
                    ) : (
                      <Button
                        key={p}
                        size="sm"
                        variant={
                          p === data.pagination.page ? "default" : "outline"
                        }
                        onClick={() => handlePageChange(p as number)}
                        disabled={loading}
                        className={`h-7 w-7 p-0 text-xs ${
                          p === data.pagination.page
                            ? "bg-brand-n text-white border-brand-n"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        {p}
                      </Button>
                    ),
                  )}

                <Button
                  size="sm"
                  variant="outline"
                  disabled={
                    data.pagination.page >= data.pagination.totalPages ||
                    loading
                  }
                  onClick={() => handlePageChange(data.pagination.page + 1)}
                  className="h-7 w-7 p-0 border-brand-n/20 text-brand-n/60"
                >
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty state before first fetch */}
      {!data && !loading && (
        <div className="bg-white border border-brand-n/20 rounded-lg px-4 py-12 flex flex-col items-center gap-3 text-center">
          <ScrollText size={32} className="text-brand-n/20" />
          <p className="text-sm font-semibold text-brand-d">
            No report generated yet
          </p>
          <p className="text-xs text-brand-n/60">
            Select a date range and kit name, then click{" "}
            <span className="font-medium text-brand-n">Generate Report</span>.
          </p>
        </div>
      )}
    </div>
  );
};

export default Reports;
