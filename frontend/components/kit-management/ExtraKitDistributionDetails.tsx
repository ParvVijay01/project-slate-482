import { getExtraDistributionCount } from "@/server/sessions";
import { ExtraDistributionData } from "@/types/kits";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Calendar,
  Users,
  Package,
  Download,
  Loader2,
  Trash2,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  exportExtraAssignments,
  deleteExtraAssignment,
  getExtraAssignmentTotals,
  exportExtraAssignmentsByKit,
} from "@/server/server";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

const ExtraKitDistributionDetails = () => {
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"detailed" | "quick">("detailed");
  const [totalsLoading, setTotalsLoading] = useState(false);
  const [totalsData, setTotalsData] = useState<any[]>([]);
  const [downloadingKitId, setDownloadingKitId] = useState<string | null>(null);
  const [extraDistributionData, setExtraDistributionData] =
    useState<ExtraDistributionData | null>(null);
  const [sessionYear, setSessionYear] = useState("");

  // Download dialog states
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [downloadStartDate, setDownloadStartDate] = useState("");
  const [downloadEndDate, setDownloadEndDate] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<
    string | null
  >(null);
  const [restockChoice, setRestockChoice] = useState("true");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const year = new Date().getFullYear();
    const month = new Date().getMonth();
    setSessionYear(month < 3 ? `${year - 1}-${year}` : `${year}-${year + 1}`);
  }, []);

  const fetchExtraDistributionData = async () => {
    try {
      setLoading(true);
      const data = await getExtraDistributionCount();
      setExtraDistributionData(data);
    } catch {
      toast.error("Failed to fetch extra distribution");
    } finally {
      setLoading(false);
    }
  };

  const fetchTotals = async () => {
    try {
      setTotalsLoading(true);
      const resp = await getExtraAssignmentTotals();
      if (resp && resp.success) {
        setTotalsData(resp.data || []);
      } else {
        setTotalsData([]);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch kit totals");
    } finally {
      setTotalsLoading(false);
    }
  };

  useEffect(() => {
    if (sessionYear) fetchExtraDistributionData();
  }, [sessionYear]);

  useEffect(() => {
    if (viewMode === "quick") fetchTotals();
  }, [viewMode]);

  /* =======================
     HELPERS
  ======================= */
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const getSubjectColor = (name: string) => {
    const c = name[0]?.toLowerCase();
    if (c === "p") return "bg-blue-100 text-blue-700";
    if (c === "c") return "bg-green-100 text-green-700";
    if (c === "b") return "bg-purple-100 text-purple-700";
    return "bg-gray-100 text-gray-700";
  };

  const handleDownloadExtraAssignments = async () => {
    if (!downloadStartDate || !downloadEndDate) {
      toast.error("Please select start date and end date");
      return;
    }

    const start = new Date(downloadStartDate);
    const end = new Date(downloadEndDate);

    if (start > end) {
      toast.error("Start date must be before or equal to end date");
      return;
    }

    setIsDownloading(true);
    try {
      const blob = await exportExtraAssignments(
        downloadStartDate,
        downloadEndDate,
      );

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `extra_kit_assignments_${downloadStartDate}_to_${downloadEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Extra kit assignments exported successfully!");
      setShowDownloadDialog(false);
      // Reset form
      setDownloadStartDate("");
      setDownloadEndDate("");
    } catch (error: any) {
      console.error("Error downloading extra assignments:", error);
      const errorMessage =
        error.message || "Failed to export extra assignments";
      toast.error(errorMessage);
    } finally {
      setIsDownloading(false);
    }
  };

  const openDeleteDialog = (assignmentId: string) => {
    setSelectedAssignmentId(assignmentId);
    setRestockChoice("true");
    setShowDeleteDialog(true);
  };

  const handleDeleteAssignment = async () => {
    if (!selectedAssignmentId) return;

    setIsDeleting(true);
    try {
      const result = await deleteExtraAssignment(
        selectedAssignmentId,
        restockChoice === "true",
      );
      toast.success(result?.message || "Extra kit assignment deleted");
      setShowDeleteDialog(false);
      setSelectedAssignmentId(null);
      await fetchExtraDistributionData();
    } catch (error: any) {
      const message = error?.message || "Failed to delete extra assignment";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadByKit = async (kitId: string, kitName: string) => {
    try {
      setDownloadingKitId(kitId);
      const blobData = await exportExtraAssignmentsByKit(kitId);

      const url = window.URL.createObjectURL(blobData);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${kitName.replace(/\s+/g, "_")}_${kitId}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Download started");
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Failed to download kit data");
    } finally {
      setDownloadingKitId(null);
    }
  };

  /* =======================
     LOADING
  ======================= */
  if (loading && !extraDistributionData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin h-10 w-10 border-b-2 border-teal-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* View mode toggle */}
      <div className="flex items-center justify-end gap-3">
        <div className="text-sm text-gray-600">View</div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode("detailed")}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              viewMode === "detailed" ? "bg-brand-n text-white" : "bg-gray-100"
            }`}
          >
            Detailed
          </button>
          <button
            onClick={() => setViewMode("quick")}
            className={`px-3 py-1 rounded-md text-sm font-medium ${
              viewMode === "quick" ? "bg-brand-n text-white" : "bg-gray-100"
            }`}
          >
            Quick
          </button>
        </div>
      </div>

      {viewMode === "detailed" &&
        extraDistributionData &&
        extraDistributionData.data.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Users />
                  Extra Kit / Stationary Assignments (
                  {extraDistributionData.count})
                </CardTitle>
                <Button
                  onClick={() => setShowDownloadDialog(true)}
                  className="bg-brand-n text-white hover:bg-brand-d"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export Data
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              <div className="grid gap-4 grid-cols-1">
                {extraDistributionData.data.map((d) => (
                  <Card
                    key={d._id}
                    className="border-2 border-gray-200 hover:shadow-md transition h-full"
                  >
                    <CardContent className="p-5 space-y-4">
                      {/* HEADER */}
                      <div className="flex flex-wrap justify-between gap-3 border-b pb-3">
                        <div>
                          <p className="text-sm text-gray-500">Issued To</p>
                          <p className="font-semibold text-gray-800">
                            {d.askedBy?.toUpperCase()}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Calendar size={14} />
                            {formatDate(d.date)}
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(d._id)}
                            disabled={
                              isDeleting && selectedAssignmentId === d._id
                            }
                          >
                            {isDeleting && selectedAssignmentId === d._id ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Deleting...
                              </>
                            ) : (
                              <>
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </>
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* REASON */}
                      <div>
                        <p className="text-xs text-gray-500 mb-1">
                          Reason of Request
                        </p>
                        <p className="text-sm text-gray-700">{d.reason}</p>
                      </div>

                      {/* KITS */}
                      <div className="space-y-4">
                        {d.kits.map((k, idx) => (
                          <div
                            key={idx}
                            className="bg-gray-50 rounded-lg p-4 border"
                          >
                            {/* KIT HEADER */}
                            <div className="flex justify-between items-center mb-2">
                              <div className="flex items-center gap-2">
                                <Package size={16} className="text-teal-600" />
                                <span className="font-semibold text-gray-800">
                                  {k._id.name?.toUpperCase()}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded-full">
                                  Qty: {k.qty}
                                </span>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    handleDownloadByKit(k._id._id, k._id.name)
                                  }
                                  disabled={downloadingKitId === k._id._id}
                                  className="bg-brand-n text-white"
                                >
                                  {downloadingKitId === k._id._id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Download className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </div>

                            <p className="text-xs text-gray-500 mb-3">
                              Issued on {formatDate(k.date)}
                            </p>

                            {/* SUBKITS */}
                            {k.SUBKITS && k.SUBKITS.length > 0 && (
                              <div className="border-t pt-3">
                                <p className="text-xs font-medium text-gray-500 mb-2">
                                  Subkits
                                </p>

                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                  {k.SUBKITS.map((s, sidx) => (
                                    <div
                                      key={sidx}
                                      className={`px-2 py-1 rounded-lg text-xs flex justify-between ${getSubjectColor(
                                        s._id.name,
                                      )}`}
                                    >
                                      <span className="font-medium">
                                        {s._id.name}
                                      </span>
                                      <span className="font-bold">
                                        ×{s.qty}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

      {viewMode === "quick" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex gap-2">
              <Package /> Quick Kit Distribution Totals
            </CardTitle>
          </CardHeader>

          <CardContent className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {totalsLoading ? (
              <div className="flex justify-center col-span-full py-8">
                <Loader2 className="h-6 w-6 animate-spin text-brand-n" />
              </div>
            ) : totalsData.length === 0 ? (
              <p className="text-sm text-gray-500 col-span-full">
                No data available
              </p>
            ) : (
              <>
                {totalsData.map((kit) => (
                  <div
                    key={kit.kitId}
                    className="border rounded-xl p-4 hover:shadow-md"
                  >
                    <div className="flex justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-semibold">
                              {kit.kitName?.toUpperCase()}
                            </p>
                            <p className="text-xs text-gray-500">
                              Item: {kit.subkits?.length || 1}
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              handleDownloadByKit(kit.kitId, kit.kitName)
                            }
                            disabled={downloadingKitId === kit.kitId}
                            className="ml-2 p-1.5 bg-brand-n hover:bg-brand-d text-white rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            title={`Download ${kit.kitName} distribution data`}
                          >
                            {downloadingKitId === kit.kitId ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {/* <span className="text-xl font-bold text-teal-600 ml-2">
                        {kit.totalQtyDistributed}
                      </span> */}
                    </div>

                    {kit.subkits && kit.subkits.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 border-t pt-3">
                        {kit.subkits.map((s: any) => (
                          <div
                            key={s.subkitId || s._id || s.subkitName}
                            className="px-2 py-1 rounded text-xs flex justify-between bg-blue-50 border border-blue-200"
                          >
                            <span>{s.subkitName?.toUpperCase()}</span>
                            <span className="font-bold">
                              {s.totalQtyDistributed}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic mt-2">
                        No subkits
                      </p>
                    )}
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Download Dialog */}
      <Dialog open={showDownloadDialog} onOpenChange={setShowDownloadDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Extra Kit Assignments
            </DialogTitle>
            <DialogDescription>
              Select date range to export extra kit distribution data
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Date *</label>
              <Input
                type="date"
                value={downloadStartDate}
                onChange={(e) => setDownloadStartDate(e.target.value)}
                disabled={isDownloading}
                max={downloadEndDate || undefined}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">End Date *</label>
              <Input
                type="date"
                value={downloadEndDate}
                onChange={(e) => setDownloadEndDate(e.target.value)}
                disabled={isDownloading}
                min={downloadStartDate || undefined}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowDownloadDialog(false);
                setDownloadStartDate("");
                setDownloadEndDate("");
              }}
              disabled={isDownloading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDownloadExtraAssignments}
              disabled={isDownloading || !downloadStartDate || !downloadEndDate}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog
        open={showDeleteDialog}
        onOpenChange={(open) => {
          setShowDeleteDialog(open);
          if (!open) {
            setSelectedAssignmentId(null);
            setRestockChoice("true");
          }
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" />
              Delete Extra Kit Assignment
            </DialogTitle>
            <DialogDescription>
              Choose whether you want to restock the items before deleting.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <RadioGroup
              value={restockChoice}
              onValueChange={setRestockChoice}
              className="gap-3"
            >
              <div className="flex items-center gap-3 rounded-md border px-3 py-2">
                <RadioGroupItem value="true" id="restock-yes" />
                <Label htmlFor="restock-yes">Yes, restock items</Label>
              </div>
              <div className="flex items-center gap-3 rounded-md border px-3 py-2">
                <RadioGroupItem value="false" id="restock-no" />
                <Label htmlFor="restock-no">No, delete without restock</Label>
              </div>
            </RadioGroup>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedAssignmentId(null);
              }}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAssignment}
              disabled={!selectedAssignmentId || isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Assignment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExtraKitDistributionDetails;
