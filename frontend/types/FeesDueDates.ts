export interface FeesDueDate {
  _id: string;
  studentRollNo: number;
  discount: number;
  finalFees: number;
  paidAmount: number;
  dueDate: string;
  pendingAmount: number;
  name: string;
  contact: string;
  parentContact: string;
  course: string;
  batch: string;
  sessionYear: string;
  installmentAmount?: number;
}
