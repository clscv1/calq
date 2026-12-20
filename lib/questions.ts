import type { Op } from "@/lib/types";

export type InternalQuestion = {
  left: number;
  right: number;
  op: Op;
  answer: number;
};

function rand(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick<T>(items: T[]) {
  return items[rand(0, items.length - 1)]!;
}

export function makeQuestion(): InternalQuestion {
  const kind = pick(["+", "+", "-", "×", "×", "÷"] as const);
  if (kind === "+") return add(8, 90);
  if (kind === "-") return sub(12, 99, true);
  if (kind === "×") return mul(2, 12, 2, 12);
  return div(2, 12);
}

export function makeQuestionBank(count = 80): InternalQuestion[] {
  return Array.from({ length: count }, () => makeQuestion());
}

function add(min: number, max: number): InternalQuestion {
  const left = rand(min, max);
  const right = rand(min, max);
  return { left, right, op: "+", answer: left + right };
}

function sub(min: number, max: number, allowNegative: boolean): InternalQuestion {
  let left = rand(min, max);
  let right = rand(min, max);
  if (!allowNegative && right > left) [left, right] = [right, left];
  return { left, right, op: "-", answer: left - right };
}

function mul(aMin: number, aMax: number, bMin: number, bMax: number): InternalQuestion {
  const left = rand(aMin, aMax);
  const right = rand(bMin, bMax);
  return { left, right, op: "×", answer: left * right };
}

function div(bMin: number, bMax: number): InternalQuestion {
  const right = rand(bMin, bMax);
  const answer = rand(2, 12);
  return { left: right * answer, right, op: "÷", answer };
}
