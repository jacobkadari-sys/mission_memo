export type MemoMode = 'brief' | 'memo';

export type FieldStatus = 'filled' | 'partial' | 'missing';

// Mission Brief: 1-paragraph contractor hook
export interface MissionBriefFields {
  contractorName: string;
  contractorRole: string;
  projectName: string;
  client: string;
  projectDescription: string;
  estimatedHours: string;
  rate: string;
  totalBudget: string;
  timeline: string;
  callToAction: string;
}

// Mission Memo: Full 1-3 page directive
export interface MissionMemoFields {
  contractorName: string;
  contractorRole: string;
  projectName: string;
  client: string;
  objective: string;
  theIdea: string;
  yourRole: string;
  deliverables: string; // newline-separated list
  timeline: string;
  budget: string;
  notes: string;
}

export type MemoFields = MissionBriefFields | MissionMemoFields;

export interface FieldWithStatus<T> {
  value: T;
  status: FieldStatus;
}

export interface FollowUpQuestion {
  fieldKey: string;
  question: string;
}

export interface ProcessedBrief {
  mode: 'brief';
  fields: {
    [K in keyof MissionBriefFields]: FieldWithStatus<string>;
  };
  followUpQuestions: FollowUpQuestion[];
  isComplete: boolean;
}

export interface ProcessedMemo {
  mode: 'memo';
  fields: {
    [K in keyof MissionMemoFields]: FieldWithStatus<string>;
  };
  followUpQuestions: FollowUpQuestion[];
  isComplete: boolean;
}

export type ProcessedDocument = ProcessedBrief | ProcessedMemo;
