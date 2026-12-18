"use client";
import React, { useState } from "react";
import CurrentSessionDetails from "./CurrentSessionDetails";
import ViewAndUpdateRazorpayKeys from "../ViewAndUpdateRazorpayKeys";
import { Button } from "@/components/ui/button";
import Notification from "../notifications/Notification";
import CourseManagement from "../courses/CourseManagement";
import PhaseManagement from "../phases/PhaseManagement";
import TextSMSTemplates from "../messaging/sms/TextSMSTemplates";
const TABS = [
  { id: "session_year", lable: "Session Setting" },
  { id: "payment_setting", lable: "Payment Setting" },
  { id: "web_setting", lable: "Website Setting" },
  { id: "notifications", lable: "Notifications" },
  { id: "course_management", lable: "Course Management" },
  { id: "text_sms_templates", lable: "SMS Templates" },
  { id: "phase_management", lable: "Phase Management" },
];

const SettingAndSessionWrapper = () => {
  const [showModal, setShowModal] = useState(false);
  const [selectedTab, setSelectedTab] = useState<string>("session_year");
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#139bab]/5 via-blue-50 to-cyan-50">
      <div className=" mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-between bg-white/80 backdrop-blur-sm rounded-2xl  border border-[#139bab]/20 p-2">
            <div className="flex flex-row gap-1">
              {TABS.map((tab) => (
                <Button
                  onClick={() => {
                    setSelectedTab(tab.id);
                  }}
                  className={`${
                    selectedTab === tab.id
                      ? "bg-brand-d text-white border-b-[3px] border-black hover:bg-brand-n "
                      : "bg-brand-n text-white font-semibold  border-white  hover:bg-brand-d"
                  }`}
                >
                  {tab.lable}
                </Button>
              ))}
            </div>

            <h1 className="text-2xl font-bold bg-gradient-to-r from-[#139bab] to-[#0d7a87] bg-clip-text text-transparent">
              Settings & Session Management
            </h1>
          </div>
        </div>

        {/* Session Details */}
        {selectedTab === "session_year" && (
          <div>
            <CurrentSessionDetails />
          </div>
        )}
        {selectedTab === "notifications" && (
          <div>
            <Notification />
          </div>
        )}

        {/* Course Management */}
        {selectedTab === "course_management" && (
          <div>
            <CourseManagement />
          </div>
        )}

        {selectedTab === "text_sms_templates" && (
          <div>
            <TextSMSTemplates />
          </div>
        )}
        {/* Phase Management */}
        {selectedTab === "phase_management" && (
          <div>
            <PhaseManagement />
          </div>
        )}

        {/* Razorpay Settings */}
        {selectedTab === "payment_setting" && (
          <div className="flex justify-center">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 p-6">
              <ViewAndUpdateRazorpayKeys
                viewModal={showModal}
                setModal={setShowModal}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingAndSessionWrapper;
