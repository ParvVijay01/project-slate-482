export interface SubkistDemand {
  subkitName: string;
  subkitId: string;
  qty: number;
}

export interface CreateKitDemand {
  _id?: string;
  parentName: string;
  parentId: string;
  parentQty: number;
  onlyParent?: boolean;
  subkit: SubkistDemand;
}

export interface ParentIdResponse {
  _id: string;
  name: string;
  totalQty: number;
}

export interface SubkitDemandResponse {
  subkitName: string;
  subkitId: ParentIdResponse;
  qty: number;
  date?: string;
}

export interface KitDemandResponse {
  _id?: string;
  parentName: string;
  parentId: ParentIdResponse;
  parentQty: number;
  subkits: SubkitDemandResponse[];
  createdAt?: string;
}
