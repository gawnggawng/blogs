"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ARRAY = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91] as const;
const TARGET = 23;

type Step = {
  low: number;
  high: number;
  mid: number;
  found: boolean;
  done: boolean;
};

function initialStep(): Step {
  const low = 0;
  const high = ARRAY.length - 1;
  const mid = Math.floor((low + high) / 2);
  return { low, high, mid, found: false, done: false };
}

function nextStep(current: Step): Step {
  if (current.done) return current;

  const { low, high, mid } = current;
  if (ARRAY[mid] === TARGET) {
    return { ...current, found: true, done: true };
  }
  if (low >= high) {
    return { ...current, done: true };
  }

  const nextLow = ARRAY[mid]! < TARGET ? mid + 1 : low;
  const nextHigh = ARRAY[mid]! > TARGET ? mid - 1 : high;
  if (nextLow > nextHigh) {
    return { low: nextLow, high: nextHigh, mid, found: false, done: true };
  }
  const nextMid = Math.floor((nextLow + nextHigh) / 2);
  return {
    low: nextLow,
    high: nextHigh,
    mid: nextMid,
    found: false,
    done: false,
  };
}

export function BinarySearchDemo() {
  const [step, setStep] = useState<Step>(initialStep);

  return (
    <div className="not-typeset space-y-3 rounded-md border border-border bg-card p-3 text-sm text-foreground">
      <p className="text-muted-foreground">
        Searching for <span className="font-mono text-foreground">{TARGET}</span>{" "}
        in a sorted array
      </p>
      <ol className="flex flex-wrap gap-1.5">
        {ARRAY.map((value, index) => {
          const inRange = index >= step.low && index <= step.high;
          const isMid = index === step.mid && !step.done;
          const isFound = step.found && index === step.mid;
          return (
            <li
              key={value}
              className={cn(
                "flex size-9 items-center justify-center rounded-md border font-mono text-xs",
                isFound
                  ? "border-primary bg-primary text-primary-foreground"
                  : isMid
                    ? "border-primary bg-primary/15 text-foreground"
                    : inRange
                      ? "border-border bg-muted text-foreground"
                      : "border-transparent bg-muted/30 text-muted-foreground",
              )}
              aria-current={isMid || isFound ? "step" : undefined}
            >
              {value}
            </li>
          );
        })}
      </ol>
      <dl className="grid grid-cols-3 gap-2 font-mono text-xs">
        <div>
          <dt className="text-muted-foreground">low</dt>
          <dd>{step.low}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">mid</dt>
          <dd>{step.mid}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">high</dt>
          <dd>{step.high}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground" role="status">
        {step.found
          ? `Found ${TARGET} at index ${step.mid}.`
          : step.done
            ? `${TARGET} is not in the array.`
            : `Compare mid value ${ARRAY[step.mid]} with ${TARGET}.`}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => setStep(nextStep)}
          disabled={step.done}
        >
          Step
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setStep(initialStep())}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
