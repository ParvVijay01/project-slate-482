import { Refund } from "@/types/refund";
import { DiamondPlus } from "lucide-react";
import React from "react";

type Props = {
  setViewRefund: React.Dispatch<React.SetStateAction<Refund | null>>;
  viewRefund: Refund;
};

const ViewRefundDetails: React.FC<Props> = ({ setViewRefund, viewRefund }) => {
  const status = viewRefund?.status || "PENDING";

  return (
    <div className="relative bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 p-6 w-full max-w-md mx-auto border border-gray-200 dark:border-gray-700 translate-x-[-50%] translate-y-[20%] z-20">
      {/* Close Button */}
      <DiamondPlus
        className="absolute top-3 right-3 text-red-500 hover:text-red-600 hover:scale-110 transition-transform duration-200 cursor-pointer"
        size={36}
        onClick={() => {
          setViewRefund(null);
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-wide">
          Refund #{viewRefund?.rollNumber || "123"}
        </h2>
        <span
          className={`px-3 py-1 text-xs font-semibold rounded-full shadow-sm mr-10 ${
            status === "PROCESSED"
              ? "bg-blue-100 text-blue-700 border border-blue-300"
              : status === "PENDING"
              ? "bg-yellow-100 text-yellow-700 border border-yellow-300"
              : status === "APPROVED"
              ? "bg-green-100 text-green-700 border border-green-300"
              : "bg-red-100 text-red-700 border border-red-300"
          }`}
        >
          {status}
        </span>
      </div>

      {/* Refund Details */}
      <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
        <div className="flex justify-between">
          <span className="font-semibold">Refund Amount:</span>
          <span className="font-bold text-green-600 dark:text-green-400">
            ₹{viewRefund?.refundAmount || 1234}
          </span>
        </div>
        <div>
          <span className="font-semibold">Reason:</span>{" "}
          {viewRefund?.reason || "reason"}
        </div>
        {viewRefund?.approvedBy && (
          <div>
            <span className="font-semibold">Approved By:</span>{" "}
            {viewRefund.approvedBy}
          </div>
        )}
      </div>

      <hr className="my-5 border-gray-300 dark:border-gray-700" />

      {/* Submission Details */}
      {viewRefund?.submission?.transactionId === "" &&
      viewRefund?.submission?.UTR === "" ? null : (
        <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <p>
            <span className="font-semibold">Mode:</span>{" "}
            {viewRefund.submission.mode}
          </p>
          <p>
            <span className="font-semibold">Refund Date:</span>{" "}
            {new Date().toLocaleDateString()}
          </p>
          <p>
            <span className="font-semibold">Receipt No:</span>{" "}
            {viewRefund.submission.receiptNumber}
          </p>
          <p>
            <span className="font-semibold">UTR:</span>{" "}
            {viewRefund.submission.UTR}
          </p>
          <p>
            <span className="font-semibold">Transaction ID:</span>{" "}
            {viewRefund.submission.transactionId}
          </p>
        </div>
      )}

      {viewRefund?.submission?.bankDetails && (
        <>
          <hr className="my-5 border-gray-300 dark:border-gray-700" />
          <div className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
            <p className="font-semibold text-gray-900 dark:text-white mb-2 text-base">
              Bank Details
            </p>
            <p>
              <span className="font-semibold">Account Holder:</span>{" "}
              {viewRefund.submission.bankDetails.accountHolderName}
            </p>
            <p>
              <span className="font-semibold">Account No:</span>{" "}
              {viewRefund.submission.bankDetails.accountNumber}
            </p>
            <p>
              <span className="font-semibold">IFSC:</span>{" "}
              {viewRefund.submission.bankDetails.IFSC}
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default ViewRefundDetails;
