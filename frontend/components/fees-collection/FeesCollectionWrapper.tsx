"use client";

import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { CWSATFormsDisplay, CWSATStatistics } from "@/components/fee";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import { ChevronDown } from "lucide-react";
import AdmissionSummery from "../admission/summery/AdmissionSummery";
import FeesSummery from "../feessummery/FeesSummery";
import FetchPaymentsFromRazorpay from "./razorpay/FetchPaymentsFromRazorpay";

export default function FeesCollectionWrapper() {
  const [activeTab, setActiveTab] = useState<string>("cwsat");
  const [sessionTab, setSessionTab] = useState<string>("sess_summery");

  return (
    <div className="container mx-auto">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-6">
          <TabsTrigger value="cwsat" className="text-sm font-medium">
            CWSAT Forms
          </TabsTrigger>
          <TabsTrigger value="admission" className="text-sm font-medium">
            Admission Forms
          </TabsTrigger>
          <TabsTrigger value="fees" className="text-sm font-medium">
            Fees Submission
          </TabsTrigger>
          <TabsTrigger value="razorpay" className="text-sm font-medium">
            Fetch Payments From Razorpay
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cwsat" className="space-y-6">
          <Card className="w-fit">
            <Dropdown backdrop="blur" className="bg-white">
              <DropdownTrigger>
                <Button
                  variant="bordered"
                  className="flex flex-row gap-4 items-center justify-center"
                >
                  Select Data Type <ChevronDown size={20} />
                </Button>
              </DropdownTrigger>
              <DropdownMenu
                aria-label="Static Actions"
                className="border rounded-xl px-4 py-5"
              >
                <DropdownItem
                  onPress={() => {
                    setSessionTab("sess_summery");
                  }}
                  key="sess_summery"
                >
                  Date Range Summery
                </DropdownItem>
                <DropdownItem
                  onPress={() => {
                    setSessionTab("sess_date_wise");
                  }}
                  key="sess_date_wise"
                >
                  {" "}
                  Session Date Wise
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
          </Card>

          {sessionTab === "sess_summery" ? (
            <Card className="p-4">
              {/* <h2 className="text-2xl font-bold mb-4">CWSAT Statistics</h2> */}
              <CWSATStatistics />
            </Card>
          ) : (
            <Card className="p-4">
              <h2 className="text-2xl font-bold mb-4">CWSAT Forms List</h2>
              <CWSATFormsDisplay />
            </Card>
          )}
        </TabsContent>

        <TabsContent value="admission">
          <Card className="p-6">
            {/* <h2 className="text-2xl font-bold mb-4">Admission Forms</h2> */}
            <AdmissionSummery />
          </Card>
        </TabsContent>

        <TabsContent value="fees">
          <Card className="p-6">
            {/* <h2 className="text-2xl font-bold mb-4">Fee Confirmation</h2> */}
            <FeesSummery />
          </Card>
        </TabsContent>
        <TabsContent value="razorpay">
          <Card className="p-6">
            {/* <h2 className="text-2xl font-bold mb-4">Fee Confirmation</h2> */}
            {/* <FeesSummery /> */}
            <FetchPaymentsFromRazorpay />
            {/* fetch payments from razorpay */}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
