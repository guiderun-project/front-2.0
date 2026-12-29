import { z } from "zod";

import { RUNNER_TYPE, getRunningRecordErrors } from "@/constants";
import { BIRTH_DATE_ERROR_MESSAGE, PHONE_ERROR_MESSAGE } from "@/utils";

// "YYYY.MM.DD" (formatBirthDateInput 출력 형식)
const BIRTH_DATE_PATTERN = /^(\d{4})\.(\d{2})\.(\d{2})$/;
// 숫자만 있는 휴대폰 번호 (01X + 7~8자리)
const PHONE_PATTERN = /^01[0-9]\d{7,8}$/;

const isValidBirthDate = (value: string): boolean => {
  const match = BIRTH_DATE_PATTERN.exec(value);

  if (!match) {
    return false;
  }

  const [, year, month, date] = match.map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, date));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === date
  );
};

const timeValueSchema = z.object({
  hours: z.string(),
  minutes: z.string(),
  seconds: z.string(),
});

// 폼 전체 스키마. 선택 입력(snsId/id1365/partneredViName/hopePrefs)은 빈 값을 허용하고,
// 단계 전환 시에는 SIGNUP_STEP_FIELDS 로 해당 단계 필드만 검증한다.
export const signupSchema = z
  .object({
    disabilityType: z.enum([RUNNER_TYPE.VI, RUNNER_TYPE.GUIDE]).nullable(),
    gender: z.enum(["MALE", "FEMALE"]).nullable(),
    name: z.string(),
    birthDate: z.string(),
    phoneNumber: z.string(),
    snsId: z.string(),
    id1365: z.string(),
    hasExperience: z.boolean().nullable(),
    partneredViName: z.string(),
    record: timeValueSchema,
    recordDegree: z.enum(["A", "B", "C", "D", "E"]),
    hopePrefs: z.string(),
    agreements: z.object({
      privacy: z.boolean(),
      portraitRights: z.boolean(),
      trainingSafety: z.boolean(),
    }),
  })
  .superRefine((values, ctx) => {
    if (!values.disabilityType) {
      ctx.addIssue({
        code: "custom",
        message: "참여 유형을 선택해주세요.",
        path: ["disabilityType"],
      });
    }

    if (!values.gender) {
      ctx.addIssue({
        code: "custom",
        message: "성별을 선택해주세요.",
        path: ["gender"],
      });
    }

    if (values.name.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "이름을 입력해주세요.",
        path: ["name"],
      });
    }

    if (!isValidBirthDate(values.birthDate)) {
      ctx.addIssue({
        code: "custom",
        message: BIRTH_DATE_ERROR_MESSAGE,
        path: ["birthDate"],
      });
    }

    if (!PHONE_PATTERN.test(values.phoneNumber)) {
      ctx.addIssue({
        code: "custom",
        message: PHONE_ERROR_MESSAGE,
        path: ["phoneNumber"],
      });
    }

    if (values.hasExperience === null) {
      ctx.addIssue({
        code: "custom",
        message: "러닝 경험 여부를 선택해주세요.",
        path: ["hasExperience"],
      });
    }

    const recordErrors = getRunningRecordErrors(values.record);
    if (recordErrors) {
      // RHF에는 시·분·초 값을 가진 record 하나를 등록한다.
      const message = recordErrors.errorText ??
        Object.values(recordErrors.segmentErrors).filter(Boolean).join(" ");

      ctx.addIssue({
        code: "custom",
        message,
        path: ["record"],
      });
    }

    if (!values.agreements.privacy) {
      ctx.addIssue({
        code: "custom",
        message: "개인정보 제공 및 활용에 동의해주세요.",
        path: ["agreements", "privacy"],
      });
    }

    if (!values.agreements.portraitRights) {
      ctx.addIssue({
        code: "custom",
        message: "초상권 활용에 동의해주세요.",
        path: ["agreements", "portraitRights"],
      });
    }

    if (!values.agreements.trainingSafety) {
      ctx.addIssue({
        code: "custom",
        message: "훈련 참여 및 안전 면책에 동의해주세요.",
        path: ["agreements", "trainingSafety"],
      });
    }
  });
