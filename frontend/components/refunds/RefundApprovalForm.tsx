import { processRefundRequest } from "@/server/update-students";
import { Refund } from "@/types/refund";
import React, { useState } from "react";
import toast from "react-hot-toast";

type Props = {
  refundApproval: Refund | null;
  setRefundApproval: React.Dispatch<React.SetStateAction<Refund | null>>;
  setSelectedRollNumber: React.Dispatch<React.SetStateAction<number | null>>;
  selectedRollNumber: number | null;
};

const RefundApprovalForm: React.FC<Props> = ({
  refundApproval,
  setRefundApproval,
  selectedRollNumber,
  setSelectedRollNumber,
}) => {
  const [refundAmount, setRefundAmount] = useState<number>(
    refundApproval?.refundAmount || 0,
  );
  const [isEditable, setIsEditable] = useState<boolean>(false);
  const [approverName, setApproverName] = useState<string>("");
  const [status, setStatus] = useState<"APPROVED" | "REJECTED" | "">("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = {
        refundAmount,
        approverName,
        status,
      };
      const response = await processRefundRequest(selectedRollNumber, formData);
      toast.success("Refund request processed successfully!");
    } catch (error: any) {
      // console.error("Error submitting payment:", error);
      toast.error(
        error?.response?.data?.message ??
          "Failed to submit form. Please try again.",
      );
    } finally {
      setRefundApproval(null);
      setSelectedRollNumber(null);
    }
  };

  return (
    <div className="relative bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 p-6 w-full max-w-md mx-auto border border-gray-200 dark:border-gray-700 translate-x-[-50%] translate-y-[20%] z-22">
      {/* Close Button */}
      <button
        type="button"
        onClick={() => {
          setRefundApproval(null);
          setSelectedRollNumber(null);
        }}
        className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-xl font-bold"
      >
        ×
      </button>

      <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-100 text-center">
        Refund Approval Form
      </h2>
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Refund Amount Field */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Refund Amount (₹)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={refundAmount}
              disabled={!isEditable}
              onChange={(e) => setRefundAmount(Number(e.target.value))}
              className={`flex-1 rounded-lg border px-3 py-2 text-gray-900 dark:text-gray-100 dark:bg-gray-800 
                focus:ring-2 focus:ring-blue-500 focus:outline-none transition
                ${
                  isEditable
                    ? "border-blue-400"
                    : "border-gray-300 dark:border-gray-700"
                }`}
            />
            <button
              type="button"
              onClick={() => setIsEditable((prev) => !prev)}
              className="px-3 py-1 text-sm rounded-md border border-blue-500 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900"
            >
              {isEditable ? "Lock" : "Edit"}
            </button>
          </div>
        </div>

        {/* Approver Name Field */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Approver Name
          </label>
          <input
            type="text"
            value={approverName}
            onChange={(e) => setApproverName(e.target.value)}
            placeholder="Enter approver name"
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            required
          />
        </div>

        {/* Approval Status Dropdown */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Refund Status
          </label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "APPROVED" | "REJECTED")
            }
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            required
          >
            <option value="">Select</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition"
        >
          Submit
        </button>
      </form>
    </div>
  );
};

export default RefundApprovalForm;
