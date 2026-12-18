import { Button } from "@/components/ui/button";
import { FolderOpen, NotebookPen } from "lucide-react";
import React, { useState } from "react";
import DistributeModules from "./DistributeModules";
import DistributeSet from "./DistributeSet";

const DistributeSection = () => {
  const [createForm, setCreateForm] = useState<"KIT" | "SET">("KIT");
  return (
    <div>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Button
            onClick={() => {
              setCreateForm("KIT");
            }}
            className={`h-8 text-xs ${
              createForm === "KIT"
                ? "bg-brand-n text-white hover:bg-brand-d"
                : "bg-white border border-brand-n/30 text-brand-n hover:bg-brand-n/5"
            }`}
            variant={createForm === "KIT" ? "default" : "outline"}
          >
            <NotebookPen size={14} className="mr-1.5" /> Distribute Module/Kit
          </Button>
          <Button
            onClick={() => {
              setCreateForm("SET");
            }}
            className={`h-8 text-xs ${
              createForm === "SET"
                ? "bg-brand-n text-white hover:bg-brand-d"
                : "bg-white border border-brand-n/30 text-brand-n hover:bg-brand-n/5"
            }`}
            variant={createForm === "SET" ? "default" : "outline"}
          >
            <FolderOpen size={14} className="mr-1.5" /> Distribute Bulk Set
          </Button>
        </div>

        {createForm === "KIT" && <DistributeModules />}
        {createForm === "SET" && <DistributeSet />}
      </div>
    </div>
  );
};

export default DistributeSection;
