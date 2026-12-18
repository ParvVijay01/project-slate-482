import UpdateAdmissionCancellation from "@/components/admission/update-admission-cancellation/UpdateAdmissionCancellation";
import React from "react";

const Page = async ({ params }: { params: Promise<{ rollno: string }> }) => {
  const { rollno } = await params;
  return <UpdateAdmissionCancellation rollno={parseInt(rollno)} />;
};

export default Page;
