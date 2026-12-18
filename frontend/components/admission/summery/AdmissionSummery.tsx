"use state";
import { CWSATFormsDisplay, CWSATStatistics } from "@/components/fee";
import { Card } from "@/components/ui/card";
import { TabsContent } from "@/components/ui/tabs";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import { ChevronDown } from "lucide-react";
import React, { useState } from "react";
import AdmissionStatistics from "./AdmissionStatistics";
import AdmissionFormsDisplay from "./AdmissionFormsDisplay";

const AdmissionSummery = () => {
  const [sessionTab, setSessionTab] = useState<string>("sess_summery");
  return (
    <div>
      {/* <TabsContent value="cwsat" className="space-y-6"> */}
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
          <AdmissionStatistics />
        </Card>
      ) : (
        <Card className="p-4">
          {/* <h2 className="text-2xl font-bold mb-4">CWSAT Forms List</h2> */}
          <AdmissionFormsDisplay />
        </Card>
      )}
      {/* </TabsContent> */}
    </div>
  );
};

export default AdmissionSummery;
