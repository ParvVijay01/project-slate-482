import { SMSTemplate } from "@/types/SMSTemplates";
import React, { useEffect, useState } from "react";
import { smsTemplatesDummy } from "./dummy_temp";
import { Button } from "@/components/ui/button";

const TextSMSTemplates = () => {
  const [smsTemplates, setSMSTemplates] = useState<SMSTemplate[] | []>([]);
  const [deleteTemplateID, setDeleteTemplateID] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<"VIEW" | "CREATE">("VIEW");
  const [templatesLoading, setIsTemplatesLoading] = useState<boolean>(false);
  const [creatingTemplate, setIsCreatingTemplate] = useState<boolean>(false);
  const [deletingTemplate, setIsDeletingTemplate] = useState<boolean>(false);

  // load all the templates initially
  useEffect(() => {
    const loadTemplates = async () => {
      return new Promise<SMSTemplate[]>((resolve) => {
        setTimeout(() => {
          resolve(smsTemplatesDummy);
        }, 500);
      });
    };

    loadTemplates().then((templates) => {
      setSMSTemplates(templates);
    });
  }, []);

  // create new template
  const createNewTemplate = async () => {};

  // delete template
  const deleteTemplate = async () => {};

  return (
    <div>
      <div className="w-full flex items-start gap-2 my-4">
        {/* TAB Selection */}
        <Button
          className={`${viewTab === "VIEW" ? "bg-brand-d text-white  border-b-4 border-black" : "bg-brand-l text-white"} hover:bg-brand-n`}
          onClick={() => setViewTab("VIEW")}
        >
          View And Delete
        </Button>
        <Button
          className={`${viewTab === "CREATE" ? "bg-brand-d text-white border-b-4 border-black" : "bg-brand-l text-white"} hover:bg-brand-n`}
          onClick={() => setViewTab("CREATE")}
        >
          Create New Template
        </Button>
      </div>
    </div>
  );
};

export default TextSMSTemplates;
