export interface EmployeeShift {
  startTime: string; // Format: "HH:mm"
  endTime: string; // Format: "HH:mm"
  shiftName: string;
  isEditable?: boolean; // Optional property to indicate if the shift is editable
}

export interface RegularizeAttendanceRecord {
  attendance_id: string;
  shift: EmployeeShift;
  status: string; // e.g., "P", "A", "L", etc.
  reason?: string; // Optional property for the reason of regularization
}
