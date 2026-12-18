"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getKitDistributionCount,
  getExtraDistributionCount,
  exportDistributedKitsByBatch,
  getCwsatSessionDetails,
} from "@/server/sessions";
import toast from "react-hot-toast";
import { TrendingUp, Download, X } from "lucide-react";
import { Button } from "./ui/button";
import { DistributionData, ExtraDistributionData } from "@/types/kits";
import { SessionDetailsResponse, SessionYear } from "@/types/cwsat";
import StudentKitDistributions from "./kit-management/StudentKitDistributions";
import ExtraKitDistributionDetails from "./kit-management/ExtraKitDistributionDetails";
import KitDemandLogs from "./kit-management/KitDemandLogs";

const COURSE_AND_BATCH_MAP = {
  nurture: ["MNP-1"],
  enthuse: ["MEP-1", "MEP-2"],
  achiever: [
    "MAZA-1",
    "MAZA-2",
    "MAZA-3",
    "MAZA-4",
    "MAZA-5",
    "MAZA-6",
    "MAZA-7",
    "MAZA-8",
    "MAZA-9",
  ],
  "cw-nts": ["NTS-P1", "NTS-P2"],
  "study-material": ["study-material"],
};

/* =======================
   TYPES
======================= */

/* =======================
   COMPONENT
======================= */
const KitDistributionDetails = () => {
  const [loading, setLoading] = useState(false);
  const [distributionData, setDistributionData] =
    useState<DistributionData | null>(null);
  const [extraDistributionData, setExtraDistributionData] =
    useState<ExtraDistributionData | null>(null);
  const [sessionYear, setSessionYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"student" | "extra" | "demand" | "s-list">(
    "student",
  );
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [downloadingBatch, setDownloadingBatch] = useState<string | null>(null);
  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");
  const [modalSessionYear, setModalSessionYear] = useState<string>("");

  /* =======================
     AUTO SESSION YEAR
  ======================= */
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse = await getCwsatSessionDetails();
        if (response.success && response.data?.ALL_SESSIONS) {
          const years = response.data.ALL_SESSIONS.map(
            (session: SessionYear) => session.sessionYear,
          );
          setSessionYears(years);
          if (years.length > 0) {
            setSelectedSessionYear(years[0]);
            setSessionYear(years[0]);
          }
        }
      } catch (error: any) {
        toast.error(
          error.response?.data?.message || "Failed to fetch session years",
        );
        // Fallback to auto-generated session year
        const year = new Date().getFullYear();
        const month = new Date().getMonth();
        const autoSessionYear =
          month < 3 ? `${year - 1}-${year}` : `${year}-${year + 1}`;
        setSessionYear(autoSessionYear);
        setSelectedSessionYear(autoSessionYear);
        setSessionYears([autoSessionYear]);
      }
    };

    fetchSessionYears();
  }, []);

  /* =======================
     API CALLS
  ======================= */
  const fetchDistributionData = async () => {
    if (!sessionYear) return;
    try {
      setLoading(true);
      const data = await getKitDistributionCount(sessionYear);
      setDistributionData(data);
    } catch (err: any) {
      toast.error("Failed to fetch kit distribution");
      setError(err?.message || "Error fetching distribution");
    } finally {
      setLoading(false);
    }
  };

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

  useEffect(() => {
    if (sessionYear) {
      fetchDistributionData();
      fetchExtraDistributionData();
    }
  }, [sessionYear]);

  const handleSessionYearChange = (newSessionYear: string) => {
    setSelectedSessionYear(newSessionYear);
    setSessionYear(newSessionYear);
  };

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

  const downloadBatchData = async (batchName: string, courseName: string) => {
    if (!modalSessionYear) {
      toast.error("Session year not available");
      return;
    }

    try {
      setDownloadingBatch(batchName);
      toast.loading(`Preparing download for ${batchName}...`);

      const response = await exportDistributedKitsByBatch(
        modalSessionYear,
        batchName,
      );

      // Create blob from response
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${courseName}_${batchName}_Distribution_${modalSessionYear}.xlsx`;

      // Trigger download
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(`${batchName} distribution data downloaded successfully!`);
    } catch (error: any) {
      toast.dismiss();
      console.error("Download error:", error);
      toast.error(
        error.response?.data?.message ||
          "Failed to download batch distribution data",
      );
    } finally {
      setDownloadingBatch(null);
    }
  };

  /* =======================
     LOADING
  ======================= */
  if (loading && !distributionData) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin h-10 w-10 border-b-2 border-teal-600 rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <Card className="bg-gradient-to-r from-teal-50 to-cyan-50">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-3 text-teal-800">
              <TrendingUp />
              Inventory Distribution Detail
            </CardTitle>
          </div>

          {/* Tab Buttons */}
          <div className="flex flex-row gap-2 mt-4">
            <Button
              className={`${
                tab === "student"
                  ? "bg-white text-bg-brand-d border-2 rounded-sm border-brand-d hover:bg-white"
                  : "bg-brand-n hover:bg-brand-d"
              }`}
              onClick={() => setTab("student")}
            >
              Student Distribution
            </Button>
            <Button
              className={` ${
                tab === "extra"
                  ? "bg-white text-bg-brand-d border-2 rounded-sm border-brand-d hover:bg-white"
                  : "bg-brand-n hover:bg-brand-d"
              }`}
              onClick={() => setTab("extra")}
            >
              Extra Distribution
            </Button>
            <Button
              className={` ${
                tab === "demand"
                  ? "bg-white text-bg-brand-d border-2 rounded-sm border-brand-d hover:bg-white"
                  : "bg-brand-n hover:bg-brand-d"
              }`}
              onClick={() => setTab("demand")}
            >
              Demand Request
            </Button>
            <Button
              className="bg-purple-600 hover:bg-purple-700 text-white"
              onClick={() => {
                setShowBatchModal(true);
                setModalSessionYear(selectedSessionYear);
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Batch Export
            </Button>
          </div>
        </CardHeader>
      </Card>

      {tab === "student" && <StudentKitDistributions />}
      {tab === "extra" && <ExtraKitDistributionDetails />}
      {tab === "demand" && <KitDemandLogs />}
      {/* {tab === "s-list" && <StudentKitsBySessionYear />} */}

      {/* Batch Export Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-bold text-gray-800">
                Export Kit Distribution by Batch
              </h2>
              <button
                onClick={() => setShowBatchModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Session Year:
                </label>
                <select
                  className="w-full px-3 py-2 border-2 border-gray-300 outline-blue-500 rounded-lg bg-white text-gray-800 font-semibold"
                  value={modalSessionYear}
                  onChange={(e) => setModalSessionYear(e.target.value)}
                >
                  <option value="">Select Session Year</option>
                  {sessionYears.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                {modalSessionYear && (
                  <p className="text-sm text-gray-600 mt-2">
                    Selected:{" "}
                    <span className="font-semibold">{modalSessionYear}</span>
                  </p>
                )}
              </div>

              <div className="space-y-6">
                {Object.entries(COURSE_AND_BATCH_MAP).map(
                  ([course, batches]) => (
                    <div key={course} className="">
                      <h3 className="text-lg font-semibold text-gray-800 mb-3 capitalize">
                        {course.replace("-", " ")} Course
                      </h3>

                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {batches.map((batch) => (
                          <button
                            key={batch}
                            onClick={() => downloadBatchData(batch, course)}
                            disabled={
                              downloadingBatch === batch || !modalSessionYear
                            }
                            className={`
                            p-3 border border-gray-300 rounded-lg text-left transition-all duration-200
                            ${
                              downloadingBatch === batch || !modalSessionYear
                                ? "bg-gray-100 cursor-not-allowed opacity-50"
                                : "hover:bg-blue-50 hover:border-blue-300 active:bg-blue-100"
                            }
                          `}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-gray-800">
                                  {batch}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {course} batch
                                </p>
                              </div>
                              {downloadingBatch === batch ? (
                                <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                              ) : (
                                <Download className="h-4 w-4 text-blue-600" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>

            <div className="border-t p-6">
              <Button
                onClick={() => setShowBatchModal(false)}
                variant="outline"
                className="w-full"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KitDistributionDetails;
