// "use client";
import React from "react";
import Header from "@/components/update/student/Header";
import UpdateWrapper from "@/components/update/UpdateWrapper";

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  // const STUDENT = await getStudentById(id);
  // const BATCHES = await getAllBatchNames();
  // console.log("RESPONSE : ", STUDENT);

  return (
    <div>
      <Header />
      <UpdateWrapper id={id} />
    </div>
  );
};

export default Page;
