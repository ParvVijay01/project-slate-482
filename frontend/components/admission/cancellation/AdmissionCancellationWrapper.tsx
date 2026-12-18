"use client";

import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  getStudentDetailsForCancellation,
  cancelStudentAdmission,
  updateAdmissionCancellation,
} from "@/server/admission_cancel";
import { StudentFormData } from "@/types/Student";
import { FeesDetails } from "@/types/payment";
import { AdmissionCancellation } from "@/types/AdmissionCancellation";

import { Search, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import CancellationForm from "./CancellationForm";
import UpdateAdmissionCancellationForm from "../update-admission-cancellation/UpdateAdmissionCancellationForm";

interface StudentCancellationData {
  student: StudentFormData;
  fees: FeesDetails;
  admissionCancellation: AdmissionCancellation | null;
}

const AdmissionCancellationWrapper = () => {
  const router = useRouter();
  const rollNoRef = useRef<HTMLInputElement>(null);
  const [studentData, setStudentData] =
    useState<StudentCancellationData | null>(null);
  const [searching, setSearching] = useState<boolean>(false);
  const [found, setFound] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchStudentDetails = async () => {
    try {
      if (!rollNoRef.current?.value.trim()) {
        toast.error("Please enter roll number");
        return;
      }

      const rollNumber = parseInt(rollNoRef.current.value);
      if (isNaN(rollNumber)) {
        toast.error("Please enter a valid roll number");
        return;
      }

      setSearching(true);
      setFound(false);
      setStudentData(null);

      const response = await getStudentDetailsForCancellation(rollNumber);
      if (response.data) {
        setStudentData(response.data);
        setFound(true);
        toast.success("Student details fetched successfully");
      }
    } catch (error: any) {
      console.error("Error fetching student details:", error);
      toast.error(
        error?.response?.data?.message ||
          "Error fetching student details. Please try again.",
      );
      setFound(false);
      setStudentData(null);
    } finally {
      setSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      fetchStudentDetails();
    }
  };

  const handleCancellationSubmit = async (cancellationData: any) => {
    try {
      setIsSubmitting(true);
      const response = await cancelStudentAdmission(cancellationData);

      if (response.data) {
        setStudentData({
          student: response.data.student,
          fees: response.data.fees || (studentData?.fees as FeesDetails),
          admissionCancellation: response.data.admissionCancellation,
        });
        toast.success("Admission cancelled successfully");
      }
    } catch (error: any) {
      console.error("Error submitting cancellation:", error);
      toast.error(
        error?.response?.data?.message ||
          "Error submitting cancellation. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCancellation = async (cancellationData: any) => {
    try {
      setIsSubmitting(true);
      const response = await updateAdmissionCancellation(cancellationData);

      if (response.data) {
        setStudentData({
          student: response.data.student,
          fees: response.data.fees || (studentData?.fees as FeesDetails),
          admissionCancellation: response.data.admissionCancellation,
        });
        toast.success("Admission updated successfully");
      }
    } catch (error: any) {
      console.error("Error updating cancellation:", error);
      toast.error(
        error?.response?.data?.message ||
          "Error updating cancellation. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-gradient-to-b from-gray-50 to-white min-h-screen">
      {/* Back Button Section */}
      <section className="w-full bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition hover:underline"
          >
            <ArrowLeft size={20} />
            Back
          </button>
        </div>
      </section>

      {/* Search Section */}
      <section className="w-full flex justify-center py-8 bg-white border-b border-gray-200">
        <div className="w-full max-w-2xl px-4">
          <h1 className="text-3xl font-bold text-gray-900 mb-6 text-center">
            Admission Cancellation Management
          </h1>
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1">
              <label
                htmlFor="roll-number"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Enter Student Roll Number
              </label>
              <input
                type="number"
                id="roll-number"
                ref={rollNoRef}
                disabled={searching}
                onKeyPress={handleKeyPress}
                placeholder="e.g., 1006"
                className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>

            <button
              onClick={fetchStudentDetails}
              disabled={searching}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 active:scale-95 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Search size={18} />
              {searching ? "Searching..." : "Search"}
            </button>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="w-full px-4 py-8">
        {found && studentData ? (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Student Details Display */}
            {/* <StudentDetailsDisplay data={studentData} /> */}

            {/* Conditional Rendering based on Cancellation Status */}
            {studentData.admissionCancellation ? (
              <UpdateAdmissionCancellationForm
                student={studentData.student}
                fees={studentData.fees}
                admissionCancellation={studentData.admissionCancellation}
                onSubmit={handleUpdateCancellation}
                isSubmitting={isSubmitting}
              />
            ) : (
              <CancellationForm
                student={studentData.student}
                fees={studentData.fees}
                onSubmit={handleCancellationSubmit}
                isSubmitting={isSubmitting}
              />
            )}
          </div>
        ) : (
          !searching && (
            <div className="max-w-2xl mx-auto text-center py-12">
              <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
                <Search size={48} className="mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600 text-lg">
                  Enter a roll number to view student details and manage
                  admission cancellation
                </p>
              </div>
            </div>
          )
        )}
      </section>
    </div>
  );
};

export default AdmissionCancellationWrapper;
