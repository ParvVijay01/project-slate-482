import {
  exportDataByDateRangeAndModel,
  getQueryDetails,
  updateQuery,
} from "@/server/sessions";
import { Enquiry, PageDetails } from "@/types/common";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "../ui/button";
import {
  CircleCheck,
  CircleX,
  Download,
  Users,
  Calendar,
  Search,
  MessageSquare,
  Phone,
  GraduationCap,
  Clock,
  Edit3,
  Filter,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  AlertCircle,
  CheckCircle2,
  XCircle,
  MessageCircle,
  PhoneCall,
} from "lucide-react";
import QueryUpdateDialog from "./QueryUpdateDialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { Input } from "../ui/input";

const WebEnquiries = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedStatus, setSelectedStatua] = useState<string>();
  const [remark, setRemark] = useState<string>("");
  const [isUpdated, setIsUpdated] = useState<number>(0);
  const [pageDetails, setPageDetails] = useState<PageDetails>({
    page: 1,
    totalPages: 1,
    limit: 30,
  });
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [queryToUpdate, setQueryToUpdate] = useState<Enquiry>();
  const ROLE = useSelector((state: RootState) => state.auth.role);
  const [filterCriteria, setFilterCriteria] = useState<{
    startDate: string;
    endDate: string;
    model: "enquiry";
  }>({
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    model: "enquiry",
  });
  // const [showModal, setShowModal] = useState(false);
  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const respone = await getQueryDetails(
          pageDetails.page,
          pageDetails.limit,
        );
        // console.log(respone);

        setEnquiries(respone.data.enquiries);

        setPageDetails((prev) => ({
          ...prev,
          totalPages: respone.data.totalPages,
        }));
      } catch (error: any) {
        console.log(error);

        toast(error?.response?.data?.message || "Error while fetching queries");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [pageDetails.page, pageDetails.limit, isUpdated]);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toDateString();
    } catch {
      return dateStr;
    }
  };

  const goToPage = (newPage: number) => {
    if (newPage >= 1 && newPage <= pageDetails.totalPages) {
      setPageDetails({ ...pageDetails, page: newPage });
    }
  };

  const updateQueryStatus = async () => {
    try {
      if (!selectedStatus) {
        toast("Invalid selected status");
        return;
      }
      // if (queryToUpdate?.status === selectedStatus) {
      //   return;
      // }
      const response = await updateQuery(queryToUpdate?._id, {
        updatedStatus: selectedStatus,
        remark: remark,
      });
      // console.log(response);

      setSelectedStatua("");
      setRemark("");
      setQueryToUpdate(undefined);
      setIsUpdated((prev) => prev + 1);
      toast.success("Query Updated...");
    } catch (err: any) {
      toast.error(err?.respone?.data?.message || "Unable to update status");
    }
  };

  const handleDownloadExport = async () => {
    // TODO: Implement API call to download Excel data
    try {
      // console.log("downloading");

      if (filterCriteria.startDate === "" || filterCriteria.endDate === "") {
        toast.error("Please select valid start and end dates");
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
      a.download = `enquiry_${
        filterCriteria.startDate.toString().split("T")[0]
      }_${filterCriteria.endDate.toString().split("T")[0]}.xlsx`;
      a.click();

      window.URL.revokeObjectURL(url);

      toast(
        `Downloading records ${filterCriteria.startDate} to ${filterCriteria.endDate}`,
      );
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "unable to download");
    }
  };

  return (
    <div>
      {/* Header */}
      <Card className="bg-brand-n text-white border-0 shadow-xl">
        <CardHeader className="pb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-white/20 rounded-full p-3">
                <MessageSquare className="h-8 w-8 text-white" />
              </div>
              <div>
                <CardTitle className="text-3xl font-bold mb-2">
                  Student Enquiries
                </CardTitle>
                <p className="text-blue-100 text-md flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Manage and track student enquiries
                </p>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-white/10 rounded-full blur-xl"></div>
              <div className="relative bg-white/10 rounded-full p-4">
                <Users className="h-8 w-8 text-white" />
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>
      {["SUPER_ADMIN", "ADMIN", "ACCOUNTS", "STORE_ADMIN"].includes(ROLE) && (
        <Card className="shadow-md border-t-4 border-t-blue-500">
          {/* <CardHeader className="bg-brand-l">
            <CardTitle className="flex items-center gap-2 text-lg text-white">
              <Filter className="h-5 w-5  text-white" />
              Export Data
            </CardTitle>
            <CardDescription className="flex items-center gap-2 text-white">
              <Calendar className="h-4 w-4" />
              Download enquiry data for specific date range
            </CardDescription>
          </CardHeader> */}
          <CardContent className="pt-6">
            <div className="flex flex-row justify-start items-end gap-4 flex-wrap">
              <div className="space-y-2 w-52">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  Start Date
                </label>
                <Input
                  type="date"
                  value={filterCriteria.startDate}
                  onChange={(e) => {
                    setFilterCriteria((prev) => {
                      return { ...prev, startDate: e.target.value };
                    });
                  }}
                  className="border-gray-300 focus:border-blue-500"
                />
              </div>
              <div className="space-y-2 w-52">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-600" />
                  End Date
                </label>
                <Input
                  type="date"
                  value={filterCriteria.endDate}
                  onChange={(e) => {
                    setFilterCriteria((prev) => {
                      return { ...prev, endDate: e.target.value };
                    });
                  }}
                  className="border-gray-300 focus:border-blue-500"
                />
              </div>
              <div className="mt-0">
                <Button
                  onClick={() => {
                    handleDownloadExport();
                  }}
                  className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2 shadow-md transform hover:scale-105 transition-all duration-200"
                >
                  <Download className="h-4 w-4" />
                  Export Data
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      <Card className="mx-auto mt-6 shadow-lg">
        <CardHeader className="bg-brand-l border-b">
          <CardTitle className="text-xl font-semibold flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            Enquiry Management
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-brand-n text-white text-left">
                  <th className="p-4 text-center font-semibold">#</th>
                  <th className="p-4 text-center font-semibold flex items-center justify-center gap-2">
                    <Users className="h-4 w-4" />
                    Name
                  </th>
                  <th className="p-4 text-center font-semibold ">
                    {/* <Phone className="h-4 w-4 mx-auto" /> */}
                    Phone
                  </th>
                  <th className="p-4 text-center font-semibold ">
                    {/* <MessageCircle className="h-4 w-4 mx-auto" /> */}
                    Query
                  </th>
                  <th className="p-4 text-center font-semibold ">
                    {/* <GraduationCap className="h-4 w-4 mx-auto" />  */}
                    Class
                  </th>
                  <th className="p-4 text-center font-semibold">Status</th>
                  <th className="p-4 text-center font-semibold">Remark</th>
                  <th className="p-4 text-center font-semibold">
                    <Clock className="h-4 w-4 mx-auto" />
                  </th>
                  <th className="p-4 text-center font-semibold">
                    <Edit3 className="h-4 w-4 mx-auto" />
                  </th>
                </tr>
              </thead>

              <tbody>
                {enquiries.map((item, index) => (
                  <tr
                    key={index}
                    className="hover:bg-blue-50 transition-colors duration-200 border-b"
                  >
                    <td className="p-4 text-center font-medium text-gray-700">
                      {index + 1}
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
                    <td className="p-4 text-center max-w-xs">
                      <div className="flex items-center justify-center gap-2">
                        <MessageCircle className="h-4 w-4 text-blue-600" />
                        <span className="truncate text-gray-700">
                          {item.query}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <GraduationCap className="h-4 w-4 text-purple-600" />
                        <span className="font-medium text-gray-800">
                          {item.targetClass}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {item.status === "ACTIVE" && (
                          <AlertCircle className="h-5 w-5 text-yellow-500" />
                        )}
                        {item.status === "RESOLVED" && (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        )}
                        {item.status === "LOST" && (
                          <XCircle className="h-5 w-5 text-red-500" />
                        )}
                        {item.status === "FOLLOW UP REQUIRED" && (
                          <PhoneCall className="h-5 w-5 text-blue-500" />
                        )}
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            item.status === "ACTIVE"
                              ? "bg-yellow-100 text-yellow-800"
                              : item.status === "RESOLVED"
                                ? "bg-green-100 text-green-800"
                                : item.status === "FOLLOW UP REQUIRED"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-red-100 text-red-800"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="max-w-xs mx-auto">
                        <span className="text-sm text-gray-600 bg-gray-50 px-2 py-1 rounded">
                          {item.remark || "No remark"}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      {queryToUpdate?._id === item._id ? (
                        <div className="flex flex-col gap-3 p-3 bg-blue-50 rounded-lg border">
                          <div className="flex flex-row gap-2">
                            <select
                              value={selectedStatus ?? queryToUpdate.status}
                              onChange={(e) => {
                                setSelectedStatua(e.target.value);
                              }}
                              className="border rounded-md p-2 bg-white text-sm border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                            >
                              <option value="">Select status</option>
                              <option className="bg-white" value="ACTIVE">
                                🟡 Active
                              </option>
                              <option
                                className="bg-white"
                                value="FOLLOW UP REQUIRED"
                              >
                                🔵 FOLLOW UP REQUIRED
                              </option>
                              <option className="bg-white" value="RESOLVED">
                                🟢 Resolved
                              </option>
                              <option className="bg-white" value="LOST">
                                🔴 Lost
                              </option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-2">
                            <textarea
                              value={remark}
                              onChange={(e) => setRemark(e.target.value)}
                              placeholder="Add remark (optional)"
                              className="border rounded-md p-2 bg-white text-sm resize-none border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                              rows={3}
                              cols={30}
                            />
                          </div>

                          <div className="flex flex-row gap-3 justify-center items-center">
                            <Button
                              onClick={updateQueryStatus}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                            >
                              <CircleCheck size={16} />
                              Save
                            </Button>
                            <Button
                              onClick={() => {
                                setQueryToUpdate(undefined);
                                setSelectedStatua("");
                                setRemark("");
                              }}
                              size="sm"
                              variant="outline"
                              className="border-red-300 text-red-600 hover:bg-red-50 flex items-center gap-2"
                            >
                              <CircleX size={16} />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-blue-300 text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                          onClick={() => {
                            setQueryToUpdate(item);
                            setSelectedStatua("");
                            setRemark("");
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                          Update
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>

        {/* Enhanced Pagination */}
        <div className="flex items-center justify-center gap-3 p-6 bg-gray-50 border-t">
          {/* Previous Button */}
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

          {/* Page Numbers */}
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

          {/* Next Button */}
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

export default WebEnquiries;
