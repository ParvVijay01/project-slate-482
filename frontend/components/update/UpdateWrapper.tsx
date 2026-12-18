"use client";
import {
  getAllBatchNames,
  getAllBatchNamesForBatchUpdate,
} from "@/server/server";
import { getStudentById } from "@/server/update-students";
import React, { useEffect, useState } from "react";
import UpdateStudentInfo from "./student/UpdateStudentInfo";
import UpdateStudentMetaInfo from "./student/UpdateStudentMetaInfo";
import UpdateStudentAddressInfo from "./student/UpdateStudentAddressInfo";
import UpdateBatchAndStatus from "./student/UpdateBatchAndStatus";
import UpdateParentInfo from "./student/UpdateParentInfo";
import UpdateStudentImage from "./student/UpdateStudentImage";
import UpdateCenter from "./student/UpdateCenter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Props = { id: string };

const UpdateWrapper: React.FC<Props> = ({ id }) => {
  const [student, setStudent] = useState<any>();
  const [batches, setBatches] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchStudentData = async () => {
    try {
      setLoading(true);
      const student = await getStudentById(id);
      const course = student?.student?.course?.toLowerCase();

      // const BATCHES = await getAllBatchNamesForBatchUpdate(course);
      setStudent(student);
      // setBatches(BATCHES);
    } catch (error: any) {
      console.error(
        "Error fetching student data:",
        error?.response?.data?.message,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, [id]);

  // console.log(student);

  if (loading || !student) {
    return <div>Loading...</div>;
  }
  console.log(student);

  return (
    <div className="p-4 space-y-4">
      <Tabs defaultValue="personal" className="w-full">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-gray-100 p-1 rounded-lg">
          <TabsTrigger value="image">Photo</TabsTrigger>
          <TabsTrigger value="personal">Personal Info</TabsTrigger>
          <TabsTrigger value="meta">Meta Info</TabsTrigger>
          <TabsTrigger value="address">Address & Contact</TabsTrigger>
          <TabsTrigger value="parent">Parent Info</TabsTrigger>
          <TabsTrigger value="batch">Batch & Status</TabsTrigger>
          {student?.student?.course?.toLowerCase() === "cw-nts" && (
            <TabsTrigger value="center">Exam Center</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="image" className="mt-4">
          <UpdateStudentImage
            rollNumber={student.student.rollNo}
            currentImage={student.student.image}
          />
        </TabsContent>

        <TabsContent value="personal" className="mt-4">
          <UpdateStudentInfo
            rollNumber={student.student.rollNo as string}
            initialData={{
              studentId: student.student._id,
              name: student.student.name ?? "N/A",
              class: student.student.class ?? "N/A",
              previousSchoolName: student.student.previousSchoolName ?? "N/A",
              medium: student.student.medium ?? "N/A",
              DOB: student.student.DOB ?? "N/A",
              gender: student.student.gender ?? "N/A",
              category: student.student.category ?? "N/A",
            }}
          />
        </TabsContent>

        <TabsContent value="meta" className="mt-4">
          <UpdateStudentMetaInfo
            initialData={{
              studentId: student.student._id,
              tShirtSize: student.student.tShirtSize ?? "N/A",
              howDidYouHearAboutUs:
                student.student.howDidYouHearAboutUs ?? "N/A",
              programmeName: student.student.programmeName ?? "N/A",
              emergencyContact: student.student.emergencyContact ?? "N/A",
            }}
          />
        </TabsContent>

        <TabsContent value="address" className="mt-4">
          <UpdateStudentAddressInfo
            initialData={{
              studentId: student.student._id,
              state: student.student.state ?? "N/A",
              city: student.student.city ?? "N/A",
              pinCode: student.student.pinCode ?? "N/A",
              permanentAddress: student.student.permanentAddress ?? "N/A",
              currentAddress: student.student.currentAddress ?? "N/A",
              whatsAppNumber: student.student.whatsAppNumber ?? "N/A",
              mobileNumber: student.student.mobileNumber ?? "N/A",
              email: student.student.email ?? "N/A",
            }}
          />
        </TabsContent>

        <TabsContent value="parent" className="mt-4">
          <UpdateParentInfo
            initialData={{
              studentId: student.student._id,
              occupation: student.student.parent?.occupation ?? "N/A",
              fatherName: student.student.parent?.fatherName ?? "N/A",
              motherName: student.student.parent?.motherName ?? "N/A",
              parentContact: student.student.parent?.parentContact ?? "N/A",
              email: student.student.parent?.email ?? "N/A",
            }}
          />
        </TabsContent>

        <TabsContent value="batch" className="mt-4">
          <UpdateBatchAndStatus
            // batchOptions={batches.filter((batch: string) => batch !== "ALL")}
            rollNumber={student.student.rollNo}
            course={student?.student?.course?.toLowerCase() || ""}
            refundAmount={student.refund?.refundAmount}
            reason={student.refund?.reason}
            initialData={{
              studentId: student.student._id,
              batch: student.student.batch ?? "N/A",
              status: student.student.status ?? "N/A",
            }}
          />
        </TabsContent>

        {student?.student?.course?.toLowerCase() === "cw-nts" && (
          <TabsContent value="center" className="mt-4">
            <UpdateCenter
              rollNumber={student.student.rollNo}
              currentCenter={student?.student?.examCenter?.address || ""}
              onUpdateSuccess={fetchStudentData}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default UpdateWrapper;
