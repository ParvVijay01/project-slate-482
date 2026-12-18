export interface subKitItem {
  _id?: string;
  name: string;
  totalQty: number;
  parentKit: string;
  priority?: number;
}

export interface KitItem {
  _id: string;
  name: string;
  totalQty: number;
  description?: string;
  distribution: 0 | 1 | 2;
  moduleSubject: string;
  medium: string;
  kitType: string;
  targetBatch: string[];
  bg_color?: string;
  subkits?: subKitItem[];
  targetCourse: string[];
  isModule: boolean;
  priority: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface KitSet {
  _id: string;
  name: string;
  setCode: number;
  priority: number;
  targetCourse: string[];
  targetBatch: string[];
  medium: string;
  enableDistribution: boolean;
  subject: string;
  kits: { kit: string }[];
}
export interface KitSetPopulated {
  _id: string;
  name: string;
  setCode: number;
  priority: number;
  targetCourse: string[];
  targetBatch: string[];
  medium: string;
  enableDistribution: boolean;
  kits: { kit: KitItem; quantity: number }[];
}

export interface KitAssignment {
  _id: string;
  qty: number;
  date?: string;
  distributedBy?: string;
  name?: string;
  moduleSubject?: string;
  medium?: string;
  kitType?: string;
  SUBKITS?: {
    _id: string;
    qty: number;
    date?: string;
  }[];
}

export interface ReaturnAndReassignSubKit {
  _id: string;
  qty: number;
}

export interface ReaturnAndReassignKit {
  _id: string;
  qty: number;
  subkits: [ReaturnAndReassignSubKit];
}

export interface DistributionData {
  success: boolean;
  sessionYear: string;
  totals: {
    totalKitsDistributed: number;
    totalSubkitsDistributed: number;
  };
  kits: Array<{
    _id: string;
    name: string;
    distributedQty: number;
    subkits: Array<{
      _id: string;
      name: string;
      distributedQty: number;
    }>;
  }>;
}

export interface ExtraDistribution {
  _id: string;
  askedBy: string;
  reason: string;
  date: string;
  kits: Array<{
    _id: {
      _id: string;
      name: string;
    };
    qty: number;
    date: string;
    SUBKITS?: Array<{
      _id: {
        _id: string;
        name: string;
      };
      qty: number;
      date: string;
    }>;
  }>;
  createdAt: string;
}

export interface ExtraDistributionData {
  success: boolean;
  count: number;
  data: ExtraDistribution[];
}
// export interface KitAssignment {
//   kits: [
//     {
//       KIT: KitAssDetails;
//     }
//   ];
// }

export interface PopulatedKit {
  _id: {
    _id: string;
    name: string;
    totalQty: number;
  };
  qty: number;
  SUBKITS: {
    _id: {
      _id: string;
      name: string;
      totalQty: number;
    };
    qty: number;
  }[];
}

export interface StudentKitResponse {
  name: string;
  rollNo: number;
  batch: string;
  course: string;
  kits: PopulatedKit[];
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CourseAndBatch {
  course: string;
  batches: string[];
}

// export interface ClassAndBatchArray [CourseAndBatch]
