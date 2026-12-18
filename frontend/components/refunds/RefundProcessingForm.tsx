import React, { useState } from "react";
import { Refund, BankDetails } from "@/types/refund";
import { processRefundPayment } from "@/server/update-students";
import toast from "react-hot-toast";

type Props = {
  refundProcessed: Refund | null;
  setRefundProcessed: React.Dispatch<React.SetStateAction<Refund | null>>;
  setSelectedRollNumber: React.Dispatch<React.SetStateAction<number | null>>;
  selectedRollNumber: number | null;
};

const RefundProcessingForm: React.FC<Props> = ({
  refundProcessed,
  setRefundProcessed,
  selectedRollNumber,
  setSelectedRollNumber,
}) => {
  const [refundAmount, setRefundAmount] = useState<number>(
    refundProcessed?.refundAmount || 2500
  );
  const [isEditable, setIsEditable] = useState<boolean>(false);
  const [approverName, setApproverName] = useState<string>(
    refundProcessed?.approvedBy || ""
  );
  const [status, setStatus] = useState<
    "APPROVED" | "REJECTED" | "PROCESSED" | ""
  >((refundProcessed?.status as "APPROVED" | "REJECTED" | "PROCESSED") || "");
  const [mode, setMode] = useState<"UPI" | "BANK_TRANSFER" | "">(
    (refundProcessed?.submission?.mode as "UPI" | "BANK_TRANSFER") || ""
  );
  const [bankDetails, setBankDetails] = useState<BankDetails>({
    accountHolderName:
      refundProcessed?.submission?.bankDetails?.accountHolderName || "",
    accountNumber:
      refundProcessed?.submission?.bankDetails?.accountNumber || "",
    IFSC: refundProcessed?.submission?.bankDetails?.IFSC || "",
  });

  const [refundDate, setRefundDate] = useState<string>(
    refundProcessed?.submission?.refundDate
      ? new Date(refundProcessed.submission.refundDate)
          .toISOString()
          .split("T")[0]
      : ""
  );
  const [receiptNumber, setReceiptNumber] = useState<string>(
    refundProcessed?.submission?.receiptNumber || ""
  );
  const [UTR, setUTR] = useState<string>(
    refundProcessed?.submission?.UTR || ""
  );
  const [transactionId, setTransactionId] = useState<string>(
    refundProcessed?.submission?.transactionId || ""
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // console.log(selectedRollNumber);

    try {
      const formData = {
        refundAmount,
        approverName,
        status,
        submission: {
          mode,
          refundDate: refundDate ? new Date(refundDate) : new Date(),
          receiptNumber,
          UTR,
          transactionId,
          bankDetails: mode === "BANK_TRANSFER" ? bankDetails : undefined,
        },
      };
      const response = await processRefundPayment(selectedRollNumber, formData);
      toast.success("Refund processed successfully!");
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error("Failed to submit the form. Please try again.");
    } finally {
      setRefundProcessed(null);
      setSelectedRollNumber(null);
    }
  };

  return (
    <div className="relative bg-gradient-to-br max-h-[600px] overflow-auto from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl shadow-2xl transition-all duration-300 p-6 w-full max-w-md mx-auto border border-gray-200 dark:border-gray-700 translate-x-[-50%] translate-y-[20%] z-30">
      {/* Close Button */}
      <button
        type="button"
        onClick={() => {
          setRefundProcessed(null);
          setSelectedRollNumber(null);
        }}
        className="absolute top-3 right-3 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 text-xl font-bold"
      >
        ×
      </button>

      <h2 className="text-2xl font-semibold mb-6 text-gray-800 dark:text-gray-100 text-center">
        Refund Approval Form
      </h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Refund Amount */}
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

        {/* Approver Name */}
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

        {/* Refund Status */}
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
            <option value="PROCESSED">PROCESSED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        {/* Payment Mode */}
        {status === "REJECTED" ? null : (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Payment Mode
              </label>
              <select
                value={mode}
                onChange={(e) =>
                  setMode(e.target.value as "UPI" | "BANK_TRANSFER")
                }
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              >
                <option value="">Select</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">BANK TRANSFER</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Refund Date
              </label>
              <input
                type="date"
                value={refundDate}
                onChange={(e) => setRefundDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            {/* Receipt Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Receipt Number
              </label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                placeholder="Enter receipt number"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* UTR */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                UTR
              </label>
              <input
                type="text"
                value={UTR}
                onChange={(e) => setUTR(e.target.value)}
                placeholder="Enter UTR number"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            {/* Transaction ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Transaction ID
              </label>
              <input
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="Enter transaction ID"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
              text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>
          </>
        )}

        {/* Refund Date */}

        {/* Conditional Bank Details */}
        {mode === "BANK_TRANSFER" && (
          <div className="mt-4 space-y-3 border-t pt-4 border-gray-300 dark:border-gray-700">
            <h3 className="text-md font-semibold text-gray-800 dark:text-gray-100">
              Bank Details
            </h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Account Holder Name
              </label>
              <input
                type="text"
                value={bankDetails.accountHolderName || ""}
                onChange={(e) =>
                  setBankDetails({
                    ...bankDetails,
                    accountHolderName: e.target.value,
                  })
                }
                placeholder="Enter account holder name"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
                  text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Account Number
              </label>
              <input
                type="text"
                value={bankDetails.accountNumber || ""}
                onChange={(e) =>
                  setBankDetails({
                    ...bankDetails,
                    accountNumber: e.target.value,
                  })
                }
                placeholder="Enter account number"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
                  text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                IFSC Code
              </label>
              <input
                type="text"
                value={bankDetails.IFSC || ""}
                onChange={(e) =>
                  setBankDetails({ ...bankDetails, IFSC: e.target.value })
                }
                placeholder="Enter IFSC code"
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 
                  text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
              />
            </div>
          </div>
        )}

        {/* Submit */}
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

export default RefundProcessingForm;
