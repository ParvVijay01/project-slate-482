"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { StudentFormData } from "@/types/Student";
import { FeesDetails } from "@/types/payment";
import { AdmissionCancellation } from "@/types/AdmissionCancellation";
import {
  CheckCircle,
  DollarSign,
  ArrowLeft,
  User,
  Building,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface UpdateCancellationFormProps {
  student: StudentFormData;
  fees: FeesDetails;
  admissionCancellation: AdmissionCancellation;
  onSubmit: (data: any) => Promise<void>;
  isSubmitting?: boolean;
}

const UpdateAdmissionCancellationForm: React.FC<
  UpdateCancellationFormProps
> = ({
  student,
  fees,
  admissionCancellation,
  onSubmit,
  isSubmitting = false,
}) => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    rollNumber: student.rollNo,
    refundDetails: {
      refundAccepted:
        admissionCancellation.refundDetails?.refundAccepted || false,
      refundAmount: admissionCancellation.refundDetails?.refundAmount || 0,
      refundApprovedBy:
        admissionCancellation.refundDetails?.refundApprovedBy || "",
      refundProcessed:
        admissionCancellation.refundDetails?.refundProcessed || false,
      refundRequestDate:
        (admissionCancellation.refundDetails?.refundRequestDate &&
          new Date(admissionCancellation.refundDetails.refundRequestDate)
            .toISOString()
            .split("T")[0]) ||
        new Date().toISOString().split("T")[0],
      refundAcceptenceDate:
        (admissionCancellation.refundDetails?.refundAcceptenceDate &&
          new Date(admissionCancellation.refundDetails.refundAcceptenceDate)
            .toISOString()
            .split("T")[0]) ||
        new Date().toISOString().split("T")[0],
      refundProcessedDate:
        (admissionCancellation.refundDetails?.refundProcessedDate &&
          new Date(admissionCancellation.refundDetails.refundProcessedDate)
            .toISOString()
            .split("T")[0]) ||
        new Date().toISOString().split("T")[0],
    },
    bankDetails: {
      accountNumber: admissionCancellation.bankDetails?.accountNumber || "",
      ifscCode: admissionCancellation.bankDetails?.ifscCode || "",
      accountHolderName:
        admissionCancellation.bankDetails?.accountHolderName || "",
      bankName: admissionCancellation.bankDetails?.bankName || "",
    },
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [activeTab, setActiveTab] = useState<"student" | "fees" | "update">(
    "student",
  );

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

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    // Validate refund details if refund is accepted
    if (formData.refundDetails.refundAccepted) {
      if (formData.refundDetails.refundAmount <= 0) {
        newErrors.refundAmount = "Refund amount must be greater than 0";
      }

      if (fees && formData.refundDetails.refundAmount > fees.paidAmount) {
        newErrors.refundAmount = `Refund amount cannot exceed paid amount (${fees.paidAmount})`;
      }

      if (!formData.refundDetails.refundApprovedBy.trim()) {
        newErrors.refundApprovedBy = "Refund approved by is required";
      }

      // Validate bank details if refund is accepted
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      // const submitData = {
      //   _id: admissionCancellation._id,
      //   refundDetails: formData.refundDetails,
      //   bankDetails: formData.bankDetails,
      // };
      // console.log(formData);
      // return;
      await onSubmit(formData);
      toast.success("Cancellation details updated successfully");
    } catch (error) {
      toast.error("Failed to update cancellation details");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Update Cancellation Details
            </h1>
            <p className="text-gray-600 mt-1">
              Update refund information and bank details for {student.name}{" "}
              (Roll: {student.rollNo})
            </p>
          </div>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition hover:underline"
          >
            <ArrowLeft size={20} />
            Back
          </button>
        </div>
      </div>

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
            <User size={18} className="inline mr-2" />
            Student Information
          </button>
          <button
            onClick={() => setActiveTab("fees")}
            className={`flex-1 px-6 py-4 font-semibold text-center transition ${
              activeTab === "fees"
                ? "bg-orange-50 text-orange-700 border-b-2 border-orange-600"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            }`}
          >
            <DollarSign size={18} className="inline mr-2" />
            Fee Details
          </button>
          <button
            onClick={() => setActiveTab("update")}
            className={`flex-1 px-6 py-4 font-semibold text-center transition ${
              activeTab === "update"
                ? "bg-green-50 text-green-700 border-b-2 border-green-600"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            }`}
          >
            <FileText size={18} className="inline mr-2" />
            Update Details
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Student Information Tab */}
          {activeTab === "student" && (
            <div className="space-y-6 animate-fadeIn">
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
            </div>
          )}

          {/* Fee Details Tab */}
          {activeTab === "fees" && (
            <div className="space-y-6 animate-fadeIn">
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
                          {formatCurrency(fees.totalFees || 0)}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Discount
                        </td>
                        <td className="px-4 py-3 font-bold text-red-600 border border-gray-300">
                          {formatCurrency(fees.discount || 0)}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Final Fees
                        </td>
                        <td className="px-4 py-3 font-bold text-gray-900 border border-gray-300">
                          {formatCurrency(fees.finalFees || 0)}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Paid Amount
                        </td>
                        <td className="px-4 py-3 font-bold text-green-600 border border-gray-300">
                          {formatCurrency(fees.paidAmount || 0)}
                        </td>
                      </tr>
                      <tr className="border border-gray-300">
                        <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                          Pending Amount
                        </td>
                        <td className="px-4 py-3 font-bold text-blue-600 border border-gray-300">
                          {formatCurrency(fees.pendingAmount || 0)}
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
                                {formatCurrency(submission.amount || 0)}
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

          {/* Update Form Tab */}
          {activeTab === "update" && (
            <div className="animate-fadeIn">
              <div className="bg-gradient-to-r from-green-600 to-green-700 px-6 py-4 rounded-lg -mx-6 -mt-6 mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <DollarSign size={24} />
                  Update Refund & Bank Details
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Refund Details Section */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
                    Refund Information
                  </h3>

                  {/* Refund Accepted */}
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
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-base font-medium text-gray-700">
                        Refund Accepted
                      </span>
                    </label>
                  </div>

                  {/* Refund Details - Show only if refund is accepted */}
                  {formData.refundDetails.refundAccepted && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      {/* Refund Amount */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Refund Amount <span className="text-red-500">*</span>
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
                                refundAmount: parseFloat(e.target.value) || 0,
                              },
                            })
                          }
                          placeholder="Enter refund amount..."
                          className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                            errors.refundAmount
                              ? "border-red-500 focus:ring-red-500"
                              : "border-gray-300 focus:ring-blue-500"
                          }`}
                        />
                        {errors.refundAmount && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.refundAmount}
                          </p>
                        )}
                      </div>

                      {/* Refund Approved By */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Refund Approved By{" "}
                          <span className="text-red-500">*</span>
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
                          className={`w-full border rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:border-transparent transition ${
                            errors.refundApprovedBy
                              ? "border-red-500 focus:ring-red-500"
                              : "border-gray-300 focus:ring-blue-500"
                          }`}
                        />
                        {errors.refundApprovedBy && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.refundApprovedBy}
                          </p>
                        )}
                      </div>

                      {/* Refund Processed Radio Buttons */}
                      <div className="md:col-span-2">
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
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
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
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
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
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Bank Details Section - Show only if refund is accepted */}
                {formData.refundDetails.refundAccepted && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
                      Bank Transfer Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Account Holder Name{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="accountHolderName"
                          value={formData.bankDetails.accountHolderName}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: {
                                ...formData.bankDetails,
                                accountHolderName: e.target.value,
                              },
                            })
                          }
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
                          name="bankName"
                          value={formData.bankDetails.bankName}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: {
                                ...formData.bankDetails,
                                bankName: e.target.value,
                              },
                            })
                          }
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
                          Account Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="accountNumber"
                          value={formData.bankDetails.accountNumber}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: {
                                ...formData.bankDetails,
                                accountNumber: e.target.value,
                              },
                            })
                          }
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
                          name="ifscCode"
                          value={formData.bankDetails.ifscCode}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              bankDetails: {
                                ...formData.bankDetails,
                                ifscCode: e.target.value,
                              },
                            })
                          }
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
                )}

                {/* Submit Button */}
                <div className="flex justify-end pt-6 border-t">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-8 py-3 rounded-lg font-semibold text-white bg-green-600 hover:bg-green-700 active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <CheckCircle size={18} />
                    {isSubmitting ? "Updating..." : "Update Details"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UpdateAdmissionCancellationForm;
