import { addDays, format, isBefore, parseISO, startOfToday } from "date-fns"
import { ro } from "date-fns/locale"
import type { components } from "@/lib/api/schema"

export type TaskKind = components["schemas"]["TaskKind"]

const numberFormatter = new Intl.NumberFormat("ro-RO")

export const kindLabels: Record<TaskKind, string> = {
  exam: "Examen",
  homework: "Temă",
  other: "Altă activitate",
  bac_work: "Operă Bac",
}

export const kindSelectLabels: Record<TaskKind, string> = {
  exam: "Examen",
  homework: "Temă",
  other: "Altă activitate",
  bac_work: "Operă pentru Bac",
}

export const importanceLabels: Record<number, string> = {
  1: "scăzută",
  2: "medie",
  3: "ridicată",
}

export function formatMinutes(minutes: number) {
  return `${numberFormatter.format(minutes).replaceAll(".", " ")} min`
}

export function formatDate(isoDate: string) {
  return format(parseISO(isoDate), "d MMM", { locale: ro })
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatLongDate(isoDate: string) {
  return capitalize(format(parseISO(isoDate), "EEEE, d MMM", { locale: ro }))
}

export function formatWeekday(isoDate: string) {
  return capitalize(format(parseISO(isoDate), "EEEEE", { locale: ro }))
}

export function formatDateTime(isoDate: string) {
  return format(new Date(isoDate), "d MMM yyyy", { locale: ro })
}

export function formatTodayChip(date = new Date()) {
  return capitalize(format(date, "EEE, d MMM yyyy", { locale: ro }).replaceAll(".", ""))
}

export function todayISO() {
  return format(new Date(), "yyyy-MM-dd")
}

export function addDaysISO(days: number) {
  return format(addDays(new Date(), days), "yyyy-MM-dd")
}

export function isTaskLate(dueDate: string, done: boolean) {
  return !done && isBefore(parseISO(dueDate), startOfToday())
}

export function dueLabel(dueDate: string, done: boolean) {
  return isTaskLate(dueDate, done) ? `${formatDate(dueDate)} · restant` : formatDate(dueDate)
}

export function minutesToTime(totalMinutes: number) {
  const clamped = Math.min(Math.max(totalMinutes, 0), 1440)
  const hours = Math.floor(clamped / 60)
  const minutes = clamped % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

export function timeRange(startMinute: number, minutes: number) {
  return `${minutesToTime(startMinute)}–${minutesToTime(startMinute + minutes)}`
}

export function inputTimeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0
  }
  return hours * 60 + minutes
}

export function minutesToInputTime(minutes: number) {
  return minutesToTime(minutes)
}

export function plural(n: number, singular: string, pluralForm: string) {
  return `${n} ${n === 1 ? singular : pluralForm}`
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "SP"
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}
