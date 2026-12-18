// import { Tabs } from "@heroui/react";
"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { TabsContent, TabsTrigger } from "@radix-ui/react-tabs";
import React, { useState } from "react";
import FetchPaymesByRollNoAmountDate from "./FetchPaymesByRollNoAmountDate";
import FetchPaymentDetailsByPaymentID from "./FetchPaymentDetailsByPaymentID";
import ReceiptTracker from "./ReceiptTracker";
import FetchPaymentByOrderId from "./FetchPaymentByOrderId";
import FetchPaymentByUTRAndDate from "./FetchPaymentByUTRAndDate";
import FetchPaymentsBYRollNoAmountDate from "./FetchPaymentsBYRollNoAmountDate";

const FetchPaymentsFromRazorpay = () => {
  const [activeRazorpayPaymentFetchTab, setActiveRazorpayPaymentFetchTab] =
    useState<string>("qr_id");
  return (
    <div>
      <Tabs
        value={activeRazorpayPaymentFetchTab}
        onValueChange={setActiveRazorpayPaymentFetchTab}
        className="w-full"
      >
        <TabsList className="grid w-full lg:grid-cols-6 grid-cols-3  mb-6">
          <TabsTrigger value="qr_id" className="text-sm font-medium">
            By QR ID
          </TabsTrigger>
          <TabsTrigger value="pay_id" className="text-sm font-medium">
            By Payment ID
          </TabsTrigger>
          <TabsTrigger value="order_id" className="text-sm font-medium">
            By Order ID
          </TabsTrigger>
          <TabsTrigger value="utr" className="text-sm font-medium">
            By UTR
          </TabsTrigger>
          <TabsTrigger value="roll_n_amount" className="text-sm font-medium">
            By Roll No. & Amount
          </TabsTrigger>
          <TabsTrigger value="receipt" className="text-sm font-medium">
            Receipt Tracker
          </TabsTrigger>
        </TabsList>
        <TabsContent value="qr_id">
          <FetchPaymesByRollNoAmountDate />{" "}
        </TabsContent>
        <TabsContent value="pay_id">
          <FetchPaymentDetailsByPaymentID />
        </TabsContent>
        <TabsContent value="order_id">
          <FetchPaymentByOrderId />
        </TabsContent>
        <TabsContent value="utr">
          <FetchPaymentByUTRAndDate />
        </TabsContent>
        <TabsContent value="roll_n_amount">
          <FetchPaymentsBYRollNoAmountDate />
        </TabsContent>
        <TabsContent value="receipt">
          <ReceiptTracker />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FetchPaymentsFromRazorpay;
