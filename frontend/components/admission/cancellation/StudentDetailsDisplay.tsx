"use client";

import React from "react";
import { StudentFormData } from "@/types/Student";
import { FeesDetails } from "@/types/payment";
import { User, DollarSign } from "lucide-react";

interface StudentDetailsDisplayProps {
  data: {
    student: StudentFormData;
    fees: FeesDetails;
    admissionCancellation: any | null;
  };
}

const StudentDetailsDisplay: React.FC<StudentDetailsDisplayProps> = ({
  data,
}) => {
  const { student, fees } = data;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <User size={28} />
          Student Information
        </h2>
      </div>

      <div className="p-6 overflow-x-auto">
        {/* Student Details Table */}
        <div className="mb-8">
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
                  Whatsapp Number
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

        {/* Fee Details Table */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <DollarSign size={20} className="text-orange-600" />
            Fee Details
          </h3>
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border border-gray-300">
                <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 w-1/3 border border-gray-300">
                  Total Fees
                </td>
                <td className="px-4 py-3 text-gray-700 font-bold text-orange-600 border border-gray-300">
                  {formatCurrency(fees.totalFees)}
                </td>
              </tr>
              <tr className="border border-gray-300">
                <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                  Discount
                </td>
                <td className="px-4 py-3 text-gray-700 font-bold text-red-600 border border-gray-300">
                  {formatCurrency(fees.discount)}
                </td>
              </tr>
              <tr className="border border-gray-300">
                <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                  Final Fees
                </td>
                <td className="px-4 py-3 text-gray-700 font-bold text-gray-900 border border-gray-300">
                  {formatCurrency(fees.finalFees)}
                </td>
              </tr>
              <tr className="border border-gray-300">
                <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                  Paid Amount
                </td>
                <td className="px-4 py-3 text-gray-700 font-bold text-green-600 border border-gray-300">
                  {formatCurrency(fees.paidAmount)}
                </td>
              </tr>
              <tr className="border border-gray-300">
                <td className="bg-orange-50 px-4 py-3 font-semibold text-gray-800 border border-gray-300">
                  Pending Amount
                </td>
                <td className="px-4 py-3 text-gray-700 font-bold text-blue-600 border border-gray-300">
                  {formatCurrency(fees.pendingAmount)}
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
                    {fees.status}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Payment Submissions */}
          {fees.submissions && fees.submissions.length > 0 && (
            <div className="mt-8">
              <h4 className="font-semibold text-gray-800 mb-4">
                Payment Submissions
              </h4>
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
                  {fees.submissions.map((submission, index) => (
                    <tr key={index} className="border border-gray-300">
                      <td className="px-4 py-3 text-gray-700 border border-gray-300">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 text-gray-700 font-semibold border border-gray-300">
                        {formatCurrency(submission.amount)}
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
                        {submission.UTR || "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDetailsDisplay;
