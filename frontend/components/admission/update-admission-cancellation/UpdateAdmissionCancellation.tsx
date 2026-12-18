"use client";
import {
  cancelStudentAdmission,
  getStudentDetailsForCancellation,
  updateAdmissionCancellation,
} from "@/server/admission_cancel";
import { AdmissionCancellation } from "@/types/AdmissionCancellation";
import { FeesDetails } from "@/types/payment";
import { StudentFormData } from "@/types/Student";
import React, { useEffect, useState } from "react";
import { CancellationForm } from "../cancellation";
import UpdateAdmissionCancellationForm from "./UpdateAdmissionCancellationForm";
import toast from "react-hot-toast";

type Props = {
  rollno: number;
};

interface StudentCancellationData {
  student: StudentFormData;
  fees: FeesDetails;
  admissionCancellation: AdmissionCancellation | null;
}

const UpdateAdmissionCancellation: React.FC<Props> = ({ rollno }) => {
  const [loading, setLoading] = React.useState<boolean>(true);
  const [studentData, setStudentData] =
    React.useState<StudentCancellationData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const fetchStudentDetails = async () => {
      setLoading(true);
      try {
        const response = await getStudentDetailsForCancellation(rollno);
        setStudentData(response.data);
      } catch (error) {
        console.log(error);
        return;
      } finally {
        setLoading(false);
      }
    };
    fetchStudentDetails();
  }, [rollno]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!studentData) {
    return <div>No student data found for roll number {rollno}</div>;
  }

  if (studentData.admissionCancellation === null) {
    return <div>No cancellation request found for roll number {rollno}</div>;
  }

  const handleCancellationSubmit = async (cancellationData: any) => {
    try {
      setIsSubmitting(true);
      const response = await updateAdmissionCancellation(cancellationData);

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
  return (
    <div>
      <section className="w-full px-4 py-8">
        {studentData.admissionCancellation ? (
          <>
            <UpdateAdmissionCancellationForm
              student={studentData.student}
              fees={studentData.fees}
              admissionCancellation={studentData.admissionCancellation}
              onSubmit={handleCancellationSubmit}
              isSubmitting={isSubmitting}
            />
          </>
        ) : (
          <>
            <div>No cancellation request found for roll number {rollno}</div>
          </>
        )}
      </section>
    </div>
  );
};

export default UpdateAdmissionCancellation;
