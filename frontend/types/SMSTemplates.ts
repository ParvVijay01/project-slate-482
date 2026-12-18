export interface SMSTemplateVariable {
  name: string;
  v_type: "DATE" | "TEXT" | "NUMBER" | "ALPANUM" | "TIME";
  user_defined: boolean;
  collection_name: "STUDENT" | "USER";
}

export interface SMSTemplate {
  _id?: string;
  name: string;
  template_id: string;
  template_text: string;
  variables: SMSTemplateVariable[] | [];
}
