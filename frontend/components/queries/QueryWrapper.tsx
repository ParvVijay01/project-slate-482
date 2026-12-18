import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Globe, Store } from "lucide-react";
import WebEnquiries from "./WebEnquiries";
import WalkInEnquiries from "./WalkInEnquiries";
import { ALLOWED_WALK_IN_COUNTERS } from "../constants/QueryConstants";

const QueryWrapper = () => {
  const counterNumber = useSelector(
    (state: RootState) => state?.auth?.counterNumber,
  );
  const canViewWalkIn = useMemo(
    () => ALLOWED_WALK_IN_COUNTERS.includes(Number(counterNumber)),
    [counterNumber],
  );
  const [activeTab, setActiveTab] = useState<"web" | "walk-in">("web");

  if (!canViewWalkIn) {
    return <WebEnquiries />;
  }

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as "web" | "walk-in")}
    >
      <TabsList className="mb-4">
        <TabsTrigger value="web" className="flex items-center gap-2">
          <Globe className="h-4 w-4" />
          Web Enquiries
        </TabsTrigger>
        <TabsTrigger value="walk-in" className="flex items-center gap-2">
          <Store className="h-4 w-4" />
          Walk In Enquiries
        </TabsTrigger>
      </TabsList>

      <TabsContent value="web">
        <WebEnquiries />
      </TabsContent>
      <TabsContent value="walk-in">
        <WalkInEnquiries />
      </TabsContent>
    </Tabs>
  );
};

export default QueryWrapper;
