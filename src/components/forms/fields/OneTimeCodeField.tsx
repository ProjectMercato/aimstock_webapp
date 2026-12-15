"use client";

import { useId, useRef } from "react";
import type { ClipboardEvent } from "react";
import {
  Control,
  FieldPathByValue,
  FieldValues,
  useController,
} from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: FieldPathByValue<TFieldValues, string>;
  label: string;
  description?: string;
  disabled?: boolean;
}

const CODE_LENGTH = 6;

const OneTimeCodeField = <TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled = false,
}: Props<TFieldValues>) => {
  const { field, fieldState } = useController({ control, name });
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const id = useId();
  const value = typeof field.value === "string" ? field.value : "";
  const slots = Array.from({ length: CODE_LENGTH }, (_, index) =>
    value.charAt(index) || " ",
  );
  const digits = slots.map((digit) => (digit === " " ? "" : digit));
  const errorId = `${id}-error`;

  const saveSlots = (nextSlots: string[]) => {
    field.onChange(nextSlots.join("").replace(/\s+$/, ""));
  };

  const updateDigit = (index: number, digit: string) => {
    const nextSlots = [...slots];
    nextSlots[index] = digit || " ";
    saveSlots(nextSlots);
  };

  const handleChange = (index: number, inputValue: string) => {
    const enteredDigits = inputValue.replace(/\D/g, "");
    if (enteredDigits.length > 1) {
      const nextSlots = [...slots];
      enteredDigits
        .slice(0, CODE_LENGTH - index)
        .split("")
        .forEach((digit, offset) => {
          nextSlots[index + offset] = digit;
        });
      saveSlots(nextSlots);
      inputRefs.current[
        Math.min(index + enteredDigits.length, CODE_LENGTH - 1)
      ]?.focus();
      return;
    }

    updateDigit(index, enteredDigits);
    if (enteredDigits && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (
    event: ClipboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    const pastedDigits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "");
    if (!pastedDigits) {
      return;
    }

    event.preventDefault();
    const nextSlots = [...slots];
    pastedDigits
      .slice(0, CODE_LENGTH - index)
      .split("")
      .forEach((digit, offset) => {
        nextSlots[index + offset] = digit;
      });
    saveSlots(nextSlots);
    inputRefs.current[
      Math.min(index + pastedDigits.length, CODE_LENGTH - 1)
    ]?.focus();
  };

  return (
    <div className="space-y-2">
      <Label
        htmlFor={`${id}-0`}
        className="text-sm font-medium"
      >
        {label}
      </Label>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      <div
        role="group"
        aria-label={label}
        aria-describedby={fieldState.error ? errorId : undefined}
        className="grid max-w-sm grid-cols-6 gap-2 sm:gap-3"
        onBlur={(event) => {
          const relatedTarget = event.relatedTarget;
          if (
            !(relatedTarget instanceof Node) ||
            !event.currentTarget.contains(relatedTarget)
          ) {
            field.onBlur();
          }
        }}
      >
        {digits.map((digit, index) => (
          <Input
            key={index}
            id={`${id}-${index}`}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            name={index === 0 ? field.name : undefined}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={CODE_LENGTH}
            value={digit}
            disabled={disabled}
            aria-label={`${label} ${index + 1}`}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? errorId : undefined}
            className="h-12 px-0 text-center text-lg font-semibold"
            onChange={(event) => handleChange(index, event.target.value)}
            onPaste={(event) => handlePaste(event, index)}
            onKeyDown={(event) => {
              if (event.key === "Backspace" && !digits[index] && index > 0) {
                inputRefs.current[index - 1]?.focus();
              } else if (event.key === "ArrowLeft" && index > 0) {
                event.preventDefault();
                inputRefs.current[index - 1]?.focus();
              } else if (
                event.key === "ArrowRight" &&
                index < CODE_LENGTH - 1
              ) {
                event.preventDefault();
                inputRefs.current[index + 1]?.focus();
              }
            }}
          />
        ))}
      </div>
      {fieldState.error && (
        <p id={errorId} className="text-sm font-medium text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
};

export default OneTimeCodeField;
