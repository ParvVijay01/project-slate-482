"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  BookOpen,
  FileText,
  Calendar,
  CreditCard,
  Package,
  BarChart3,
  LogOut,
  User,
  ShieldPlus,
  HandCoins,
  Settings,
  HousePlus,
  UserCheck,
  IdCard,
  BookText,
  // HandCoinsIcon,
  IndianRupee,
  FileChartColumnIncreasing,
  ChevronRight,
  ChevronDown,
  Wallet,
  Menu,
  X,
  Wallet2,
  FileUser,
  UserPen,
  Snowflake,
  // FilePlus,
  Eye,
  UserRoundSearch,
} from "lucide-react";
import { GrCircleQuestion } from "react-icons/gr";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { confirmAlert } from "react-confirm-alert"; // Import
import "react-confirm-alert/src/react-confirm-alert.css";
import { SiGooglebigquery } from "react-icons/si";
import Image from "next/image";
import { useSelector } from "react-redux";
import { RootState } from "./redux/store";
import { FaChalkboardTeacher, FaToolbox } from "react-icons/fa";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAppSelector } from "./redux/hooks";
// import Link from "next/link";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}
{
  /* <ShieldPlus />; */
}
const menuItems = [
  {
    id: "super-dsb",
    label: "Dashboard",
    icon: ShieldPlus,
    accessTo: ["SUPER_ADMIN", "ACCOUNTS", "STORE_ADMIN"],
    subitems: false,
    submenus: [],
  },
  // {
  //   id: "bd_team_dashboard",
  //   label: "BD Team Dashboard",
  //   icon: ShieldPlus,
  //   accessTo: ["SUPER_ADMIN", "ADMIN"],
  //   subitems: true,
  //   submenus: [
  //     {
  //       id: "bd_team_statistics",
  //       label: "Statistics",
  //       icon: Users,
  //       accessTo: ["ADMIN", "SUPER_ADMIN"],
  //     },
  //     {
  //       id: "bd_team_members",
  //       label: "Team Members",
  //       icon: Users,
  //       accessTo: ["ADMIN", "SUPER_ADMIN"],
  //     },
  //   ],
  // },

  {
    id: "students_faculty",
    label: "Students & Faculty",
    icon: FaChalkboardTeacher,
    accessTo: ["SUPER_ADMIN", "ADMIN", "ACCOUNTS", "STORE_ADMIN"],
    subitems: true,
    submenus: [
      {
        id: "students",
        label: "Students",
        icon: Users,
        accessTo: [
          "ADMIN",
          "FRONTDESK",
          "ACCOUNTS",
          "TEACHER",
          "STORE",
          "SUPER_ADMIN",
          "STORE_ADMIN",
        ],
      },
      {
        id: "teachers",
        label: "Users",
        icon: Users,
        accessTo: ["ACCOUNTS", "SUPER_ADMIN"],
      },
    ],
  },

  {
    id: "batches_kits_ids",
    label: "Batches and Kits",
    icon: FaToolbox,
    subitems: true,
    submenus: [
      {
        id: "batches",
        label: "Batches",
        icon: BookOpen,
        accessTo: [
          "ADMIN",
          "SUPER_ADMIN",
          "STORE_ADMIN",
          "ACCOUNTS",
          "BUILDING_INCHARGE",
        ],
      },
      {
        id: "kits",
        label: "Kit Management",
        icon: Package,
        accessTo: [
          "ADMIN",
          "STORE",
          "SUPER_ADMIN",
          "STORE_ADMIN",
          "STORE_SUB_ADMIN",
          "SUB_ACCOUNTS",
        ],
      },
      {
        id: "id_card",
        label: "ID Card",
        icon: IdCard,
        accessTo: [
          "SUPER_ADMIN",
          "ADMIN",
          "STORE_ADMIN",
          "ACCOUNTS",
          "ID_CARD",
          "BUILDING_INCHARGE",
        ],
      },
    ],
    accessTo: [
      "ADMIN",
      "STORE",
      "SUPER_ADMIN",
      "ACCOUNTS",
      "STORE_ADMIN",
      "ID_CARD",
      "STORE_SUB_ADMIN",
      "SUB_ACCOUNTS",
      "BUILDING_INCHARGE",
    ],
  },
  {
    id: "fees_admissions",
    label: "Fees And Admissions",
    icon: HandCoins,
    subitems: true,
    submenus: [
      {
        id: "con_admission",
        label: "Confirm Admission",
        icon: UserCheck,
        accessTo: ["SUPER_ADMIN", "ACCOUNTS", "SUB_ACCOUNTS"],
      },
      {
        id: "admission_fees",
        label: "Admission Fees",
        icon: HousePlus,
        accessTo: ["SUPER_ADMIN", "FRONTDESK", "SUB_ACCOUNTS", "ACCOUNTS"],
      },

      {
        id: "fee_collection",
        label: "Fee Collection",
        icon: IndianRupee,
        accessTo: ["SUPER_ADMIN", "ACCOUNTS"],
      },
      {
        id: "fees",
        label: "Fee Management",
        icon: CreditCard,
        accessTo: ["ACCOUNTS", "SUB_ACCOUNTS", "SUPER_ADMIN", "STORE_ADMIN"],
      },
      {
        id: "fees_due_dates",
        label: "Fee Due Dates",
        icon: Wallet2,
        accessTo: ["ACCOUNTS", "SUPER_ADMIN", "STORE_ADMIN"],
      },
      {
        id: "admin_charges",
        label: "Administrative Charges",
        icon: Wallet,
        accessTo: ["ACCOUNTS", "SUB_ACCOUNTS", "SUPER_ADMIN"],
      },
      {
        id: "refunds",
        label: "Admission Cancellation",
        icon: HandCoins,
        accessTo: ["SUPER_ADMIN", "ACCOUNTS", "STORE_ADMIN"],
      },
    ],
    accessTo: [
      "SUB_ACCOUNTS",
      "ACCOUNTS",
      "SUPER_ADMIN",
      "ACCOUNTS",
      "STORE_ADMIN",
    ],
  },
  {
    id: "forms_queries",
    label: "Forms And Queries",
    icon: SiGooglebigquery,
    accessTo: [
      "SUPER_ADMIN",
      "ADMIN",
      "FRONTDESK",
      "STORE_ADMIN",
      "SUB_ACCOUNTS",
      "ACCOUNTS",
    ],
    subitems: true,
    submenus: [
      {
        id: "cwsat",
        label: "CWSAT Forms",
        icon: IdCard,
        accessTo: [
          "SUPER_ADMIN",
          "ADMIN",
          "ACCOUNTS",
          "FRONTDESK",
          "SUB_ACCOUNTS",
          "STORE_ADMIN",
        ],
      },
      {
        id: "registration_form",
        label: "Registration Form",
        icon: BookText,
        accessTo: [
          "SUPER_ADMIN",
          "ADMIN",
          "ACCOUNTS",
          "FRONTDESK",
          "SUB_ACCOUNTS",
          "STORE_ADMIN",
        ],
      },
      {
        id: "queries",
        label: "Queries",
        icon: GrCircleQuestion,
        accessTo: [
          "SUPER_ADMIN",
          "ADMIN",
          "FRONTDESK",
          "STORE_ADMIN",
          "SUB_ACCOUNTS",
          "ACCOUNTS",
        ],
      },
    ],
  },
  {
    id: "tests_attendance_marks",
    label: "Attendance & Marks",
    icon: FileChartColumnIncreasing,
    subitems: true,
    accessTo: [
      "ADMIN",
      "FRONTDESK",
      "TEACHER",
      "ACCOUNTS",
      "SUPER_ADMIN",
      "STORE_ADMIN",
      "TEST_ADMIN",
      "ID_CARD",
      "SUB_ACCOUNTS",
    ],
    submenus: [
      {
        id: "tests",
        label: "Test Reports",
        icon: FileText,
        accessTo: [
          "ADMIN",
          "TEACHER",
          "SUPER_ADMIN",
          "STORE_ADMIN",
          "ACCOUNTS",
          "TEST_ADMIN",
          "ID_CARD",
        ],
      },
      {
        id: "attendance",
        label: "Attendance",
        icon: Calendar,
        accessTo: [
          "ADMIN",
          "FRONTDESK",
          "TEACHER",
          "SUPER_ADMIN",
          "STORE_ADMIN",
          "TEST_ADMIN",
          "ACCOUNTS",
          "SUB_ACCOUNTS",
        ],
      },

      {
        id: "marks",
        label: "Test Results",
        icon: BarChart3,
        accessTo: [
          "ADMIN",
          "TEACHER",
          "SUPER_ADMIN",
          "FRONTDESK",
          "STORE_ADMIN",
          "TEST_ADMIN",
          "ACCOUNTS",
          "SUB_ACCOUNTS",
        ],
      },
    ],
  },
  {
    id: "employee_managment",
    label: "Employee Management",
    icon: FileUser,
    subitems: true,
    accessTo: [
      "ADMIN",
      "SUPER_ADMIN",
      "STORE_ADMIN",
      "ACCOUNTS",
      "BUILDING_INCHARGE",
      "DTP_MANAGER",
      "STORE_SUB_ADMIN",
    ],
    submenus: [
      {
        id: "add_employee",
        label: "Add Employee",
        icon: UserPen,
        accessTo: ["ADMIN", "SUPER_ADMIN", "STORE_ADMIN", "ACCOUNTS"],
      },
      {
        id: "leave_applications",
        label: "Leave Applications",
        icon: Snowflake,
        accessTo: ["ADMIN", "SUPER_ADMIN", "STORE_ADMIN", "ACCOUNTS"],
      },
      {
        id: "employee_details",
        label: "Employee Details",
        icon: User,
        accessTo: ["ADMIN", "SUPER_ADMIN", "STORE_ADMIN", "ACCOUNTS"],
      },
      {
        id: "emp_attendance_report",
        label: "Attendance Report",
        icon: Calendar,
        accessTo: ["ADMIN", "SUPER_ADMIN", "ACCOUNTS"],
      },
      {
        id: "my_reportees",
        label: "My Reportees",
        icon: UserRoundSearch,
        accessTo: [
          "REPORTING_MANGER",
          "SUPER_ADMIN",
          "STORE_ADMIN",
          "BUILDING_INCHARGE",
          "DTP_MANAGER",
          "STORE_SUB_ADMIN",
        ],
      },
    ],
  },
  {
    id: "pdf_management",
    label: "Upload Section",
    icon: FileText,
    accessTo: [
      "SUPER_ADMIN",
      "ADMIN",
      "ACCOUNTS",
      "STORE_ADMIN",
      "PDF",
      "DTP_MANAGER",
      "ID_CARD",
      "SUB_ACCOUNTS",
    ],
    subitems: true,
    submenus: [
      {
        id: "pdf_view",
        label: "Schedule View & Update",
        icon: Eye,
        accessTo: [
          "SUPER_ADMIN",
          "ADMIN",
          "ACCOUNTS",
          "STORE_ADMIN",
          "PDF",
          "SUB_ACCOUNTS",
        ],
      },
      {
        id: "exam_pdf_view",
        label: "Exam PDF's",
        icon: Eye,
        accessTo: [
          "SUPER_ADMIN",
          "ADMIN",
          "ACCOUNTS",
          "STORE_ADMIN",
          "DTP_MANAGER",
          "ID_CARD",
          "SUB_ACCOUNTS",
        ],
      },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    accessTo: ["SUPER_ADMIN", "ACCOUNTS"],
    subitems: false,
    submenus: [],
  },
  { id: "logout", label: "Logout", icon: LogOut },
];
export function Sidebar({
  activeTab,
  setActiveTab,
  onLogout,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const userData = useSelector((state: RootState) => state.auth.role);

  const [parentTab, setParentTab] = useState<string>("");
  const [internalCollapsed, setInternalCollapsed] = useState(isCollapsed);
  const searchParams = useSearchParams();
  const USER = useAppSelector((state: RootState) => state.auth);
  // const [params, setParams] = useState<URLSearchParams | null>(null);
  const router = useRouter();

  useEffect(() => {
    setInternalCollapsed(isCollapsed);
  }, [isCollapsed]);

  const handleToggleCollapse = () => {
    const newCollapsed = !internalCollapsed;
    setInternalCollapsed(newCollapsed);
    if (onToggleCollapse) {
      onToggleCollapse();
    }
    // Close all expanded submenus when collapsing
    if (newCollapsed) {
      setParentTab("");
    }
  };

  useEffect(() => {
    const parent = searchParams.get("parent");
    const child = searchParams.get("child");

    if (parent) {
      setParentTab(parent);
      if (child) setActiveTab(child);
      else setActiveTab(parent);
      return;
    } else {
      setActiveTab("default");
    }

    // set default params
    const params = new URLSearchParams(searchParams.toString());
    params.set("parent", "default");
    params.set("child", "");

    router.replace(`?${params.toString()}`, { scroll: false });
  }, [searchParams, router]);

  const handleItemClick = (itemId: string) => {
    if (itemId === "logout") {
      confirmAlert({
        title: "Confirm Logout",
        message: "Are you sure you want to logout?",
        buttons: [
          {
            label: "Yes",
            onClick: () => onLogout(),
          },
          {
            label: "No",
            onClick: () => {},
          },
        ],
      });
    } else {
      setActiveTab(itemId);
    }
  };
  return (
    <div
      className={cn(
        "bg-white border-r border-gray-200 flex flex-col h-screen transition-all duration-300 ease-in-out",
        internalCollapsed ? "w-16" : "w-72",
      )}
    >
      <div className="flex flex-row justify-end w-full p-2 border-b border-gray-200">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleToggleCollapse}
          className="p-2 hover:bg-gray-100 rounded-md"
        >
          {internalCollapsed ? (
            <Menu className="h-4 w-4" />
          ) : (
            <X className="h-4 w-4" />
          )}
        </Button>
      </div>
      <div className="p-2 border-b border-gray-200 flex flex-col gap-4 items-center justify-center">
        <div
          className={cn(
            "flex items-center justify-center gap-2 transition-opacity duration-300",
            internalCollapsed ? "opacity-0" : "opacity-100",
          )}
        >
          {!internalCollapsed && (
            <Image
              src="/logo-placeholder.png"
              alt="Logo placeholder"
              width={100}
              height={100}
              className="object-contain"
            />
          )}
        </div>
        {!internalCollapsed && (
          <div className="bg-cyan-100 shadow-md border-2 border-black/10 rounded-xl w-full py-2 px-4">
            <div className="flex flex-row gap-3">
              <h3 className="font-bold">Welcome:</h3>
              <p className="italic">
                {USER?.username
                  ?.split(" ")
                  ?.splice(0, 2)
                  ?.join(" ")
                  .toUpperCase() ?? "-"}
              </p>
            </div>
            <hr className="bg-green-700 text-green-700" />
            <div className="flex flex-col gap-1">
              {/* <h3 className="font-bold">Date & Time:</h3> */}
              <div className="flex flex-row gap-3 font-semibold">
                <p>{new Date()?.toDateString()?.toUpperCase()}</p>
                <p>{new Date()?.toLocaleTimeString("en-IN")?.toUpperCase()}</p>
              </div>
              {/* <p>{new Date()?.toLocalTimeString()}</p> */}
            </div>
          </div>
        )}
      </div>
      {/* <Snowflake /> */}
      {/* <GrCircleQuestion /> */}

      <nav className="flex-1 p-4 overflow-hidden">
        <div className="space-y-2 overflow-y-auto max-h-auto pr-2 custom-scrollbar max-h-[600px] overflow-auto">
          <ul>
            {menuItems
              .filter(
                (item) => !item.accessTo || item.accessTo.includes(userData),
              )
              .map((item) => {
                const Icon = item.icon;
                return item.subitems ? (
                  <div key={item.id} className="flex flex-col my-2">
                    <Button
                      variant={"ghost"}
                      key={item.id}
                      className={cn(
                        "w-full rounded-lg text-sm gap-3 hover:bg-brand-n hover:text-white h-11 transition-all duration-200",
                        internalCollapsed
                          ? "justify-center px-2"
                          : "justify-start",
                        parentTab === item.id &&
                          "bg-brand-d hover:bg-brand-n text-white border-r-4 border-brand-l hover:shadow-xl",
                      )}
                      title={internalCollapsed ? item.label : undefined}
                      onClick={() => {
                        // If collapsed, expand first
                        if (internalCollapsed) {
                          setInternalCollapsed(false);
                          if (onToggleCollapse) {
                            onToggleCollapse();
                          }
                          // If it has subitems, expand them after expanding sidebar
                          if (item.subitems) {
                            setParentTab(item.id);
                          }
                          return;
                        }

                        if (item.subitems) {
                          parentTab && parentTab === item.id
                            ? setParentTab("")
                            : setParentTab(item.id);
                        } else {
                          setParentTab("");
                          handleItemClick(item.id);
                        }

                        const params = new URLSearchParams(
                          searchParams.toString(),
                        );
                        if (params) {
                          params.set("parent", item.id);
                          params.set("child", "");
                          router.replace(`?${params.toString()}`, {
                            scroll: false,
                          });
                        }
                      }}
                    >
                      <Icon className="text-md flex-shrink-0" />
                      {!internalCollapsed && (
                        <>
                          <span className="flex-1 text-left">{item.label}</span>
                          {item.subitems &&
                            (parentTab === item.id ? (
                              <ChevronDown className="flex-shrink-0" />
                            ) : (
                              <ChevronRight className="flex-shrink-0" />
                            ))}
                        </>
                      )}
                    </Button>

                    <div
                      className={cn(
                        "flex flex-col justify-around gap-2 mt-2 transition-all duration-300 origin-top ease-in-out overflow-hidden",
                        parentTab === item.id && !internalCollapsed
                          ? "scale-y-100 max-h-96"
                          : "scale-y-0 max-h-0",
                      )}
                    >
                      {parentTab === item.id &&
                        !internalCollapsed &&
                        item.submenus.map((subitem) => {
                          const SubIcon = subitem.icon;
                          return (
                            subitem.accessTo.includes(userData) && (
                              <Button
                                key={subitem.id}
                                variant="ghost"
                                className={cn(
                                  "w-56 flex-row justify-start gap-3 hover:bg-brand-n hover:text-white h-9 ml-4",
                                  activeTab === subitem.id &&
                                    "bg-brand-l hover:bg-brand-n text-white border-r-4 border-gray-300 hover:shadow-xl",
                                )}
                                onClick={() => {
                                  // If collapsed, expand first
                                  if (internalCollapsed) {
                                    setInternalCollapsed(false);
                                    if (onToggleCollapse) {
                                      onToggleCollapse();
                                    }
                                    return;
                                  }

                                  handleItemClick(subitem.id);
                                  const params = new URLSearchParams(
                                    searchParams.toString(),
                                  );
                                  if (item.id === "logout") {
                                    params.set("parent", "default");
                                    params.set("child", "");
                                  } else {
                                    params.set("parent", item.id);
                                    params.set("child", subitem.id);
                                  }
                                  router.replace(`?${params.toString()}`, {
                                    scroll: false,
                                  });
                                }}
                              >
                                <SubIcon className="h-4 w-4" />
                                {subitem.label}
                              </Button>
                            )
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  <Button
                    key={item.id}
                    variant="ghost"
                    className={cn(
                      "w-full gap-3 hover:bg-brand-n hover:text-white h-11 transition-all duration-200",
                      internalCollapsed
                        ? "justify-center px-2"
                        : "justify-start",
                      activeTab === item.id &&
                        "bg-brand-d hover:bg-brand-n text-white border-r-4 border-brand-l hover:shadow-xl",
                    )}
                    title={internalCollapsed ? item.label : undefined}
                    onClick={() => {
                      // If collapsed, expand first
                      if (internalCollapsed) {
                        setInternalCollapsed(false);
                        if (onToggleCollapse) {
                          onToggleCollapse();
                        }
                        return;
                      }

                      handleItemClick(item.id);
                      const params = new URLSearchParams(
                        searchParams.toString(),
                      );

                      if (item.id === "logout") {
                        params.set("child", "");
                      } else {
                        params.set("parent", item.id);
                      }
                      router.replace(`?${params.toString()}`, {
                        scroll: false,
                      });
                    }}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {!internalCollapsed && (
                      <span className="flex-1 text-left">{item.label}</span>
                    )}
                  </Button>
                );
              })}
          </ul>
        </div>
      </nav>
    </div>
  );
}
