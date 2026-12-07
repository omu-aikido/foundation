const fieldNames = ["name", "email", "subject", "body"] as const;
const turnstileField = "cf-turnstile-response";
const emailPattern =
  /^[\w%'+-]+(?:\.[\w%'+-]+)*@[\dA-Za-z](?:[\dA-Za-z-]*[\dA-Za-z])?(?:\.[\dA-Za-z](?:[\dA-Za-z-]*[\dA-Za-z])?)*\.[A-Za-z]{2,}$/;

export type ContactFields = Record<(typeof fieldNames)[number], string>;
type ContactInput = ContactFields & { [turnstileField]: string };
export type ContactValidation =
  | { success: true; data: ContactInput }
  | { success: false; fields: Record<string, string[]> };
export type ContactFieldsValidation =
  | { success: true; data: ContactFields }
  | { success: false; fields: Record<string, string[]> };

function noControlCharacters(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    const codeUnit = value.charCodeAt(index);
    if (codeUnit < 32 || codeUnit === 127) return false;
  }
  return true;
}

function addError(fields: Record<string, string[]>, key: string, message: string) {
  fields[key] ??= [];
  fields[key].push(message);
}

function shapeErrors(
  input: unknown,
  keys: readonly string[],
): Record<string, string[]> | undefined {
  const fields: Record<string, string[]> = {};
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    addError(fields, "form", "入力内容を確認してください。");
    return fields;
  }
  const record = input as Record<string, unknown>;
  for (const key of keys) {
    if (typeof record[key] !== "string") addError(fields, key, "入力内容を確認してください。");
  }
  for (const key of Object.keys(record)) {
    if (!keys.includes(key)) addError(fields, "form", "入力内容を確認してください。");
  }
  return Object.keys(fields).length > 0 ? fields : undefined;
}

function normalizeFields(input: ContactFields): ContactFields {
  return {
    name: input.name.trim(),
    email: input.email.trim(),
    subject: input.subject.trim(),
    body: input.body.trim(),
  };
}

function validateFields(data: ContactFields): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  if (!data.name) addError(fields, "name", "お名前を入力してください。");
  else if (data.name.length > 20) addError(fields, "name", "20文字以内で入力してください。");
  else if (!noControlCharacters(data.name))
    addError(fields, "name", "お名前に制御文字は使用できません。");

  if (!data.email) addError(fields, "email", "メールアドレスは必須です。");
  else if (data.email.length > 254) addError(fields, "email", "メールアドレスが長すぎます。");
  else if (!emailPattern.test(data.email))
    addError(fields, "email", "有効なメールアドレスを入力してください。");

  if (!data.subject) addError(fields, "subject", "件名を入力してください。");
  else if (data.subject.length > 50) addError(fields, "subject", "50文字以内で入力してください。");
  else if (!noControlCharacters(data.subject))
    addError(fields, "subject", "件名に改行や制御文字は使用できません。");

  if (!data.body) addError(fields, "body", "お問い合わせ内容を入力してください。");
  else if (data.body.length > 800) addError(fields, "body", "800文字以内で入力してください。");
  return fields;
}

export function validateContactFields(input: unknown): ContactFieldsValidation {
  const errors = shapeErrors(input, fieldNames);
  if (errors) return { success: false, fields: errors };

  const data = normalizeFields(input as ContactFields);
  const fields = validateFields(data);
  return Object.keys(fields).length > 0 ? { success: false, fields } : { success: true, data };
}

export function validateContact(input: unknown): ContactValidation {
  const errors = shapeErrors(input, [...fieldNames, turnstileField]);
  if (errors) return { success: false, fields: errors };
  const parsed = input as ContactInput;

  const fieldsData = normalizeFields(parsed);
  const data: ContactInput = {
    ...fieldsData,
    "cf-turnstile-response": parsed["cf-turnstile-response"].trim(),
  };
  const fields = validateFields(data);
  if (!data["cf-turnstile-response"])
    addError(fields, "cf-turnstile-response", "Turnstile の検証が必要です。");
  else if (data["cf-turnstile-response"].length > 2048)
    addError(fields, "cf-turnstile-response", "Turnstile token が長すぎます。");

  return Object.keys(fields).length > 0 ? { success: false, fields } : { success: true, data };
}
