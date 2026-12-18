import { getKitDemandDetailsAPI } from "@/server/sessions";
import { KitDemandResponse } from "@/types/demand";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Calendar, Layers, Package, Download, Loader2 } from "lucide-react";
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
import { exportDemandLogs } from "@/server/server";

const KitDemandLogs = () => {
  const [loading, setLoading] = useState(false);
  const [kitDemandLogs, setKitDemandLogs] = useState<
    KitDemandResponse[] | null
  >(null);

  // Download dialog states
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [downloadStartDate, setDownloadStartDate] = useState("");
  const [downloadEndDate, setDownloadEndDate] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  //  useEffect(() => {
  //    const year = new Date().getFullYear();
  //    const month = new Date().getMonth();
  //    setSessionYear(month < 3 ? `${year - 1}-${year}` : `${year}-${year + 1}`);
  //  }, []);

  const fetKitDemandLogs = async () => {
    try {
      setLoading(true);
      const data = await getKitDemandDetailsAPI();
      console.log(data);

      setKitDemandLogs(data?.data || null);
    } catch {
      toast.error("Failed to fetch extra distribution");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetKitDemandLogs();
  }, []);

  /* =======================
     HELPERS
  ======================= */
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  /* =======================
     LOADING
  ======================= */
  if (loading && !kitDemandLogs) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin h-10 w-10 border-b-2 border-teal-600 rounded-full" />
      </div>
    );
  }

  const getSizeColor = (name: string) => {
    const c = name[0]?.toLowerCase();
    if (c === "x") return "bg-blue-100 text-blue-700";
    if (c === "s") return "bg-green-100 text-green-700";
    if (c === "m") return "bg-purple-100 text-purple-700";
    return "bg-gray-100 text-gray-700";
  };

  const handleDownloadDemandLogs = async () => {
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
      const blob = await exportDemandLogs(downloadStartDate, downloadEndDate);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `kit_demand_logs_${downloadStartDate}_to_${downloadEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Kit demand logs exported successfully!");
      setShowDownloadDialog(false);
      // Reset form
      setDownloadStartDate("");
      setDownloadEndDate("");
    } catch (error: any) {
      console.error("Error downloading demand logs:", error);
      const errorMessage = error.message || "Failed to export demand logs";
      toast.error(errorMessage);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div>
      {kitDemandLogs && kitDemandLogs.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Package />
                Kit Demand Logs
              </CardTitle>
              <Button
                onClick={() => setShowDownloadDialog(true)}
                className="bg-brand-n text-white hover:bg-brand-d text-white"
              >
                <Download className="mr-2 h-4 w-4" />
                Export Logs
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {kitDemandLogs.map((log, index) => (
              <Card
                key={log._id ?? index}
                className="border-2 border-gray-200 hover:shadow-md transition"
              >
                <CardContent className="p-5 space-y-4">
                  {/* HEADER */}
                  <div className="flex flex-wrap justify-between gap-4 border-b pb-3">
                    <div>
                      <p className="text-sm text-gray-500">Parent Kit</p>
                      <p className="text-lg font-semibold text-gray-800">
                        {log.parentName}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar size={14} />
                      {log?.createdAt ? formatDate(log?.createdAt) : "N/A"}
                    </div>
                  </div>

                  {/* PARENT QTY */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-gray-500">Demanded Qty</p>
                      <p className="text-xl font-bold text-teal-600">
                        {log.parentQty}
                      </p>
                    </div>

                    {/* <div>
                      <p className="text-xs text-gray-500">Available Stock</p>
                      <p className="text-xl font-bold text-gray-700">
                        {log.parentId.totalQty}
                      </p>
                    </div> */}
                  </div>

                  {/* SUBKITS */}
                  {log.subkits && log.subkits.length > 0 && (
                    <div className="border-t pt-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Layers size={16} className="text-gray-600" />
                        <p className="text-sm font-medium text-gray-600">
                          Subkit Breakdown
                        </p>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {log.subkits.map((sk, skIndex) => (
                          <div
                            key={skIndex}
                            className={`rounded-lg px-3 py-2 text-sm flex justify-between items-center ${getSizeColor(
                              sk.subkitName,
                            )}`}
                          >
                            <div>
                              <p className="font-semibold">{sk.subkitName}</p>
                              {/* <p className="text-xs opacity-70">
                                Stock: {sk.subkitId.totalQty}
                              </p> */}
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Calendar size={14} />
                                {sk?.date ? formatDate(sk?.date) : "N/A"}
                              </div>
                            </div>

                            <span className="text-lg font-bold">{sk.qty}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Download Dialog */}
      <Dialog open={showDownloadDialog} onOpenChange={setShowDownloadDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export Kit Demand Logs
            </DialogTitle>
            <DialogDescription>
              Select date range to export kit demand logs data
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
              onClick={handleDownloadDemandLogs}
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
    </div>
  );
};

export default KitDemandLogs;
