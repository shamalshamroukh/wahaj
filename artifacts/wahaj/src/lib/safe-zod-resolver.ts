import type { FieldErrors, FieldValues, Resolver } from "react-hook-form";
import { z } from "zod";

/**
 * `@hookform/resolvers` v3 checks ZodError.errors, which is incompatible with
 * this app's Zod 4 issues shape. Keep validation failures inside form state.
 */
export function safeZodResolver<TValues extends FieldValues>(
  schema: z.ZodType<TValues>,
): Resolver<TValues> {
  return async (values) => {
    const parsed = schema.safeParse(values);
    if (parsed.success) {
      return { values: parsed.data, errors: {} };
    }

    const errors: FieldErrors<TValues> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field !== "string" || !(field in values) || field in errors) continue;
      Object.assign(errors, {
        [field]: { type: issue.code, message: issue.message },
      });
    }

    return { values: {}, errors };
  };
}
