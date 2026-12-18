"use client";

import React from "react";
import { AdmissionCancellation } from "@/types/AdmissionCancellation";
import { StudentFormData } from "@/types/Student";
import { FeesDetails } from "@/types/payment";
import {
  CheckCircle,
  AlertCircle,
  Building,
  User,
  DollarSign,
  CreditCard,
  Calendar,
  FileText,
} from "lucide-react";

interface CancellationDetailsProps {
  data: AdmissionCancellation;
  student: StudentFormData;
  fees: FeesDetails;
}

const CancellationDetails: React.FC<CancellationDetailsProps> = ({
  data,
  student,
  fees,
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const hasRefund = data.refundDetails?.refundAmount > 0;
  const refundProcessed = data.refundDetails?.refundProcessed === true;

  return (
    <div className="space-y-6">
      {/* Status Alert */}
      <div
        className={`rounded-xl p-6 border-2 flex items-start gap-4 ${
          refundProcessed
            ? "bg-green-50 border-green-300"
            : "bg-yellow-50 border-yellow-300"
        }`}
      >
        {refundProcessed ? (
          <CheckCircle size={32} className="text-green-600 flex-shrink-0" />
        ) : (
          <AlertCircle size={32} className="text-yellow-600 flex-shrink-0" />
        )}
        <div>
          <h3
            className={`text-xl font-bold mb-1 ${
              refundProcessed ? "text-green-900" : "text-yellow-900"
            }`}
          >
            {refundProcessed
              ? "Admission Successfully Cancelled & Refund Processed"
              : "Admission has been Cancelled"}
          </h3>
          <p
            className={`text-sm ${
              refundProcessed ? "text-green-700" : "text-yellow-700"
            }`}
          >
            {refundProcessed
              ? "The refund has been processed successfully. Please allow 3-5 business days for the amount to reflect in your bank account."
              : hasRefund
                ? "A refund has been initiated. Status shown below."
                : "No refund was requested for this cancellation."}
          </p>
        </div>
      </div>

      {/* Cancellation Information */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <FileText size={28} />
            Cancellation Details
          </h2>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-sm text-gray-600 font-medium">
                Cancellation Reason
              </p>
              <p className="text-gray-900 font-semibold mt-2">{data.reason}</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-sm text-gray-600 font-medium">Approved By</p>
              <p className="text-gray-900 font-semibold mt-2">
                {data.cancellationRequestApprovedBy}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-sm text-gray-600 font-medium">Request Date</p>
              <p className="text-gray-900 font-semibold mt-2">
                {formatDate(data.cancellationRequesDate)}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <p className="text-sm text-gray-600 font-medium">Process Date</p>
              <p className="text-gray-900 font-semibold mt-2">
                {formatDate(data.cancellationProcessDate)}
              </p>
            </div>
          </div>

          {/* Student and Batch Information */}
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <User size={18} className="text-blue-600" />
              Student Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <p className="text-sm text-gray-600">Roll Number</p>
                <p className="font-semibold text-gray-900">{data.rollNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Student Name</p>
                <p className="font-semibold text-gray-900">{data.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Batch</p>
                <p className="font-semibold text-gray-900">{data.batch}</p>
              </div>
            </div>
          </div>

          {/* Course and Session Information */}
          <div className="bg-purple-50 rounded-lg border border-purple-200 p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Building size={18} className="text-purple-600" />
              Course Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-sm text-gray-600">Course</p>
                <p className="font-semibold text-gray-900">{data.course}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Session Year</p>
                <p className="font-semibold text-gray-900">
                  {data.sessionYear}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Refund Information */}
      {hasRefund && (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-green-700 px-6 py-4">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <DollarSign size={28} />
              Refund Information
            </h2>
          </div>

          <div className="p-6 space-y-6">
            {/* Refund Status Summary */}
            <div className="bg-green-50 rounded-lg border border-green-200 p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg p-4 border border-green-100">
                  <p className="text-sm text-gray-600 font-medium">
                    Refund Amount
                  </p>
                  <p className="text-2xl font-bold text-green-600 mt-2">
                    {formatCurrency(data.refundDetails.refundAmount)}
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 border border-green-100">
                  <p className="text-sm text-gray-600 font-medium">Status</p>
                  <div className="flex items-center gap-2 mt-2">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        refundProcessed ? "bg-green-600" : "bg-yellow-600"
                      }`}
                    />
                    <p className="font-bold text-gray-900">
                      {refundProcessed ? "Processed" : "Pending"}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-4 border border-green-100">
                  <p className="text-sm text-gray-600 font-medium">
                    Approved By
                  </p>
                  <p className="font-bold text-gray-900 mt-2">
                    {data.refundDetails.refundApprovedBy || "N/A"}
                  </p>
                </div>
              </div>
            </div>

            {/* Refund Timeline */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Calendar size={18} className="text-green-600" />
                Refund Timeline
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-4 pb-3 border-b border-gray-200">
                  <div className="w-3 h-3 rounded-full bg-green-600 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Request Date</p>
                    <p className="font-semibold text-gray-900">
                      {formatDate(data.refundDetails.refundRequestDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 pb-3 border-b border-gray-200">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      data.refundDetails.refundAcceptenceDate
                        ? "bg-green-600"
                        : "bg-gray-300"
                    } flex-shrink-0`}
                  />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Acceptance Date</p>
                    <p className="font-semibold text-gray-900">
                      {formatDate(data.refundDetails.refundAcceptenceDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      data.refundDetails.refundProcessedDate
                        ? "bg-green-600"
                        : "bg-gray-300"
                    } flex-shrink-0`}
                  />
                  <div className="flex-1">
                    <p className="text-sm text-gray-600">Processed Date</p>
                    <p className="font-semibold text-gray-900">
                      {formatDate(data.refundDetails.refundProcessedDate)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bank Details */}
            {data.bankDetails &&
              data.bankDetails.bankName !== "NA" &&
              data.bankDetails.accountNumber !== "NA" && (
                <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-4">
                  <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <CreditCard size={18} className="text-yellow-600" />
                    Bank Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Bank Name</p>
                      <p className="font-semibold text-gray-900">
                        {data.bankDetails.bankName}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">
                        Account Holder Name
                      </p>
                      <p className="font-semibold text-gray-900">
                        {data.bankDetails.accountHolderName}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Account Number</p>
                      <p className="font-semibold text-gray-900">
                        {data.bankDetails.accountNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">IFSC Code</p>
                      <p className="font-semibold text-gray-900">
                        {data.bankDetails.ifscCode}
                      </p>
                    </div>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* Fee Summary After Cancellation */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-orange-600 to-orange-700 px-6 py-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <DollarSign size={28} />
            Fee Summary
          </h2>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
              <p className="text-sm text-gray-600 font-medium">Total Fees</p>
              <p className="text-2xl font-bold text-orange-600 mt-2">
                {formatCurrency(fees.totalFees)}
              </p>
            </div>

            <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
              <p className="text-sm text-gray-600 font-medium">Amount Paid</p>
              <p className="text-2xl font-bold text-green-600 mt-2">
                {formatCurrency(fees.paidAmount)}
              </p>
            </div>

            <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
              <p className="text-sm text-gray-600 font-medium">
                Discount Applied
              </p>
              <p className="text-2xl font-bold text-blue-600 mt-2">
                {formatCurrency(fees.discount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-3 pt-4">
        <button
          onClick={() => window.print()}
          className="px-6 py-3 rounded-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition flex items-center gap-2"
        >
          <FileText size={18} />
          Print Details
        </button>
        <button
          onClick={() => window.history.back()}
          className="px-6 py-3 rounded-lg font-semibold text-white bg-blue-600 hover:bg-blue-700 transition"
        >
          Back
        </button>
      </div>
    </div>
  );
};

export default CancellationDetails;
