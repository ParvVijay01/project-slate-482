import React, { useState, useEffect } from "react";
import { Eye, Loader, X } from "lucide-react";
import {
  getCancellationsBySessionYearAndDateRange,
  getSessionYears,
} from "@/server/admission_cancel";
import { useRouter } from "next/navigation";

interface CancellationRecord {
  _id: string;
  rollNumber: number;
  name: string;
  batch: string;
  course: string;
  sessionYear: string;
  reason: string;
  cancellationRequesDate: string;
  cancellationProcessDate: string;
  cancellationRequestApprovedBy: string;
  bankDetails: {
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    accountHolderName: string;
  };
  refundDetails: {
    refundAmount: number;
    refundAccepted: boolean;
    refundProcessed: boolean;
    refundApprovedBy: string;
    refundProcessedDate: string;
  };
}

interface ApiResponse {
  records: CancellationRecord[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalRecords: number;
    totalPages: number;
  };
  aggregations: {
    totalAmountRefunded: number;
    totalRefundAccepted: number;
    totalRefundProcessed: number;
  };
}

const Refund = () => {
  const [sessionYear, setSessionYear] = useState<string>("2025-2026");
  const [sessionYears, setSessionYears] = useState<string[]>([]);
  const [sessionYearsLoading, setSessionYearsLoading] = useState(false);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [records, setRecords] = useState<CancellationRecord[]>([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalRecords: 0,
    totalPages: 1,
  });
  const [aggregations, setAggregations] = useState({
    totalAmountRefunded: 0,
    totalRefundAccepted: 0,
    totalRefundProcessed: 0,
  });
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] =
    useState<CancellationRecord | null>(null);
  const [error, setError] = useState<string>("");

  // Fetch data from API
  const fetchCancellations = async (page: number = 1) => {
    setLoading(true);
    setError("");
    try {
      const response = await getCancellationsBySessionYearAndDateRange(
        sessionYear,
        startDate || undefined,
        endDate || undefined,
        page,
        10,
      );

      setRecords(response.data?.records || []);
      setPagination(response.data?.pagination || {});
      setAggregations(response.data?.aggregations || {});
    } catch (err: any) {
      setError(err.message || "Failed to fetch cancellation records");
      console.error("Error fetching cancellations:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch on component mount with default session year
  useEffect(() => {
    fetchSessionYears();
    fetchCancellations(1);
  }, []);

  // Fetch session years
  const fetchSessionYears = async () => {
    setSessionYearsLoading(true);
    try {
      const response = await getSessionYears();
      const years =
        response.data?.ALL_SESSIONS?.map(
          (session: any) => session.sessionYear,
        ) || [];
      setSessionYears(years);

      // Set the first session year as default if available
      if (years.length > 0 && !sessionYear) {
        setSessionYear(years[0]);
      }
    } catch (err) {
      console.error("Error fetching session years:", err);
      setSessionYears(["2025-2026"]); // Fallback
    } finally {
      setSessionYearsLoading(false);
    }
  };

  // Handle filter submission
  const handleFilterSubmit = () => {
    fetchCancellations(1);
  };

  // Format currency
  const formatCurrency = (value: number) => {
    return `₹${value?.toLocaleString("en-IN") || 0}`;
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN");
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">
          Admission Cancellations & Refunds
        </h2>
        <p className="text-gray-500 mt-2">
          Track and manage admission cancellations and refund details
        </p>
      </div>

      {/* Filters Section */}
      <div className="bg-white p-6 rounded-lg shadow-md space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">Filters</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Session Year Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Session Year
            </label>
            <select
              value={sessionYear}
              onChange={(e) => setSessionYear(e.target.value)}
              disabled={sessionYearsLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              {sessionYearsLoading ? (
                <option>Loading...</option>
              ) : (
                sessionYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date (Optional)
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date (Optional)
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Search Button */}
          <div className="flex items-end gap-4">
            <button
              onClick={handleFilterSubmit}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md font-medium transition"
            >
              {loading ? "Loading..." : "Search"}
            </button>
            <button
              onClick={() => {
                router.push("/admission-cancel");
              }}
              disabled={loading}
              className="w-full bg-brand-n hover:bg-brand-d disabled:bg-gray-400 text-white px-4 py-2 rounded-md font-medium transition"
            >
              Add Refund
            </button>
          </div>
        </div>
      </div>

      {/* Aggregations Section */}
      {records.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg shadow-md border border-blue-200">
            <p className="text-sm text-gray-700 font-medium">
              Total Amount Refunded
            </p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {formatCurrency(aggregations.totalAmountRefunded)}
            </p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg shadow-md border border-green-200">
            <p className="text-sm text-gray-700 font-medium">
              Total Refunds Accepted
            </p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {aggregations.totalRefundAccepted}
            </p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg shadow-md border border-purple-200">
            <p className="text-sm text-gray-700 font-medium">
              Total Refunds Processed
            </p>
            <p className="text-2xl font-bold text-purple-600 mt-1">
              {aggregations.totalRefundProcessed}
            </p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <Loader className="animate-spin text-blue-600 mr-2" />
          <span className="text-gray-700">Loading records...</span>
        </div>
      )}

      {/* Table Section */}
      {!loading && records.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b border-gray-300">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    #
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Roll No.
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Batch
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Course
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Cancellation Date
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Refund Amount
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-800">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {records.map((record, index) => (
                  <tr
                    key={record._id}
                    className="border-b border-gray-200 hover:bg-gray-50 transition"
                  >
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {(pagination.currentPage - 1) * pagination.pageSize +
                        index +
                        1}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {record.rollNumber}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {record.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {record.batch}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {record.course}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {formatDate(record.cancellationProcessDate)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {formatCurrency(record.refundDetails.refundAmount)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {record.refundDetails.refundProcessed ? (
                        <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-medium">
                          Processed
                        </span>
                      ) : record.refundDetails.refundAccepted ? (
                        <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium">
                          Approved
                        </span>
                      ) : (
                        <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-xs font-medium">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm flex flex-row items-center gap-2">
                      <button
                        onClick={() => {
                          router.push(
                            `/update-admission-cancel/${record.rollNumber}`,
                          );
                        }}
                        className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white px-3 py-1 rounded-md text-xs font-medium transition"
                      >
                        <Eye size={14} />
                        Update
                      </button>
                      {record.refundDetails.refundAccepted ? (
                        <button
                          onClick={() => setSelectedRecord(record)}
                          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md text-xs font-medium transition"
                        >
                          <Eye size={14} /> View Details
                        </button>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="px-4 py-4 border-t border-gray-200 flex justify-between items-center">
              <button
                onClick={() => fetchCancellations(pagination.currentPage - 1)}
                disabled={pagination.currentPage === 1}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 text-gray-800 rounded-md font-medium transition"
              >
                Previous
              </button>
              <span className="text-sm text-gray-700">
                Page {pagination.currentPage} of {pagination.totalPages} (Total:{" "}
                {pagination.totalRecords} records)
              </span>
              <button
                onClick={() => fetchCancellations(pagination.currentPage + 1)}
                disabled={pagination.currentPage === pagination.totalPages}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 text-gray-800 rounded-md font-medium transition"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!loading && records.length === 0 && !error && (
        <div className="bg-gray-50 rounded-lg border border-gray-200 py-12 text-center">
          <p className="text-gray-600 font-medium">
            No cancellation records found for the selected filters.
          </p>
        </div>
      )}

      {/* Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-fadeIn">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex justify-between items-center border-b border-gray-200">
              <h3 className="text-xl font-bold text-white">
                Refund & Bank Details
              </h3>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-white hover:bg-blue-800 p-1 rounded-md transition"
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Student Information */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
                  Student Information
                </h4>
                <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-md">
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Roll Number
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.rollNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Name
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Batch
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.batch}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Course
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.course}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Reason for Cancellation
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.reason}
                    </p>
                  </div>
                </div>
              </div>

              {/* Refund Details */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <div className="w-1 h-6 bg-green-600 rounded-full"></div>
                  Refund Details
                </h4>
                <div className="grid grid-cols-2 gap-4 bg-green-50 p-4 rounded-md border border-green-200">
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Refund Amount
                    </p>
                    <p className="text-lg font-bold text-green-700">
                      {formatCurrency(
                        selectedRecord.refundDetails.refundAmount,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Refund Status
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.refundDetails.refundProcessed ? (
                        <span className="text-green-700">✓ Processed</span>
                      ) : (
                        <span className="text-blue-700">○ Accepted</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase">
                      Approved By
                    </p>
                    <p className="text-sm font-semibold text-gray-900">
                      {selectedRecord.refundDetails.refundApprovedBy || "N/A"}
                    </p>
                  </div>
                  {selectedRecord.refundDetails.refundProcessed && (
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase">
                        Processed Date
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatDate(
                          selectedRecord.refundDetails.refundProcessedDate,
                        )}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Bank Details */}
              {selectedRecord.bankDetails.bankName !== "NA" && (
                <div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <div className="w-1 h-6 bg-purple-600 rounded-full"></div>
                    Bank Details
                  </h4>
                  <div className="grid grid-cols-2 gap-4 bg-purple-50 p-4 rounded-md border border-purple-200">
                    <div className="col-span-2">
                      <p className="text-xs text-gray-500 font-medium uppercase">
                        Bank Name
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {selectedRecord.bankDetails.bankName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase">
                        Account Holder
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {selectedRecord.bankDetails.accountHolderName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium uppercase">
                        Account Number
                      </p>
                      <p className="text-sm font-semibold text-gray-900 font-mono">
                        {selectedRecord.bankDetails.accountNumber}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-gray-500 font-medium uppercase">
                        IFSC Code
                      </p>
                      <p className="text-sm font-semibold text-gray-900 font-mono">
                        {selectedRecord.bankDetails.ifscCode}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Close Button */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md font-medium transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Refund;
