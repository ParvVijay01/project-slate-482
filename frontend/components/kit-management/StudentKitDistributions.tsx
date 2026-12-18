import {
  getCwsatSessionDetails,
  getKitDistributionCount,
  exportDistributedKitsBySessionAndKitId,
} from "@/server/sessions";
import { DistributionData } from "@/types/kits";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { AlertCircle, Package, TrendingUp, Download } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { SessionDetailsResponse, SessionYear } from "@/types/cwsat";

const StudentKitDistributions = () => {
  const [loading, setLoading] = useState(false);
  const [distributionData, setDistributionData] =
    useState<DistributionData | null>(null);
  // const [sessionYear, setSessionYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");
  /* =======================
       AUTO SESSION YEAR
    ======================= */
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response: SessionDetailsResponse = await getCwsatSessionDetails();
        // console.log(response);

        if (response.success && response.data?.ALL_SESSIONS) {
          const years = response.data.ALL_SESSIONS.map(
            (session: SessionYear) => session.sessionYear,
          );
          setSessionYears(years);
          if (years.length > 0) {
            setSelectedSessionYear(years[0]);
          }
        }
      } catch (error: any) {
        toast.error(
          error.response?.data?.message || "Failed to fetch session years",
        );
      }
    };

    fetchSessionYears();
  }, []);

  const fetchDistributionData = async () => {
    if (!selectedSessionYear) return;
    try {
      setLoading(true);
      const data = await getKitDistributionCount(selectedSessionYear);
      console.log(data.kits);

      setDistributionData(data);
    } catch (err: any) {
      toast.error("Failed to fetch kit distribution");
      setError(err?.message || "Error fetching distribution");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSessionYear) {
      fetchDistributionData();
    }
  }, [selectedSessionYear]);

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
    const c = name[0]?.toLowerCase(); // error
    if (c === "p") return "bg-blue-100 text-blue-700";
    if (c === "c") return "bg-green-100 text-green-700";
    if (c === "b") return "bg-purple-100 text-purple-700";
    return "bg-gray-100 text-gray-700";
  };

  const downloadKitDistribution = async (kitId: string, kitName: string) => {
    if (!selectedSessionYear) {
      toast.error("Please select a session year first");
      return;
    }

    try {
      setLoading(true);
      toast.loading("Preparing download...");

      const response = await exportDistributedKitsBySessionAndKitId(
        selectedSessionYear,
        kitId,
      );

      // Create blob from response
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${kitName}_Distribution_${selectedSessionYear}.xlsx`;

      // Trigger download
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.dismiss();
      toast.success(`${kitName} distribution data downloaded successfully!`);
    } catch (error: any) {
      toast.dismiss();
      console.error("Download error:", error);
      toast.error(
        error.response?.data?.message || "Failed to download distribution data",
      );
    } finally {
      setLoading(false);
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

      {/* SESSION INPUT */}
      <Card>
        <CardContent className="flex gap-4 items-center p-4">
          <select
            className="px-2 py-1 border-2 border-brand-d outline-brand-d"
            value={selectedSessionYear}
            onChange={(e) => {
              if (!e.target.value) return;
              setSelectedSessionYear(e.target.value);
            }}
            // onValueChange={setSelectedSessionYear}
          >
            {/* <SelectTrigger> */}
            <option value="">Select session year</option>
            {/* <SelectContent> */}
            {sessionYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
            {/* </SelectContent> */}
          </select>
          {/* <input
            value={sessionYear}
            onChange={(e) => setSessionYear(e.target.value)}
            className="border px-3 py-2 rounded-lg"
          />
          <button
            onClick={() => {
              fetchDistributionData();
            }}
            className="bg-teal-600 text-white px-4 py-2 rounded-lg"
          >
            Refresh
          </button> */}
          <p className="flex items-center gap-3 text-teal-800">
            <TrendingUp /> Student Kit Distribution Detail
          </p>
        </CardContent>
      </Card>

      {/* ERROR */}
      {error && (
        <Card className="bg-red-50 border-red-200">
          <CardContent className="flex gap-2 text-red-700 p-4">
            <AlertCircle /> {error}
          </CardContent>
        </Card>
      )}

      {/* TOTALS */}
      {/* {distributionData && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="bg-blue-50">
            <CardContent className="p-6">
              <p className="text-sm text-blue-600">Total Kits Distributed</p>
              <p className="text-3xl font-bold text-blue-700">
                {distributionData.totals.totalKitsDistributed}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-purple-50">
            <CardContent className="p-6">
              <p className="text-sm text-purple-600">
                Total Subkits Distributed
              </p>
              <p className="text-3xl font-bold text-purple-700">
                {distributionData.totals.totalSubkitsDistributed}
              </p>
            </CardContent>
          </Card>
        </div>
      )} */}

      {/* KITS + SUBKITS */}
      {distributionData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex gap-2">
              <Package /> Inventory Distribution
            </CardTitle>
          </CardHeader>

          <CardContent className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {distributionData.kits.map((kit) => (
              <div
                key={kit._id}
                className="border rounded-xl p-4 hover:shadow-md"
              >
                <div className="flex justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold">
                          {kit.name?.toUpperCase()}
                        </p>
                        <p className="text-xs text-gray-500">
                          Item: {kit?.subkits?.length || 1}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          downloadKitDistribution(kit._id, kit.name || "Kit")
                        }
                        disabled={loading}
                        className="ml-2 p-1.5 bg-brand-n hover:bg-brand-d text-white rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={`Download ${kit.name} distribution data`}
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <span className="text-xl font-bold text-teal-600 ml-2">
                    {Array.isArray(kit.subkits) && kit.subkits.length > 0
                      ? kit.subkits.reduce(
                          (acc: any, skit) =>
                            Number(skit.distributedQty) + Number(acc),
                          0,
                        )
                      : kit.distributedQty}
                  </span>
                </div>

                {kit.subkits.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 border-t pt-3">
                    {kit.subkits.map((sk) => (
                      <div
                        key={sk._id}
                        className={`px-2 py-1 rounded text-xs flex justify-between ${getSubjectColor(
                          sk?.name ?? "NA",
                        )}`}
                      >
                        <span>{sk.name?.toUpperCase()}</span>
                        <span className="font-bold">{sk.distributedQty}</span>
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
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StudentKitDistributions;
