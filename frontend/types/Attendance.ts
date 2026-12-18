export interface AttendanceRecord {
  count: number;
  date: Date;
  inTime: string;
  outTime: string;
  presentStatus: string;
  rollNo?: string;
}

export interface AttendanceEvents {
  title: string;
  start: Date;
  allDay: boolean;
  extendedProps: {
    inTime: string;
    outTime: string;
    presentStatus: string;
  };
}

// export interface StudentAttendance {

// }
