import UpdateEmployeeWrapper from "@/components/Emp_Management/udate-employee/UpdateEmployeeWrapper";
import React from "react";

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return <UpdateEmployeeWrapper id={id} />;
};

export default Page;
