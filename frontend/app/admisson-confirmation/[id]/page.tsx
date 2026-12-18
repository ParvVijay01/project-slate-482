import React from "react";

const Page = async ({
  params,
}: {
  params: Promise<{ formNumber: string }>;
}) => {
  const { formNumber } = await params;
  return <div>{formNumber}</div>;
};

export default Page;
