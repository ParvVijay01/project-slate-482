import { EmployeeShift } from "@/types/EmployeeShifts";

const REGULARIZE_SHIFTS: EmployeeShift[] = [
  {
    shiftName: "06 AM - 02 PM",
    startTime: "06:00",
    endTime: "14:00",
    isEditable: false,
  },
  {
    shiftName: "08 AM - 5 PM",
    startTime: "08:00",
    endTime: "17:00",
    isEditable: false,
  },
  {
    shiftName: "09 AM - 06 PM",
    startTime: "09:00",
    endTime: "18:00",
    isEditable: false,
  },
  {
    shiftName: "10 AM - 07 PM",
    startTime: "10:00",
    endTime: "19:00",
    isEditable: false,
  },
  {
    shiftName: "12 PM - 08 PM",
    startTime: "12:00",
    endTime: "20:00",
    isEditable: false,
  },
  {
    shiftName: "1:30 PM - 9:30 PM",
    startTime: "13:30",
    endTime: "21:30",
    isEditable: false,
  },
  {
    shiftName: "Special Shift",
    startTime: "00:00",
    endTime: "00:00",
    isEditable: true,
  },
  {
    shiftName: "Week Off",
    startTime: "00:00",
    endTime: "00:00",
    isEditable: true,
  },
];

export { REGULARIZE_SHIFTS };
