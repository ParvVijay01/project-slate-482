import { CourseAndBatch } from "@/types/kits";

const medium: string[] = ["english", "hindi", "english + hindi"];

const moduleSubject: string[] = [
  "physics",
  "chemistry",
  "biology",
  "p+c+b",
  "p+c",
  "p+b",
  "c+b",
  "c+m",
  "common",
];

const kitType: string[] = [
  "module",
  "t-shirt",
  "hoodie",
  "other",
  "bottle",
  "umbrella",
  "bag",
  "basic-kit",
];

const sortBatch = (batches: string[]): CourseAndBatch[] => {
  let result: CourseAndBatch[] = [
    {
      course: "nurture",
      batches: [],
    },
    {
      course: "enthuse",
      batches: [],
    },
    {
      course: "achiever",
      batches: [],
    },
    {
      course: "nts",
      batches: [],
    },
  ];
  batches.forEach((batch) => {
    const course = batch.split("-")[0];

    if (course?.startsWith("mnp")) {
      result.forEach((r) => {
        if (r.course === "nurture") r.batches.push(batch);
      });
    } else if (course?.startsWith("mep")) {
      result.forEach((r) => {
        if (r.course === "enthuse") r.batches.push(batch);
      });
    } else if (course?.startsWith("maz")) {
      result.forEach((r) => {
        if (r.course === "achiever") r.batches.push(batch);
      });
    } else if (course?.startsWith("nts")) {
      result.forEach((r) => {
        if (r.course === "nts") r.batches.push(batch);
      });
    }
  });
  return result;
};

const COURSE_BATCH_MAPPER: { [key: string]: string } = {
  nurture: "mnp",
  enthuse: "mep",
  achiever: "maz",
  nts: "nts",
  study_material: "sm",
};

export { medium, moduleSubject, kitType, sortBatch, COURSE_BATCH_MAPPER };
