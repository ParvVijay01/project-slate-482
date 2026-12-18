import { KitAssignment, KitItem, subKitItem } from "@/types/kits";

export interface Student {
  _id: string;
  name: string;
  rollNo: number;
  batch: string;
  medium: string;
  course?: string;
  tShirtSize?: string;
  image: { url: string; public_id: string };
  kit: string[]; // array of kit IDs
}

export interface KitStatus {
  isAssigned: boolean;
  isOutOfStock: boolean;
  isDistributionRestricted: boolean;
}

export interface UseKitManagementProps {
  kits: KitItem[];
  assignedKits?: KitAssignment[];
  initiallyAssignedKits: KitAssignment[];
}

export interface UseKitManagementReturn {
  getIsNeedToDisable: (kitID: string, subkitId: string) => boolean;
  handleParentKitAdd: (kitId: string) => void;
  handleKitAssignmentNumber: (
    kitId: string,
    value: string,
    subkitId: string,
  ) => void;
  getValue: (kitId: string, subkitId: string) => number;
  areAllSubkitsSelected: (kit: KitItem) => boolean;
  areSomeSubkitsSelected: (kit: KitItem) => boolean;
  canSelectAllSubkits: (kit: KitItem) => boolean;
  isSubkitInitiallyAssigned: (kitId: string, subkitId: string) => boolean;
  isKitInitiallyAssigned: (kitId: string) => boolean;
  handleSelectAllSubkits: (kit: KitItem, checked: boolean) => void;
  shouldDisableSubkit: (kitId: string, subkitId: string) => boolean;
  disableCheckBoxes: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
  ) => KitStatus;
  getKitColorClasses: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
  ) => string;
  disableCheckNumber: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
    type: number,
  ) => boolean;
  setAssignedKits: React.Dispatch<
    React.SetStateAction<KitAssignment[] | undefined>
  >;
}

export interface StudentInfoProps {
  student: Student | null;
}

export interface ColorLegendProps { }

export interface KitSelectorProps {
  kits: KitItem[];
  student: Student | null;
  selectedKit: KitItem | null;
  onKitSelect: (kit: KitItem | null) => void;
}

export interface SelectAllSubkitsProps {
  selectedKit: KitItem;
  canSelectAllSubkits: boolean;
  areAllSubkitsSelected: boolean;
  areSomeSubkitsSelected: boolean;
  onSelectAllSubkits: (kit: KitItem, checked: boolean) => void;
}

export interface ParentKitItemProps {
  selectedKit: KitItem;
  assignedKits?: KitAssignment[];
  getKitColorClasses: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
  ) => string;
  disableCheckBoxes: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
  ) => KitStatus;
  isKitInitiallyAssigned: (kitId: string) => boolean;
  handleParentKitAdd: (kitId: string) => void;
  handleKitAssignmentNumber: (
    kitId: string,
    value: string,
    subkitId: string,
  ) => void;
  disableCheckNumber: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
    type: number,
  ) => boolean;
}

export interface SubkitItemProps {
  subkit: subKitItem;
  index: number;
  selectedKit: KitItem;
  getKitColorClasses: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
  ) => string;
  disableCheckBoxes: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
  ) => KitStatus;
  getIsNeedToDisable: (kitID: string, subkitId: string) => boolean;
  isSubkitInitiallyAssigned: (kitId: string, subkitId: string) => boolean;
  handleKitAssignmentNumber: (
    kitId: string,
    value: string,
    subkitId: string,
  ) => void;
  getValue: (kitId: string, subkitId: string) => number;
  disableCheckNumber: (
    kitId: string,
    subkitId: string,
    isSubkit: boolean,
    type: number,
  ) => boolean;
  setAssignedKits: React.Dispatch<
    React.SetStateAction<KitAssignment[] | undefined>
  >;
  shouldDisableSubkit: (kitId: string, subkitId: string) => boolean;
  canSelectMoreSubkits: (kitId: string) => boolean;
  getTotalAssignedQty: (kitId: string) => number;
}
