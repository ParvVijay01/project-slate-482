"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Users,
  CalendarCheck,
  UserMinus,
  Clock,
  Briefcase,
  CalendarClock,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const menuItems = [
  {
    id: "reportees",
    label: "Reportees",
    icon: Users,
    path: "/my-reportees/dashboard",
  },
  {
    id: "reportee-attendance",
    label: "Reportee Attendance",
    icon: CalendarCheck,
    path: "/my-reportees/attendance",
  },
  {
    id: "reportee-shifts",
    label: "Reportee Shifts",
    icon: CalendarClock,
    path: "/my-reportees/shifts",
  },
  {
    id: "leave-request",
    label: "Leave Request",
    icon: UserMinus,
    path: "/my-reportees/leave-requests",
  },
  {
    id: "miss-punches",
    label: "Miss Punches",
    icon: Clock,
    path: "/my-reportees/miss-punches",
  },
  {
    id: "out-duties",
    label: "Out Duties",
    icon: Briefcase,
    path: "/my-reportees/out-duties",
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div
      className={cn(
        "bg-white border-r border-gray-200 flex flex-col h-screen transition-all duration-300 ease-in-out z-20",
        isCollapsed ? "w-16" : "w-72",
      )}
    >
      <div className="flex flex-row justify-end w-full p-2 border-b border-gray-200">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 hover:bg-gray-100 rounded-md"
        >
          {isCollapsed ? (
            <Menu className="h-4 w-4" />
          ) : (
            <X className="h-4 w-4" />
          )}
        </Button>
      </div>

      <div className="p-2 border-b border-gray-200 flex items-center justify-center">
        <div
          className={cn(
            "flex items-center justify-center gap-2 transition-opacity duration-300 h-24 w-24",
            isCollapsed ? "opacity-0 hidden" : "opacity-100",
          )}
        >
          {!isCollapsed && (
            <Image
              src="/logo-placeholder.png"
              alt="Logo placeholder"
              width={100}
              height={100}
              className="object-contain"
            />
          )}
        </div>
      </div>

      <nav className="flex-1 p-4 overflow-hidden">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.path || pathname.startsWith(item.path + "/");
            return (
              <li key={item.id}>
                <Link href={item.path}>
                  <Button
                    variant="ghost"
                    className={cn(
                      "w-full gap-3 hover:bg-brand-n hover:text-white h-11 transition-all duration-200",
                      isCollapsed ? "justify-center px-2" : "justify-start",
                      isActive &&
                        "bg-brand-d hover:bg-brand-n text-white border-r-4 border-brand-l hover:shadow-xl",
                    )}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {!isCollapsed && (
                      <span className="flex-1 text-left">{item.label}</span>
                    )}
                  </Button>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
