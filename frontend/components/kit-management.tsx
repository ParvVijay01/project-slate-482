"use client";

import { useState, useEffect } from "react";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";

// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
// } from "@/components/ui/dialog";

import {
  Package,
  // Plus,
  SquareMousePointer,
  FolderKanban,
  SquarePlus,
  ListCollapse,
  ReplaceAll,
  Grid2x2Plus,
  Handshake,
  SquareLibrary,
  Grid2x2Check,
  // Boxes,
} from "lucide-react";
import { getAllKits, createKit } from "../server/server";
import toast from "react-hot-toast";
// import { confirmAlert } from "react-confirm-alert";
import "react-confirm-alert/src/react-confirm-alert.css";
import StudentKitManager from "./StudentKitManager";
import { useSelector } from "react-redux";
import { RootState } from "./redux/store";
import { KitItem } from "@/types/kits";
import KitList from "./kit-management/KitList";
import ManageKit from "./kit-management/ManageKit";
// import { Checkbox } from "./ui/checkbox";
import ExtraKitAssignment from "./ExtraKitAssignment";
import KitDistributionDetails from "./KitDistributionDetails";
import ReturnAndReplaceKit from "./kit-management/ReturnAndReplaceKit";
import CreateAndUpdateKit from "./kit-management/updated/CreateAndUpdateKit";
import DistributeModules from "./kit-management/updated/DistributeModules";
import CreateSet from "./kit-management/updated/CreateSet";
import DistributeSet from "./kit-management/updated/DistributeSet";
import { MdReport, MdReceipt } from "react-icons/md";
import Reports from "./kit-management/updated/Reports";
import CreateSection from "./kit-management/updated/CreateSection";
import DistributeSection from "./kit-management/updated/DistributeSection";
import Challan from "./kit-management/updated/Challan";

// const TARGET_COURSE_OPTIONS = [
//   "nurture",
//   "enthuse",
//   "achiever",
//   "cw-nts",
//   "study-material",
// ] as const;

interface KitItemAdd {
  name: string;
  totalQty: number;
  distribution: 0 | 1 | 2;
  targetCourse: string[];
  description?: string;
  isModule: boolean;
  priority: number;
}

type TabId =
  | "TAB-1"
  | "TAB-2"
  | "TAB-3"
  | "TAB-4"
  | "TAB-5"
  | "TAB-6"
  | "ADD_UPDATE_KIT"
  | "DISTRIBUTE_KIT"
  | "CREATE_SET"
  | "DISTRIBUTE_SET"
  | "REPORTS"
  | "DISTRIBUTE"
  | "CREATE"
  | "CHALLAN";

interface TabConfig {
  id: TabId;
  label: string;
  icon: React.ReactNode;
  highlight?: boolean;
  adminOnly?: boolean;
}

const ADMIN_TABS: TabConfig[] = [
  {
    id: "TAB-1",
    label: "View Inventory",
    icon: <SquareMousePointer size={14} />,
    adminOnly: true,
  },
  {
    id: "TAB-2",
    label: "Assign T-Shirt/Hoodie & Basic Kit",
    icon: <Package size={14} />,
  },
  {
    id: "TAB-3",
    label: "Manage Inventory",
    icon: <FolderKanban size={14} />,
    adminOnly: true,
  },
  {
    id: "TAB-4",
    label: "Extra Stationary/Kit",
    icon: <SquarePlus size={14} />,
  },
  { id: "TAB-6", label: "Replace Kit", icon: <ReplaceAll size={14} /> },
  {
    id: "TAB-5",
    label: "Distribution Details",
    icon: <ListCollapse size={14} />,
  },
  {
    id: "CREATE",
    label: "Create",
    icon: <Grid2x2Plus size={14} />,
    highlight: true,
    adminOnly: true,
  },
  {
    id: "DISTRIBUTE",
    label: "Distribute",
    icon: <Handshake size={14} />,
    highlight: true,
    adminOnly: true,
  },
  // {
  //   id: "ADD_UPDATE_KIT",
  //   label: "Create Inventory",
  //   icon: <Grid2x2Plus size={14} />,
  //   highlight: true,
  //   adminOnly: true,
  // },
  // {
  //   id: "DISTRIBUTE_KIT",
  //   label: "Distribute Kit/Module",
  //   icon: <Handshake size={14} />,
  //   highlight: true,
  // },
  // {
  //   id: "CREATE_SET",
  //   label: "Create Bulk Set",
  //   icon: <SquareLibrary size={14} />,
  //   highlight: true,
  //   adminOnly: true,
  // },
  // {
  //   id: "DISTRIBUTE_SET",
  //   label: "Distribute Bulk Set",
  //   icon: <Grid2x2Check size={14} />,
  //   highlight: true,
  //   adminOnly: true,
  // },
  {
    id: "REPORTS",
    label: "Report",
    icon: <MdReport size={14} />,
    highlight: true,
    adminOnly: true,
  },
  {
    id: "CHALLAN",
    label: "Challan",
    icon: <MdReceipt size={14} />,
    highlight: true,
    adminOnly: true,
  },
];

