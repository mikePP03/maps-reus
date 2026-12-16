import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { dayTypeOf, fetchSchedule, type DayType, type ScheduleSection } from "@/lib/reus-api";
import Spinner from "@/components/Spinner";

const HOUR_MS = 60 * 60 * 1000;

const DAY_LABELS: Record<DayType, string> = {
  weekday: "Laborables",
  saturday: "Sábados",
  sunday: "Domingos",
};

function toMinutes(time: string) {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  return hour * 60 + minute;
}

/** Hora actual en minutos desde medianoche, actualizada cada 30 s. */
function useNowMinutes() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return { minutes: now.getHours() * 60 + now.getMinutes(), dayType: dayTypeOf(now) };
}

/** Agrupa horas consecutivas por hora: [["06", ["33", "53"]], ["07", [...]]]. */
function groupByHour(times: string[]) {
  const rows: Array<{ hour: string; times: string[] }> = [];
  for (const time of times) {
    const hour = time.slice(0, 2);
    const last = rows[rows.length - 1];
    if (last && last.hour === hour) last.times.push(time);
    else rows.push({ hour, times: [time] });
  }
  return rows;
}

/**
 * Horario de una línea en una parada: pestañas por tipo de día (abre en el de hoy), horas
 * agrupadas por hora y, si es el horario de hoy, el próximo paso destacado y los pasados atenuados.
 */
export default function Timetable({ line, stop }: { line: string; stop: string }) {
  const schedule = useQuery({
    queryKey: ["reus", "schedule", line, stop],
    queryFn: () => fetchSchedule(line, stop),
    staleTime: HOUR_MS,
    retry: 1,
  });
  const now = useNowMinutes();
  const sections = schedule.data?.sections ?? [];
  const byDay = sections.some((section) => section.day !== null);
  const [day, setDay] = useState<DayType>(now.dayType);

  if (schedule.isPending) {
    return <Spinner label="Cargando horario…" className="py-2 text-xs text-muted-foreground" />;
  }
  if (schedule.isError) {
    return <p className="text-xs text-destructive">{schedule.error.message}</p>;
  }

  const section = byDay
    ? sections.find((item) => item.day === day)
    : sections.find((item) => item.times.length > 0 || item.message);
  // Sin tipos de día, se asume que el horario es el de hoy.
  const isToday = !byDay || day === now.dayType;

  return (
    <div className="space-y-3">
      {byDay && (
        <div role="tablist" aria-label="Tipo de día" className="flex gap-1">
          {(Object.keys(DAY_LABELS) as DayType[]).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={day === value}
              onClick={() => setDay(value)}
              className={`flex-1 rounded-full border px-2 py-1 text-xs font-medium transition ${
                day === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {DAY_LABELS[value]}
              {value === now.dayType && <span className="sr-only"> (hoy)</span>}
            </button>
          ))}
        </div>
      )}
      <SectionTimes section={section} nowMinutes={isToday ? now.minutes : null} />
    </div>
  );
}

function SectionTimes({
  section,
  nowMinutes,
}: {
  section: ScheduleSection | undefined;
  nowMinutes: number | null;
}) {
  const rows = useMemo(() => groupByHour(section?.times ?? []), [section]);

  if (!section || section.times.length === 0) {
    return (
      <p className="rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
        {section?.message ?? "No hay horario publicado."}
      </p>
    );
  }

  const next =
    nowMinutes === null
      ? null
      : (section.times.find((time) => toMinutes(time) >= nowMinutes) ?? null);
  const wait = next !== null && nowMinutes !== null ? toMinutes(next) - nowMinutes : null;

  return (
    <div className="space-y-2">
      {nowMinutes !== null && (
        <p className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
          {next ? (
            <>
              Próximo: <strong>{next}</strong>
              <span className="text-muted-foreground">
                {" "}
                ·{" "}
                {wait === 0
                  ? "ahora"
                  : wait! < 60
                    ? `en ${wait} min`
                    : `en ${Math.floor(wait! / 60)} h ${wait! % 60} min`}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">No quedan más buses hoy.</span>
          )}
        </p>
      )}
      <dl className="divide-y divide-border/60 rounded-lg border border-border">
        {rows.map((row) => (
          <div key={row.hour + row.times[0]} className="flex items-baseline gap-3 px-3 py-1.5">
            <dt className="w-6 shrink-0 font-mono text-xs font-semibold text-muted-foreground">
              {row.hour}
            </dt>
            <dd className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-sm">
              {row.times.map((time) => {
                const past = nowMinutes !== null && toMinutes(time) < nowMinutes;
                return (
                  <span
                    key={time}
                    className={
                      time === next
                        ? "rounded bg-primary px-1 font-semibold text-primary-foreground"
                        : past
                          ? "text-muted-foreground/50"
                          : ""
                    }
                  >
                    :{time.slice(3)}
                  </span>
                );
              })}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
