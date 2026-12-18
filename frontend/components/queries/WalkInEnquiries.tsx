import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Users,
  Phone,
  MapPin,
  GraduationCap,
  MessageCircle,
  Download,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  RefreshCw,
} from "lucide-react";
import { getWalkInEnquiries, exportWalkInEnquiries } from "@/server/sessions";
import { PageDetails, WalkInEnquiry } from "@/types/common";
import {
  WALK_IN_TARGET_CLASS_OPTIONS,
  WALK_IN_STATUS_OPTIONS,
  WALK_IN_COUNSELOR_OPTIONS,
  WALK_IN_EXPORT_ROLES,
  TARGET_CLASS_DISPLAY_LABELS,
  WALK_IN_STATUS_BADGE_STYLES,
} from "../constants/QueryConstants";
import TruncatedText from "./TruncatedText";
import QuerySubmissionForm from "./QuerySubmissionForm";
import WalkInStatusUpdateDialog from "./WalkInStatusUpdateDialog";
import WalkInQueryUpdateDialog from "./WalkInQueryUpdateDialog";

const todayISO = () => new Date().toISOString().split("T")[0];

const WalkInEnquiries = () => {
  const ROLE = useSelector((state: RootState) => state.auth.role);
  const USERNAME: string = useSelector(
    (state: RootState) => state.auth.username,
  );
  const COUNTER_NUMBER = useSelector(
    (state: RootState) => state.auth.counterNumber,
  );
  const [counselorNames, setCounselorNames] = useState<string[]>(
    WALK_IN_COUNSELOR_OPTIONS,
  );
  const [loading, setLoading] = useState(false);
  const [isUpdated, setIsUpdated] = useState(0);
  const [enquiries, setEnquiries] = useState<WalkInEnquiry[]>([]);
  const [pageDetails, setPageDetails] = useState<PageDetails>({
    page: 1,
    totalPages: 1,
    limit: 25,
  });
  const [filters, setFilters] = useState({
    targetClass: "ALL",
    status: "ACTIVE",
    counselorName: "ALL",
    startDate: todayISO(),
    endDate: todayISO(),
  });

  useMemo(() => {
    if (
      !isNaN(COUNTER_NUMBER) &&
      [1, 2, 3, 4, 5].includes(COUNTER_NUMBER) &&
      !["SUPER_ADMIN", "ADMIN", "ACCOUNTS", "STORE_ADMIN"].includes(ROLE)
    ) {
      const c_names = counselorNames.filter((item) =>
        USERNAME?.trim()?.toLowerCase().includes(item?.trim()?.toLowerCase()),
      );
      setCounselorNames([...c_names]);
      setFilters((prev) => {
        return { ...prev, counselorName: c_names[0] };
      });
    }
  }, []);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const response = await getWalkInEnquiries({
          page: pageDetails.page,
          limit: pageDetails.limit,
          ...filters,
        });

        setEnquiries(response.data.enquiry ?? []);
        setPageDetails((prev) => ({
          ...prev,
          totalPages: response.data.totalPages ?? 1,
        }));
      } catch (error: any) {
        toast.error(
          error?.response?.data?.message ||
            "Error while fetching walk in queries",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [pageDetails.page, pageDetails.limit, filters, isUpdated]);

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= pageDetails.totalPages) {
      setPageDetails((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPageDetails((prev) => ({ ...prev, page: 1 }));
  };

  const handleExport = async () => {
    try {
      if (!filters.startDate || !filters.endDate) {
        toast.error("Please select valid start and end dates");
        return;
      }

      const response = await exportWalkInEnquiries(
        filters.startDate,
        filters.endDate,
      );

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `walk_in_enquiry_${filters.startDate}_${filters.endDate}.xlsx`;
      a.click();

      window.URL.revokeObjectURL(url);
      toast.success("Export started");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Unable to export data");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-brand-n text-white border-0 shadow-xl">
        <CardHeader className="pb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 rounded-full p-3">
                <MessageSquareText className="h-8 w-8 text-white" />
              </div>
              <div>
                <CardTitle className="text-3xl font-bold mb-2">
                  Walk In Enquiries
                </CardTitle>
                <p className="text-blue-100 text-md flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Manage enquiries received at the center
                </p>
              </div>
            </div>
            <QuerySubmissionForm
              COUNSELOR_OPTIONS={counselorNames}
              onCreated={() => setIsUpdated((p) => p + 1)}
            />
          </div>
        </CardHeader>
      </Card>

      <Card className="shadow-md border-t-4 border-t-blue-500">
        <CardContent className="pt-6">
          <div className="flex flex-row justify-start items-end gap-4 flex-wrap">
            <div className="space-y-2 w-48">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-blue-600" />
                Target Class
              </label>
              <select
                value={filters.targetClass}
                onChange={(e) =>
                  handleFilterChange("targetClass", e.target.value)
                }
                className="border rounded-md p-2 bg-white text-sm w-full h-10 border-gray-300 focus:border-blue-500"
              >
                {WALK_IN_TARGET_CLASS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {TARGET_CLASS_DISPLAY_LABELS[option] ?? option}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 w-48">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <Filter className="h-4 w-4 text-blue-600" />
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="border rounded-md p-2 bg-white text-sm w-full h-10 border-gray-300 focus:border-blue-500"
              >
                {WALK_IN_STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 w-48">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                Counselor
              </label>
              <select
                value={filters.counselorName}
                onChange={(e) =>
                  handleFilterChange("counselorName", e.target.value)
                }
                className="border rounded-md p-2 bg-white text-sm w-full h-10 border-gray-300 focus:border-blue-500"
              >
                {counselorNames.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 w-48">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                Start Date
              </label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) =>
                  handleFilterChange("startDate", e.target.value)
                }
                className="border-gray-300 focus:border-blue-500"
              />
            </div>
            <div className="space-y-2 w-48">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                End Date
              </label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange("endDate", e.target.value)}
                className="border-gray-300 focus:border-blue-500"
              />
            </div>
            {WALK_IN_EXPORT_ROLES.includes(ROLE) && (
              <div className="mt-0">
                <Button
                  onClick={handleExport}
                  className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2 shadow-md transform hover:scale-105 transition-all duration-200"
                >
                  <Download className="h-4 w-4" />
                  Export Data
                </Button>
              </div>
            )}
            <div className="mt-0">
              <Button
                variant="outline"
                onClick={() => setIsUpdated((p) => p + 1)}
                disabled={loading}
                className="flex items-center gap-2 border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mx-auto shadow-lg">
        <CardHeader className="bg-brand-l border-b">
          <CardTitle className="text-xl font-semibold flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-blue-600" />
            Walk In Enquiry Management
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-brand-n text-white text-left">
                  <th className="p-4 text-center font-semibold">#</th>
                  <th className="p-4 text-center font-semibold">Name</th>
                  <th className="p-4 text-center font-semibold">Mobile</th>
                  <th className="p-4 text-center font-semibold">
                    State / City
                  </th>
                  <th className="p-4 text-center font-semibold">Class</th>
                  <th className="p-4 text-center font-semibold">
                    Current Coaching
                  </th>
                  <th className="p-4 text-center font-semibold">Query</th>
                  <th className="p-4 text-center font-semibold">Status</th>
                  <th className="p-4 text-center font-semibold">Counselor</th>
                  <th className="p-4 text-center font-semibold">Remark</th>
                  <th className="p-4 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {!loading && enquiries.length === 0 && (
                  <tr>
                    <td colSpan={11} className="p-6 text-center text-gray-500">
                      No walk in enquiries found
                    </td>
                  </tr>
                )}
                {enquiries.map((item, index) => (
                  <tr
                    key={item._id}
                    className="hover:bg-blue-50 transition-colors duration-200 border-b"
                  >
                    <td className="p-4 text-center font-medium text-gray-700">
                      {(pageDetails.page - 1) * pageDetails.limit + index + 1}
                    </td>
                    <td className="p-4 text-center font-medium text-gray-800">
                      {item.name}
                    </td>
                    <td className="p-4 text-center text-gray-700">
                      <div className="flex items-center justify-center gap-2">
                        <Phone className="h-4 w-4 text-green-600" />
                        {item.mobileNumber}
                      </div>
                    </td>
                    <td className="p-4 text-center text-gray-700">
                      <div className="flex items-center justify-center gap-2">
                        <MapPin className="h-4 w-4 text-red-500" />
                        {[item.city, item.state].filter(Boolean).join(", ") ||
                          "-"}
                      </div>
                    </td>
                    <td className="p-4 text-center font-medium text-gray-800">
                      {item.targetClass}
                    </td>
                    <td className="p-4 text-center text-gray-700">
                      {item.currentCoaching || "-"}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <MessageCircle className="h-4 w-4 text-blue-600" />
                        <TruncatedText text={item.query} />
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          WALK_IN_STATUS_BADGE_STYLES[item.status] ||
                          "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-4 text-center text-gray-700">
                      {item.counselorName || "-"}
                    </td>
                    <td className="p-4 text-center">
                      <TruncatedText
                        text={item.remark}
                        emptyLabel="No remark"
                      />
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex flex-col gap-2 items-center">
                        <WalkInQueryUpdateDialog
                          enquiry={item}
                          onUpdated={() => setIsUpdated((p) => p + 1)}
                        />
                        <WalkInStatusUpdateDialog
                          enquiry={item}
                          onUpdated={() => setIsUpdated((p) => p + 1)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>

        <div className="flex items-center justify-center gap-3 p-6 bg-gray-50 border-t">
          <Button
            variant="outline"
            size="sm"
            className={`flex items-center gap-2 ${
              pageDetails.page === 1
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-blue-50 border-blue-300"
            }`}
            onClick={() => goToPage(pageDetails.page - 1)}
            disabled={pageDetails.page === 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <div className="flex gap-1">
            {[...Array(pageDetails.totalPages)].map((_, index) => {
              const pageNumber = index + 1;
              return (
                <Button
                  key={pageNumber}
                  variant={
                    pageDetails.page === pageNumber ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() => goToPage(pageNumber)}
                  className={`min-w-[2.5rem] ${
                    pageDetails.page === pageNumber
                      ? "bg-blue-600 text-white border-blue-600 hover:bg-blue-700"
                      : "hover:bg-blue-50 border-blue-300"
                  }`}
                >
                  {pageNumber}
                </Button>
              );
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            className={`flex items-center gap-2 ${
              pageDetails.page === pageDetails.totalPages
                ? "opacity-50 cursor-not-allowed"
                : "hover:bg-blue-50 border-blue-300"
            }`}
            onClick={() => goToPage(pageDetails.page + 1)}
            disabled={pageDetails.page === pageDetails.totalPages}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default WalkInEnquiries;
