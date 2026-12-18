"use client";
import { useRouter } from "next/navigation";
import React, { useEffect } from "react";

const MyReportees = () => {
  const router = useRouter();
  useEffect(() => {
    router.push("/my-reportees/dashboard");
  }, [router]);
  return <div>Loading</div>;
};

export default MyReportees;
