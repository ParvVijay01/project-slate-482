"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Eye, FilePlus, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { RootState } from "../redux/store";
import { useAppSelector } from "../redux/hooks";

const ViewUpdatePDF = dynamic(() => import("./ViewUpdatePDF"), { ssr: false });
const CreatePDF = dynamic(() => import("./CreatePDF"), { ssr: false });

type SubTab = "view" | "create";

const subTabs: { id: SubTab; label: string; icon: React.ElementType }[] = [
  { id: "view", label: "View & Update", icon: Eye },
  { id: "create", label: "Create", icon: FilePlus },
];

interface PDFManagementProps {
  initialTab?: SubTab;
}

const PDFManagement: React.FC<PDFManagementProps> = ({
  initialTab = "view",
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>(initialTab);
  const ROLE = useAppSelector((state: RootState) => state.auth.role);

  // Sync when initialTab prop changes (user clicks different sidebar subtab)
  useEffect(() => {
    setActiveSubTab(initialTab);
  }, [initialTab]);

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-lg bg-brand-n/10">
          <FileText size={20} className="text-brand-n" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-900">PDF Management</h1>
          <p className="text-xs text-gray-500">
            Upload, manage and update PDFs for students and employees
          </p>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              disabled={
                tab.id === "create" &&
                ![
                  "SUPER_ADMIN",
                  "STORE_ADMIN",
                  "ACCOUNTS",
                  "DTP_MANAGER",
                  "PDF",
                ].includes(ROLE)
              }
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-white text-brand-n border border-gray-200"
                  : "text-gray-500 hover:text-gray-700 hover:bg-white/60",
                ![
                  "SUPER_ADMIN",
                  "STORE_ADMIN",
                  "ACCOUNTS",
                  "DTP_MANAGER",
                  "PDF",
                ].includes(ROLE)
                  ? "hidden"
                  : "flex",
              )}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab Content */}
      <div>
        {activeSubTab === "view" && <ViewUpdatePDF />}
        {activeSubTab === "create" && <CreatePDF />}
      </div>
    </div>
  );
};

export default PDFManagement;
