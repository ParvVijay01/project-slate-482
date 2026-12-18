"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { StudentFormData } from "@/types/Student";
import { FeesDetails } from "@/types/payment";
import { AdmissionCancellation } from "@/types/AdmissionCancellation";
import {
  AlertCircle,
  CheckCircle,
  DollarSign,
  Wallet,
  ArrowLeft,
  FileText,
  Building,
  User,
  CreditCard,
  Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface CancellationFormProps {
  student: StudentFormData;
  fees: FeesDetails;
  onSubmit: (data: any) => Promise<void>;
  isSubmitting: boolean;
  admissionCancellation?: AdmissionCancellation | null;
}

const CancellationForm: React.FC<CancellationFormProps> = ({
  student,
  fees,
  onSubmit,
  isSubmitting,
  admissionCancellation,
}) => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    reason: "",
    cancellationRequesDate: new Date().toISOString().split("T")[0],
    cancellationProcessDate: new Date().toISOString().split("T")[0],
    cancellationRequestApprovedBy: "",
    refundDetails: {
      refundAccepted: false,
      refundAmount: 0,
      refundApprovedBy: "",
      refundProcessed: false,
      refundRequestDate: new Date().toISOString().split("T")[0],
      refundAcceptenceDate: new Date().toISOString().split("T")[0],
      refundProcessedDate: new Date().toISOString().split("T")[0],
    },
    bankDetails: {
      accountNumber: "",
      ifscCode: "",
      accountHolderName: "",
      bankName: "",
    },
  });

  const [showRefundSection, setShowRefundSection] = useState(false);
  const [activeTab, setActiveTab] = useState<"student" | "form" | "details">(
    admissionCancellation ? "student" : "student",
  );
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Helper functions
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

  const hasRefund =
    admissionCancellation?.refundDetails?.refundAmount &&
    admissionCancellation.refundDetails.refundAmount > 0;
  const refundProcessed =
    admissionCancellation?.refundDetails?.refundProcessed === true;

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.reason.trim()) {
      newErrors.reason = "Cancellation reason is required";
    }

    if (!formData.cancellationRequestApprovedBy.trim()) {
      newErrors.cancellationRequestApprovedBy = "Approver name is required";
    }

    if (showRefundSection && formData.refundDetails.refundAccepted) {
      if (formData.refundDetails.refundAmount <= 0) {
        newErrors.refundAmount = "Refund amount must be greater than 0";
      }

      if (fees && formData.refundDetails.refundAmount > fees.paidAmount) {
        newErrors.refundAmount = `Refund amount cannot exceed paid amount (${fees.paidAmount})`;
      }

      if (!formData.bankDetails.accountNumber.trim()) {
        newErrors.accountNumber = "Account number is required";
      }

      if (!formData.bankDetails.ifscCode.trim()) {
        newErrors.ifscCode = "IFSC code is required";
      }

      if (!formData.bankDetails.accountHolderName.trim()) {
        newErrors.accountHolderName = "Account holder name is required";
      }

      if (!formData.bankDetails.bankName.trim()) {
        newErrors.bankName = "Bank name is required";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    if (name.startsWith("refund")) {
      const refundKey = name.replace("refund", "");
      setFormData({
        ...formData,
        refundDetails: {
          ...formData.refundDetails,
          [refundKey]:
            value === "true" ? true : value === "false" ? false : value,
        },
      });
    } else if (name.startsWith("bank")) {
      const bankKey = name.replace("bank", "");
      setFormData({
        ...formData,
        bankDetails: {
          ...formData.bankDetails,
          [bankKey]: value,
        },
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }

    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: "",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill all required fields");
      return;
    }

    const submitData = {
      rollNumber: student.rollNo,
      reason: formData.reason,
      cancellationRequesDate: formData.cancellationRequesDate,
      cancellationProcessDate: formData.cancellationProcessDate,
      admissionCancelled: true,
      cancellationRequestApprovedBy: formData.cancellationRequestApprovedBy,
      refundDetails: formData.refundDetails,
      ...(showRefundSection &&
        formData.refundDetails.refundAccepted && {
          bankDetails: formData.bankDetails,
        }),
    };

    await onSubmit(submitData);
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition hover:underline"
      >
        <ArrowLeft size={20} />
        Back
      </button>

      {/* Tabs Container */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab("student")}
            className={`flex-1 px-6 py-4 font-semibold text-center transition ${
              activeTab === "student"
                ? "bg-blue-50 text-blue-700 border-b-2 border-blue-600"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            }`}
          >
            Student Information
          </button>
          {admissionCancellation ? (
            <button
              onClick={() => setActiveTab("details")}
              className={`flex-1 px-6 py-4 font-semibold text-center transition ${
                activeTab === "details"
                  ? "bg-red-50 text-red-700 border-b-2 border-red-600"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              Cancellation Details
            </button>
          ) : (
            <button
              onClick={() => setActiveTab("form")}
              className={`flex-1 px-6 py-4 font-semibold text-center transition ${
                activeTab === "form"
                  ? "bg-red-50 text-red-700 border-b-2 border-red-600"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              Cancellation Form
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Student Information Tab */}
          {activeTab === "student" && (
            <div className="space-y-6 animate-fadeIn">
              {/* Student Details Section */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Student Details
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <tbody>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 w-1/3 border border-gray-300">
                          Full Name
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.name || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Roll Number
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.rollNo || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Batch
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.batch || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Status
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                              student.status === "ACTIVE"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {student.status || "N/A"}
                          </span>
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Gender
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.gender || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Session Year
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.sessionYear || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Mobile Number
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.mobileNumber || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          WhatsApp Number
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.whatsAppNumber || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Email
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.email || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          State
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.state || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          City
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.city || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Pin Code
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          {student.pinCode || "N/A"}
                        </td>
                      </tr>
                      {student.parent && (
                        <>
                          <tr className="border border-gray-300">
                            <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                              Father's Name
                            </td>
                            <td className="px-4 py-3 text-gray-700 border border-gray-300">
                              {student.parent.fatherName || "N/A"}
                            </td>
                          </tr>
                          <tr className="border border-gray-300">
                            <td className="bg-blue-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                              Parent Contact
                            </td>
                            <td className="px-4 py-3 text-gray-700 border border-gray-300">
                              {student.parent.parentContact || "N/A"}
                            </td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Fee Details Section */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <DollarSign size={20} className="text-orange-600" />
                  Fee Details
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <tbody>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 w-1/3 border border-gray-300">
                          Total Fees
                        </td>
                        <td className="px-4 py-3 font-bold text-orange-600 border border-gray-300">
                          ₹{fees.totalFees?.toLocaleString() || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Discount
                        </td>
                        <td className="px-4 py-3 font-bold text-red-600 border border-gray-300">
                          ₹{fees.discount?.toLocaleString() || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Final Fees
                        </td>
                        <td className="px-4 py-3 font-bold text-gray-900 border border-gray-300">
                          ₹{fees.finalFees?.toLocaleString() || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Paid Amount
                        </td>
                        <td className="px-4 py-3 font-bold text-green-600 border border-gray-300">
                          ₹{fees.paidAmount?.toLocaleString() || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Pending Amount
                        </td>
                        <td className="px-4 py-3 font-bold text-blue-600 border border-gray-300">
                          ₹{fees.pendingAmount?.toLocaleString() || "N/A"}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Payment Status
                        </td>
                        <td className="px-4 py-3 text-gray-700 border border-gray-300">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                              fees.status === "PAID"
                                ? "bg-green-100 text-green-800"
                                : fees.status === "PARTIAL"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-red-100 text-red-800"
                            }`}
                          >
                            {fees.status || "N/A"}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Submissions Section */}
              {fees.submissions && fees.submissions.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Payment Submissions
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-200 border border-gray-300">
                          <th className="px-4 py-3 text-left font-semibold text-gray-800 border border-gray-300">
                            S.No
                          </th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-800 border border-gray-300">
                            Amount
                          </th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-800 border border-gray-300">
                            Mode
                          </th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-800 border border-gray-300">
                            Date
                          </th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-800 border border-gray-300">
                            UTR/Reference
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {fees.submissions.map(
                          (submission: any, index: number) => (
                            <tr key={index} className="border border-gray-300">
                              <td className="px-4 py-3 text-gray-700 border border-gray-300">
                                {index + 1}
                              </td>
                              <td className="px-4 py-3 text-gray-700 font-semibold border border-gray-300">
                                ₹{submission.amount?.toLocaleString() || "N/A"}
                              </td>
                              <td className="px-4 py-3 text-gray-700 border border-gray-300">
                                {submission.mode || "N/A"}
                              </td>
                              <td className="px-4 py-3 text-gray-700 border border-gray-300">
                                {submission.dateOfReceipt
                                  ? new Date(
                                      submission.dateOfReceipt,
                                    ).toLocaleDateString()
                                  : "N/A"}
                              </td>
                              <td className="px-4 py-3 text-gray-700 border border-gray-300">
                                {submission.UTR ||
                                  submission.referenceNo ||
                                  "N/A"}
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Cancellation Form Tab */}
          {activeTab === "form" && (
            <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn">
              <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-4 rounded-lg -mx-6 -mt-6 mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <AlertCircle size={28} />
                  Admission Cancellation Form
                </h2>
              </div>

              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Cancellation Details
                </h3>
                <div className="space-y-4">
                  {/* Reason */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason for Cancellation{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="reason"
                      value={formData.reason}
                      onChange={handleInputChange}
                      rows={4}
                      placeholder="Enter the reason for admission cancellation..."
                      className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                        errors.reason
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-red-500"
                      }`}
                    />
                    {errors.reason && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.reason}
                      </p>
                    )}
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cancellation Request Date
                      </label>
                      <input
                        type="date"
                        name="cancellationRequesDate"
                        value={formData.cancellationRequesDate}
                        onChange={handleInputChange}
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cancellation Process Date
                      </label>
                      <input
                        type="date"
                        name="cancellationProcessDate"
                        value={formData.cancellationProcessDate}
                        onChange={handleInputChange}
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition"
                      />
                    </div>
                  </div>

                  {/* Approver Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Approved By <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="cancellationRequestApprovedBy"
                      value={formData.cancellationRequestApprovedBy}
                      onChange={handleInputChange}
                      placeholder="Enter the name of the approver..."
                      className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                        errors.cancellationRequestApprovedBy
                          ? "border-red-500 focus:ring-red-500"
                          : "border-gray-300 focus:ring-red-500"
                      }`}
                    />
                    {errors.cancellationRequestApprovedBy && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.cancellationRequestApprovedBy}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Refund Section Toggle */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showRefundSection}
                    onChange={(e) => setShowRefundSection(e.target.checked)}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-base font-medium text-gray-700 flex items-center gap-2">
                    <Wallet size={18} className="text-blue-600" />
                    Process Refund for this Cancellation
                  </span>
                </label>
                <p className="text-sm text-gray-600 mt-2 ml-8">
                  Check this box if you want to process a refund along with the
                  cancellation
                </p>
              </div>

              {/* Refund Details Section */}
              {showRefundSection && (
                <div className="bg-green-50 rounded-lg border border-green-200 p-6 space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                    <DollarSign size={20} className="text-green-600" />
                    Refund Details
                  </h3>

                  {/* Refund Acceptance */}
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        name="refundAccepted"
                        checked={formData.refundDetails.refundAccepted}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            refundDetails: {
                              ...formData.refundDetails,
                              refundAccepted: e.target.checked,
                            },
                          })
                        }
                        className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-2 focus:ring-green-500 cursor-pointer"
                      />
                      <span className="text-base font-medium text-gray-700">
                        Refund Accepted
                      </span>
                    </label>
                  </div>

                  {formData.refundDetails.refundAccepted && (
                    <>
                      {/* Refund Amount */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Refund Amount
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          name="refundAmount"
                          value={formData.refundDetails.refundAmount}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              refundDetails: {
                                ...formData.refundDetails,
                                refundAmount: parseFloat(e.target.value),
                              },
                            })
                          }
                          placeholder="0"
                          className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                            errors.refundAmount
                              ? "border-red-500 focus:ring-red-500"
                              : "border-gray-300 focus:ring-green-500"
                          }`}
                        />
                        {errors.refundAmount && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.refundAmount}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          Maximum refund available: ₹
                          {fees.paidAmount.toLocaleString()}
                        </p>
                      </div>

                      {/* Refund Approver */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Approved By
                        </label>
                        <input
                          type="text"
                          name="refundApprovedBy"
                          value={formData.refundDetails.refundApprovedBy}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              refundDetails: {
                                ...formData.refundDetails,
                                refundApprovedBy: e.target.value,
                              },
                            })
                          }
                          placeholder="Enter approver name..."
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                        />
                      </div>

                      {/* Refund Processed */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                          Refund Status
                        </label>
                        <RadioGroup
                          value={formData.refundDetails.refundProcessed.toString()}
                          onValueChange={(value) =>
                            setFormData({
                              ...formData,
                              refundDetails: {
                                ...formData.refundDetails,
                                refundProcessed: value === "true",
                              },
                            })
                          }
                          className="flex items-center gap-6"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="true" id="processed" />
                            <Label
                              htmlFor="processed"
                              className="cursor-pointer"
                            >
                              Processed
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="false" id="not-processed" />
                            <Label
                              htmlFor="not-processed"
                              className="cursor-pointer"
                            >
                              Not Processed
                            </Label>
                          </div>
                        </RadioGroup>
                      </div>

                      {/* Refund Dates */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Refund Request Date
                          </label>
                          <input
                            type="date"
                            name="refundRequestDate"
                            value={formData.refundDetails.refundRequestDate}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                refundDetails: {
                                  ...formData.refundDetails,
                                  refundRequestDate: e.target.value,
                                },
                              })
                            }
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Refund Acceptance Date
                          </label>
                          <input
                            type="date"
                            name="refundAcceptenceDate"
                            value={formData.refundDetails.refundAcceptenceDate}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                refundDetails: {
                                  ...formData.refundDetails,
                                  refundAcceptenceDate: e.target.value,
                                },
                              })
                            }
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Refund Processed Date
                          </label>
                          <input
                            type="date"
                            name="refundProcessedDate"
                            value={formData.refundDetails.refundProcessedDate}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                refundDetails: {
                                  ...formData.refundDetails,
                                  refundProcessedDate: e.target.value,
                                },
                              })
                            }
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                          />
                        </div>
                      </div>

                      {/* Bank Details Section */}
                      <div className="mt-6 pt-6 border-t border-green-300">
                        <h4 className="text-md font-semibold text-gray-800 mb-4">
                          Bank Transfer Details
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Account Holder Name{" "}
                              <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              name="bankaccountHolderName"
                              value={formData.bankDetails.accountHolderName}
                              onChange={handleInputChange}
                              placeholder="Account holder name..."
                              className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                                errors.accountHolderName
                                  ? "border-red-500 focus:ring-red-500"
                                  : "border-gray-300 focus:ring-green-500"
                              }`}
                            />
                            {errors.accountHolderName && (
                              <p className="text-red-500 text-sm mt-1">
                                {errors.accountHolderName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Bank Name <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              name="bankbankName"
                              value={formData.bankDetails.bankName}
                              onChange={handleInputChange}
                              placeholder="Bank name..."
                              className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                                errors.bankName
                                  ? "border-red-500 focus:ring-red-500"
                                  : "border-gray-300 focus:ring-green-500"
                              }`}
                            />
                            {errors.bankName && (
                              <p className="text-red-500 text-sm mt-1">
                                {errors.bankName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Account Number{" "}
                              <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              name="bankaccountNumber"
                              value={formData.bankDetails.accountNumber}
                              onChange={handleInputChange}
                              placeholder="Bank account number..."
                              className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                                errors.accountNumber
                                  ? "border-red-500 focus:ring-red-500"
                                  : "border-gray-300 focus:ring-green-500"
                              }`}
                            />
                            {errors.accountNumber && (
                              <p className="text-red-500 text-sm mt-1">
                                {errors.accountNumber}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              IFSC Code <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              name="bankifscCode"
                              value={formData.bankDetails.ifscCode}
                              onChange={handleInputChange}
                              placeholder="IFSC code..."
                              className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                                errors.ifscCode
                                  ? "border-red-500 focus:ring-red-500"
                                  : "border-gray-300 focus:ring-green-500"
                              }`}
                            />
                            {errors.ifscCode && (
                              <p className="text-red-500 text-sm mt-1">
                                {errors.ifscCode}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                  className="px-6 py-3 rounded-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 rounded-lg font-semibold text-white bg-red-600 hover:bg-red-700 active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <CheckCircle size={18} />
                  {isSubmitting ? "Processing..." : "Submit Cancellation"}
                </button>
              </div>
            </form>
          )}

          {/* Cancellation Details Tab - Show when admission is already cancelled */}
          {admissionCancellation && activeTab === "details" && (
            <div className="space-y-6 animate-fadeIn">
              {/* Status Alert */}
              <div
                className={`rounded-xl p-6 border-2 flex items-start gap-4 ${
                  refundProcessed
                    ? "bg-green-50 border-green-300"
                    : "bg-yellow-50 border-yellow-300"
                }`}
              >
                {refundProcessed ? (
                  <CheckCircle
                    size={32}
                    className="text-green-600 flex-shrink-0"
                  />
                ) : (
                  <AlertCircle
                    size={32}
                    className="text-yellow-600 flex-shrink-0"
                  />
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
                      <p className="text-gray-900 font-semibold mt-2">
                        {admissionCancellation.reason}
                      </p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <p className="text-sm text-gray-600 font-medium">
                        Approved By
                      </p>
                      <p className="text-gray-900 font-semibold mt-2">
                        {admissionCancellation.cancellationRequestApprovedBy}
                      </p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <p className="text-sm text-gray-600 font-medium">
                        Request Date
                      </p>
                      <p className="text-gray-900 font-semibold mt-2">
                        {formatDate(
                          admissionCancellation.cancellationRequesDate,
                        )}
                      </p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <p className="text-sm text-gray-600 font-medium">
                        Process Date
                      </p>
                      <p className="text-gray-900 font-semibold mt-2">
                        {formatDate(
                          admissionCancellation.cancellationProcessDate,
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Batch Information */}
                  <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
                    <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                      <User size={18} className="text-blue-600" />
                      Student Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <p className="text-sm text-gray-600">Roll Number</p>
                        <p className="font-semibold text-gray-900">
                          {admissionCancellation.rollNumber}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Student Name</p>
                        <p className="font-semibold text-gray-900">
                          {admissionCancellation.name}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Batch</p>
                        <p className="font-semibold text-gray-900">
                          {admissionCancellation.batch}
                        </p>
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
                        <p className="font-semibold text-gray-900">
                          {admissionCancellation.course}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Session Year</p>
                        <p className="font-semibold text-gray-900">
                          {admissionCancellation.sessionYear}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Refund Information - Always show refund details */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-green-600 to-green-700 px-6 py-4">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <DollarSign size={28} />
                    Refund Information
                  </h2>
                </div>

                <div className="p-6 space-y-6">
                  {hasRefund ? (
                    <>
                      {/* Refund Status Summary */}
                      <div className="bg-green-50 rounded-lg border border-green-200 p-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-white rounded-lg p-4 border border-green-100">
                            <p className="text-sm text-gray-600 font-medium">
                              Refund Amount
                            </p>
                            <p className="text-2xl font-bold text-green-600 mt-2">
                              {formatCurrency(
                                admissionCancellation.refundDetails
                                  .refundAmount,
                              )}
                            </p>
                          </div>

                          <div className="bg-white rounded-lg p-4 border border-green-100">
                            <p className="text-sm text-gray-600 font-medium">
                              Status
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <div
                                className={`w-3 h-3 rounded-full ${
                                  refundProcessed
                                    ? "bg-green-600"
                                    : "bg-yellow-600"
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
                              {admissionCancellation.refundDetails
                                .refundApprovedBy || "N/A"}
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
                              <p className="text-sm text-gray-600">
                                Request Date
                              </p>
                              <p className="font-semibold text-gray-900">
                                {formatDate(
                                  admissionCancellation.refundDetails
                                    .refundRequestDate,
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 pb-3 border-b border-gray-200">
                            <div
                              className={`w-3 h-3 rounded-full ${
                                admissionCancellation.refundDetails
                                  .refundAcceptenceDate
                                  ? "bg-green-600"
                                  : "bg-gray-300"
                              } flex-shrink-0`}
                            />
                            <div className="flex-1">
                              <p className="text-sm text-gray-600">
                                Acceptance Date
                              </p>
                              <p className="font-semibold text-gray-900">
                                {formatDate(
                                  admissionCancellation.refundDetails
                                    .refundAcceptenceDate,
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div
                              className={`w-3 h-3 rounded-full ${
                                admissionCancellation.refundDetails
                                  .refundProcessedDate
                                  ? "bg-green-600"
                                  : "bg-gray-300"
                              } flex-shrink-0`}
                            />
                            <div className="flex-1">
                              <p className="text-sm text-gray-600">
                                Processed Date
                              </p>
                              <p className="font-semibold text-gray-900">
                                {formatDate(
                                  admissionCancellation.refundDetails
                                    .refundProcessedDate,
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Bank Details */}
                      {admissionCancellation.bankDetails &&
                        admissionCancellation.bankDetails.bankName !== "NA" &&
                        admissionCancellation.bankDetails.accountNumber !==
                          "NA" && (
                          <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-4">
                            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <CreditCard
                                size={18}
                                className="text-yellow-600"
                              />
                              Bank Details
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <p className="text-sm text-gray-600">
                                  Bank Name
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {admissionCancellation.bankDetails.bankName}
                                </p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">
                                  Account Holder Name
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {
                                    admissionCancellation.bankDetails
                                      .accountHolderName
                                  }
                                </p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">
                                  Account Number
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {
                                    admissionCancellation.bankDetails
                                      .accountNumber
                                  }
                                </p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">
                                  IFSC Code
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {admissionCancellation.bankDetails.ifscCode}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                    </>
                  ) : (
                    <div className="bg-blue-50 rounded-lg border border-blue-200 p-6">
                      <div className="flex items-start gap-4">
                        <AlertCircle
                          size={24}
                          className="text-blue-600 flex-shrink-0 mt-0.5"
                        />
                        <div>
                          <h4 className="font-semibold text-blue-900 mb-2">
                            No Refund Initiated
                          </h4>
                          <p className="text-sm text-blue-700">
                            No refund was requested for this admission
                            cancellation. The student has been cancelled without
                            any monetary refund.
                          </p>
                          <div className="mt-4 p-4 bg-white rounded-lg border border-blue-100">
                            <p className="text-xs text-gray-600 font-medium mb-2">
                              Refund Status:
                            </p>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs text-gray-600">
                                  Refund Accepted
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {admissionCancellation.refundDetails
                                    .refundAccepted
                                    ? "Yes"
                                    : "No"}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-600">
                                  Refund Amount
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {formatCurrency(
                                    admissionCancellation.refundDetails
                                      .refundAmount,
                                  )}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-600">
                                  Refund Processed
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {admissionCancellation.refundDetails
                                    .refundProcessed
                                    ? "Yes"
                                    : "No"}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-600">
                                  Approved By
                                </p>
                                <p className="font-semibold text-gray-900">
                                  {admissionCancellation.refundDetails
                                    .refundApprovedBy || "N/A"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CancellationForm;
