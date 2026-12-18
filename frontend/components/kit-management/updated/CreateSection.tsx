import { Button } from "@/components/ui/button";
import { FolderOpen, NotebookPen } from "lucide-react";
import React, { useState } from "react";
import CreateAndUpdateKit from "./CreateAndUpdateKit";
import CreateSet from "./CreateSet";

const CreateSection = () => {
  const [createForm, setCreateForm] = useState<"KIT" | "SET">("KIT");
  return (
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
          <NotebookPen size={14} className="mr-1.5" /> Create Inventory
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
          <FolderOpen size={14} className="mr-1.5" /> Create Bulk Set
        </Button>
      </div>

      {createForm === "KIT" && <CreateAndUpdateKit />}
      {createForm === "SET" && <CreateSet />}
    </div>
  );
};

export default CreateSection;
