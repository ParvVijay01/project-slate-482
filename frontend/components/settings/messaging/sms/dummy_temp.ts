import { SMSTemplate } from "@/types/SMSTemplates";

export const smsTemplatesDummy: SMSTemplate[] = [
  {
    _id: "1",
    name: "Student Admission",
    template_id: "ADM001",
    template_text:
      "Dear {studentName}, your admission to {courseName} has been successfully completed. Your roll number is {rollNo}.",
    variables: [
      {
        name: "studentName",
        v_type: "TEXT",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "courseName",
        v_type: "TEXT",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "rollNo",
        v_type: "ALPANUM",
        user_defined: false,
        collection_name: "STUDENT",
      },
    ],
  },

  {
    _id: "2",
    name: "Fee Payment Confirmation",
    template_id: "FEE001",
    template_text:
      "Dear {studentName}, payment of Rs. {amount} has been received successfully on {paymentDate}.",
    variables: [
      {
        name: "studentName",
        v_type: "TEXT",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "amount",
        v_type: "NUMBER",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "paymentDate",
        v_type: "DATE",
        user_defined: false,
        collection_name: "STUDENT",
      },
    ],
  },

  {
    _id: "3",
    name: "Test Result Notification",
    template_id: "TEST001",
    template_text:
      "Dear {studentName}, your result for {testName} is now available. Your score is {score}.",
    variables: [
      {
        name: "studentName",
        v_type: "TEXT",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "testName",
        v_type: "TEXT",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "score",
        v_type: "NUMBER",
        user_defined: false,
        collection_name: "STUDENT",
      },
    ],
  },

  {
    _id: "4",
    name: "Class Reminder",
    template_id: "CLASS001",
    template_text:
      "Dear {studentName}, your class for {subject} is scheduled at {classTime}. Please be present on time.",
    variables: [
      {
        name: "studentName",
        v_type: "TEXT",
        user_defined: false,
        collection_name: "STUDENT",
      },
      {
        name: "subject",
        v_type: "TEXT",
        user_defined: true,
        collection_name: "STUDENT",
      },
      {
        name: "classTime",
        v_type: "TIME",
        user_defined: true,
        collection_name: "STUDENT",
      },
    ],
  },
];
