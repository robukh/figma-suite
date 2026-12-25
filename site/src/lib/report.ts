// Types for the shared loader in evals/report.mjs, which is plain JavaScript.
import * as report from "../../../evals/report.mjs";

export interface Vote { brief: string; winner: string; by: "human" | "ai"; judge?: string; blind?: boolean; between: string[]; reason?: string | null }
export interface Run { id: string; brief: string; arm: string; rep: number; image?: string }
export interface Arm { id: string; label: string; version: string }
export interface Brief { id: string; prompt: string; platform?: string; width?: number }
export interface Round { id: string; title: string; date: string; question: string; setup?: Record<string, unknown>; dir: string; arms: Arm[]; briefs: Brief[]; runs: Run[]; votes: Vote[] }

export const loadLog: (dir: string, options?: { includePrivate?: boolean }) => { rounds: Round[]; errors: string[] } = report.loadLog;
export const versionOrder: (a: string, b: string) => number = report.versionOrder;