const NON_ADMIN_TABS: TabConfig[] = [
  // { id: "TAB-2", label: "Assign Kits To Student", icon: <Package size={14} /> },
  {
    id: "DISTRIBUTE_KIT",
    label: "Distribute Kit/Module",
    icon: <Handshake size={14} />,
    highlight: true,
  },
  {
    id: "DISTRIBUTE_SET",
    label: "Distribute Set",
    icon: <Grid2x2Check size={14} />,
    highlight: true,
    adminOnly: true,
  },
  {
    id: "TAB-4",
    label: "Extra Stationary/Kit",
    icon: <SquarePlus size={14} />,
  },
  {
    id: "TAB-5",
    label: "Distribution Details",
    icon: <ListCollapse size={14} />,
  },
  { id: "TAB-6", label: "Replace Kit", icon: <ReplaceAll size={14} /> },
  {
    id: "DISTRIBUTE_KIT",
    label: "Distribute Kit/Module",
    icon: <Handshake size={14} />,
    highlight: true,
  },
  {
    id: "CHALLAN",
    label: "Challan",
    icon: <MdReceipt size={14} />,
    highlight: true,
  },
];

export function KitManagement() {
  const [kitItems, setKitItems] = useState<KitItem[]>([]);
  const [selectedTab, setSelectedTab] = useState<TabId>("TAB-1");
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const [refetch, setRefetch] = useState(1);

  const [newItemData, setNewItemData] = useState<KitItemAdd>({
    name: "",
    totalQty: 0,
    distribution: 1,
    targetCourse: [],
    description: "kit item description",
    isModule: false,
    priority: 1,
  });

  const ROLE = useSelector((state: RootState) => state.auth.role);

  useEffect(() => {
    async function fetchKits() {
      try {
        const kits = await getAllKits();
        setSelectedTab(ROLE === "SUPER_ADMIN" ? "TAB-1" : "TAB-2");
        kits.sort(
          (a: KitItem, b: KitItem) =>
            (b.subkits?.length ?? 0) - (a.subkits?.length ?? 0),
        );
        setKitItems(kits);
      } catch (err) {
        console.error("Error fetching kits:", err);
        toast.error("Failed to fetch kits");
        setKitItems([]);
      }
    }
    fetchKits();
  }, [refetch, ROLE]);

  const handleAddKitItem = async () => {
    try {
      const createdKit = await createKit(newItemData);
      toast.success("Kit item added successfully");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Error adding kit item");
    }
    setNewItemData({
      name: "",
      description: "kit item description",
      distribution: 1,
      targetCourse: [],
      totalQty: 0,
      isModule: false,
      priority: 1,
    });
    setIsAddItemDialogOpen(false);
  };

  const isAdmin =
    ROLE === "SUPER_ADMIN" ||
    ROLE === "STORE_ADMIN" ||
    ROLE === "STORE_SUB_ADMIN";

  const renderUI = () => {
    if (isAdmin) {
      switch (selectedTab) {
        case "TAB-1":
          return (
            <KitList
              kitItems={kitItems}
              setKitItems={setKitItems}
              setRefetch={setRefetch}
            />
          );
        case "TAB-3":
          return <ManageKit kitItems={kitItems} setRefetch={setRefetch} />;
        case "TAB-4":
          return <ExtraKitAssignment />;
        case "TAB-5":
          return <KitDistributionDetails />;
        case "TAB-6":
          return <ReturnAndReplaceKit />;
        case "ADD_UPDATE_KIT":
          return <CreateAndUpdateKit />;
        case "DISTRIBUTE_KIT":
          return <DistributeModules />;
        case "CREATE_SET":
          return <CreateSet />;
        case "DISTRIBUTE_SET":
          return <DistributeSet />;
        case "REPORTS":
          return <Reports />;
        case "CREATE":
          return <CreateSection />;
        case "DISTRIBUTE":
          return <DistributeSection />;
        case "CHALLAN":
          return <Challan />;
        default:
          return <StudentKitManager />;
      }
    } else {
      switch (selectedTab) {
        case "TAB-4":
          return <ExtraKitAssignment />;
        case "TAB-5":
          return <KitDistributionDetails />;
        case "TAB-6":
          return <ReturnAndReplaceKit />;
        case "DISTRIBUTE_KIT":
          return <DistributeModules />;
        case "CREATE":
          return <CreateSection />;
        case "DISTRIBUTE":
          return <DistributeSection />;
        case "CHALLAN":
          return <Challan />;
        default:
          return <StudentKitManager />;
      }
    }
  };

  const tabs = isAdmin ? ADMIN_TABS : NON_ADMIN_TABS;

  return (
    <div className="min-h-screen p-1">
      <div className="mx-auto space-y-1">
        {/* Tab Navigation */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto">
          <div className="flex items-center min-w-max">
            {tabs.map((tab) => {
              const isActive = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`
                    relative flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap
                    transition-colors duration-150 border-b-2
                    ${
                      isActive
                        ? "border-b-2 border-brand-n text-brand-n bg-brand-n/5"
                        : tab.highlight
                          ? "border-transparent text-cyan-700 bg-cyan-50 hover:bg-cyan-100"
                          : "border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                    }
                  `}
                >
                  <span
                    className={
                      isActive
                        ? "text-brand-n"
                        : tab.highlight
                          ? "text-cyan-600"
                          : "text-gray-400"
                    }
                  >
                    {tab.icon}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="mt-1">{renderUI()}</div>
      </div>
    </div>
  );
}
