"use client";

import React from "react";
import { User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { logout } from "@/server/server";
import toast from "react-hot-toast";
import { IoArrowBack } from "react-icons/io5";

export function Header() {
  const router = useRouter();

  const handleGoBack = async () => {
    try {
      // await logout();
      // toast.success("Logged out successfully");
      router.push("/");
    } catch (err) {
      toast.error("Failed to go back");
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 z-10 w-full shadow-sm">
      <div className="flex items-center">
        <h1 className="text-xl font-semibold text-gray-800">Reporting Manager Dashboard</h1>
      </div>
      <div className="flex items-center gap-4">
        <Button onClick={handleGoBack} variant="ghost" className="gap-2">
          <IoArrowBack className="h-5 w-5" />
          <span className="hidden sm:inline-block">Back</span>
        </Button>
        {/* <Button variant="ghost" className="gap-2">
          <User className="h-5 w-5" />
          <span className="hidden sm:inline-block">Profile</span>
        </Button> */}
        {/* <Button variant="outline" className="gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline-block">Logout</span>
        </Button> */}
      </div>
    </header>
  );
}
