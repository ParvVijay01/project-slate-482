import React, { useEffect, useRef, useState } from "react";
// import refundsDummy from "../dummy_data/refund";
import {
  ChevronDown,
  ChevronUp,
  SquareChevronLeft,
  SquareChevronRight,
} from "lucide-react";
import { Refund } from "@/types/refund";
import {
  deleteRefundByRollNumber,
  getRefundData,
  getRefundsDataByRollNumberAndStatus,
} from "@/server/update-students";
import toast from "react-hot-toast";
import { Button } from "../ui/button";
import { confirmAlert } from "react-confirm-alert";
type Props = {
  setViewRefund: React.Dispatch<React.SetStateAction<Refund | null>>;
  setRefundApproval: React.Dispatch<React.SetStateAction<Refund | null>>;
  setSelectedRollNumber: React.Dispatch<React.SetStateAction<number | null>>;
};

const PendingRefunds: React.FC<Props> = ({
  setViewRefund,
  setRefundApproval,
  setSelectedRollNumber,
}) => {
  const [sort, setSort] = React.useState<"rnd" | "asc" | "desc">("rnd");
  // const [pendingRefundsData, setPendingRefundData] = useState<Refund[]>([
  //   ...refundsDummy.filter((ref) => {
  //     return ref.status === "PENDING";
  //   }),
  // ]);
  const renderSortClick = () => {
    if (sort === "asc") {
      return (
        <ChevronUp
          className=" ml-2 cursor-pointer"
          onClick={() => setSort("desc")}
          size={16}
        />
      );
    } else if (sort === "desc") {
      return (
        <ChevronDown
          className=" ml-2 cursor-pointer"
          onClick={() => setSort("asc")}
          size={16}
        />
      );
    } else {
      return (
        <div className="flex flex-row">
          <ChevronUp
            className=" ml-2 cursor-pointer"
            onClick={() => setSort("desc")}
            size={16}
          />

          <ChevronDown
            className=" ml-2 cursor-pointer"
            onClick={() => setSort("asc")}
            size={16}
          />
        </div>
      );
    }
  };

  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const displayCurrentPage = totalPages === 0 ? 0 : pageNumber;
  const [refundData, setRefundData] = useState<Refund[]>([]);
  const [searchRollNumber, setSearchRollNumber] = useState<number | null>(1);
  const [showSearchRollNumber, setShowSearchRollNumber] =
    useState<boolean>(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const fetchRefunds = async () => {
        // Simulate API call
        const response = await getRefundData("PENDING", pageNumber, 20);
        // console.log(response);
        setRefundData(response.data.DATA);
        setTotalPages(response.data.totalPages);
      };
      fetchRefunds();
    } catch (error) {
      console.log(error);

      toast.error("Failed to fetch refund data");
    }
  }, [pageNumber]);

  useEffect(() => {
    // let sortedRefunds = [...refundsDummy];
    if (sort === "asc") {
      refundData.sort((a, b) => a.refundAmount - b.refundAmount);
    } else if (sort === "desc") {
      refundData.sort((a, b) => b.refundAmount - a.refundAmount);
    }
  }, [sort]);

  const handleRefundEditClick = (refund: Refund) => {
    // console.log(refund);

    setViewRefund(null);
    setRefundApproval(refund);
    setSelectedRollNumber(refund.rollNumber);
  };

  const handleSearch = async () => {
    try {
      //  const fetchRefunds = async () => {
      // Simulate API call
      const response = await getRefundsDataByRollNumberAndStatus(
        searchRollNumber ?? 0,
        "PENDING"
      );
      // console.log(response);
      setRefundData(response.data.DATA);
      setTotalPages(response.data.totalPages);
      //  };
      //  fetchRefunds();
    } catch (error) {
      console.log(error);

      toast.error("Failed to fetch refund data");
    }
  };

  const handleDelete = async (rollNumber: number) => {
    try {
      const response = await deleteRefundByRollNumber(rollNumber);
      toast.success("Refund record deleted successfully");
    } catch (error) {
      console.log(error);
      toast.error("Failed to delete refund record");
    } finally {
      setRefundData((prev) =>
        prev.filter((refund) => refund.rollNumber !== rollNumber)
      );
    }
  };

  const confirmDelete = (rollNumber: number) => {
    confirmAlert({
      title: "Confirm to DELETE",
      message: "Are you sure to do this.",
      buttons: [
        {
          label: "Yes",
          onClick: () => handleDelete(rollNumber),
        },
        {
          label: "No",
          onClick: () => void 0,
        },
      ],
    });
  };
  // useEffect(() => {});

  return (
    <div className="p-6">
      {/* <h1 className="text-2xl font-bold text-gray-900 mb-6">All Refunds</h1> */}

      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 rounded-lg shadow-sm">
          <thead className="bg-gray-50">
            <tr>
              <th
                onClick={() => {
                  setShowSearchRollNumber(!showSearchRollNumber);
                  if (!showSearchRollNumber) {
                    setSearchRollNumber(null);
                  }
                }}
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b relative hover:cursor-pointer"
              >
                Roll Number
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b flex flex-row items-center">
                Refund Amount
                <div className="">{renderSortClick()}</div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Reason
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Approved By
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200">
            {refundData.map((refund, index) => (
              <tr key={index} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {refund.rollNumber}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  ₹{refund.refundAmount?.toLocaleString()}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                  <div className="line-clamp-2" title={refund.reason}>
                    {refund.reason}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {refund.approvedBy || "Pending"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap ">
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      refund.status === "APPROVED"
                        ? "bg-green-100 text-green-800"
                        : refund.status === "REJECTED"
                        ? "bg-red-100 text-red-800"
                        : refund.status === "PROCESSED"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {refund.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                  <ul>
                    <li>
                      <button
                        onClick={() => {
                          setViewRefund(refund);
                        }}
                        className="text-blue-500 hover:underline border px-2 py-1 rounded mr-2"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => {
                          handleRefundEditClick(refund);
                        }}
                        className="text-red-500 hover:underline border px-2 py-1 rounded mr-2"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          confirmDelete(refund.rollNumber);
                        }}
                        className="text-red-500 hover:underline border px-2 py-1 rounded"
                      >
                        Delete
                      </button>
                    </li>
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {showSearchRollNumber && (
          <div className="flex items-start justify-start gap-3 p-4 bg-white shadow-md rounded-xl w-full max-w-80 absolute top-[85px] lg:top-[68px] min-w-[200px] left-[25px] right-0">
            {/* Search Input */}
            <input
              type="number"
              placeholder="Enter Roll Number..."
              className="w-full px-4 py-2 text-gray-800 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
              onChange={(event) => {
                setSearchRollNumber(parseInt(event.target.value));
              }}
            />

            {/* Search Button */}
            <Button
              onClick={handleSearch}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-lg shadow-sm transition"
            >
              Search
            </Button>
          </div>
        )}
      </div>

      {refundData.length === 0 && (
        <div className="text-center py-8 text-gray-500">No refunds found.</div>
      )}

      {/* <div className="w-full bg-blue-50 py-2 flex flex-row gap-4 items-center justify-center">
        <div className=" flex flex-row gap-4 items-center">
          <SquareChevronLeft
            className="hover:cursor-pointer"
            size={34}
            onClick={() => {
              if (pageNumber > 1) {
                setPageNumber(pageNumber - 1);
              }
            }}
          />
          <span className="mx-2">
            Page {pageNumber} of {totalPages}
          </span>
          <SquareChevronRight
            onClick={() => {
              if (pageNumber < totalPages) {
                setPageNumber(pageNumber + 1);
              }
            }}
            className="hover:cursor-pointer"
            size={34}
          />
        </div>
        <div className=" flex flex-row gap-4 bg-blue-300 rounded-md p-2 hover:opacity-80">
          <input
            type="number"
            placeholder="goto page number"
            className="text-xl ps-2 "
            ref={ref}
          />
          <Button
            onClick={() => {
              if (ref.current) {
                const pageNum = parseInt(ref.current.value);
                if (pageNum <= totalPages && pageNum > 0) {
                  setPageNumber(pageNum);
                } else {
                  toast.error("Invalid page number");
                }
              }
            }}
            color="white"
            className="hover:cursor-pointer hover:bg-blue-700"
          >
            Go
          </Button>
        </div>
      </div> */}

      <div className="w-full bg-white border-t border-gray-100 py-5 flex flex-row gap-8 items-center justify-center my-2">
        <div className="flex flex-row gap-4 items-center">
          <SquareChevronLeft
            className={`transition-all duration-150 ${
              pageNumber > 1
                ? "hover:cursor-pointer text-gray-400 hover:text-blue-600"
                : "text-gray-200 cursor-not-allowed"
            }`}
            size={28}
            strokeWidth={1.5}
            onClick={() => {
              if (pageNumber > 1) {
                setPageNumber(pageNumber - 1);
              }
            }}
          />
          <span className="text-sm text-gray-500 font-medium px-2">
            {displayCurrentPage} <span className="text-gray-300 mx-1">/</span>{" "}
            {totalPages}
          </span>
          <SquareChevronRight
            onClick={() => {
              if (pageNumber < totalPages) {
                setPageNumber(pageNumber + 1);
              }
            }}
            className={`transition-all duration-150 ${
              pageNumber < totalPages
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
            placeholder="Go to..."
            className="text-sm px-3 py-1.5 w-24 rounded-lg border border-gray-200 focus:outline-none focus:border-blue-500 text-gray-700 placeholder-gray-400 transition-colors"
            ref={ref}
            onKeyPress={(e) => {
              if (e.key === "Enter") {
                if (ref.current) {
                  const pageNum = parseInt(ref.current.value);
                  if (pageNum <= totalPages && pageNum > 0) {
                    setPageNumber(pageNum);
                    ref.current.value = "";
                  } else {
                    toast.error("Invalid page number");
                  }
                }
              }
            }}
          />
          <Button
            onClick={() => {
              if (ref.current) {
                const pageNum = parseInt(ref.current.value);
                if (pageNum <= totalPages && pageNum > 0) {
                  setPageNumber(pageNum);
                  ref.current.value = "";
                } else {
                  toast.error("Invalid page number");
                }
              }
            }}
            color="white"
            className="hover:cursor-pointer bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded-lg text-sm font-medium text-white transition-colors"
          >
            Go
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PendingRefunds;
