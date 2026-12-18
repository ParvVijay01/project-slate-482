import React from "react";
import { KitSelectorProps } from "./types";

export const KitSelector: React.FC<KitSelectorProps> = ({
  kits,
  student,
  selectedKit,
  onKitSelect,
}) => {
  const isKitEligible = (kit: any) => {
    const targetCourses = Array.isArray(kit.targetCourse) ? kit.targetCourse : [kit.targetCourse];
    return targetCourses.some((course: string) => {
      const c = course?.toLowerCase();
      return (
        c === "all-courses" ||
        c === "achiever" ||
        c === "enthuse" ||
        c === "dropper" ||
        c === student?.course?.toLowerCase()
      );
    });
  };

  return (
    <div className="flex flex-row gap-1 flex-wrap justify-center items-center py-2 overflow-auto min-w-[350px]">
      {kits.length > 0 &&
        kits.filter(isKitEligible).map((kit, index) => (
          <button
            key={kit._id || index}
            className={`text-black border-2 border-gray-200 ${
              selectedKit?._id === kit._id
                ? "shadow-lg bg-[#139bab] text-white"
                : "shadow-sm bg-white text-black"
            } rounded-lg px-4 py-1 w-fit text-center hover:scale-105 transform transition-all duration-200`}
            onClick={() => {
              const selected = kits.find((KIT) => kit._id === KIT._id);
              onKitSelect(selected || null);
            }}
          >
            {kit.name?.toUpperCase() || "N/A"}
          </button>
        ))}
    </div>
  );
};
