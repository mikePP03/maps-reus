import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { distanceKm } from "@/lib/bus-stops";
import { fetchLines, fetchLineStops, type CatalogLine, type LineStop } from "@/lib/reus-api";
import Spinner from "@/components/Spinner";
import Timetable from "@/components/Timetable";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Paradas únicas en orden de recorrido (en las circulares la cabecera sale dos veces). */
function uniqueStops(stops: LineStop[]) {
  const seen = new Set<string>();
  return stops.filter((stop) => (seen.has(stop.code) ? false : (seen.add(stop.code), true)));
}

/** «Horarios»: eliges una línea y una de sus paradas y ves cuándo pasa, por tipo de día. */
export default function LineTimetable({
  line,
  stop,
  onLineChange,
  onStopChange,
  userPosition,
}: {
  line: CatalogLine | null;
  stop: string | null;
  onLineChange: (line: CatalogLine | null) => void;
  onStopChange: (stop: LineStop | null) => void;
  userPosition: { lat: number; lng: number } | null;
}) {
  const lines = useQuery({ queryKey: ["reus", "lines"], queryFn: fetchLines, staleTime: DAY_MS });
  const lineStops = useQuery({
    queryKey: ["reus", "line-stops", line?.id],
    queryFn: () => fetchLineStops(line!.id),
    enabled: line !== null,
    staleTime: DAY_MS,
  });
  const stops = useMemo(() => uniqueStops(lineStops.data ?? []), [lineStops.data]);

  // Al elegir línea, la parada por defecto es la más cercana a ti (o la primera del recorrido).
  useEffect(() => {
    if (stops.length === 0 || (stop && stops.some((item) => item.code === stop))) return;
    const located = userPosition
      ? stops.filter((item) => item.lat !== null && item.lng !== null)
      : [];
    const nearest = located.length
      ? located.reduce((best, item) =>
          distanceKm(userPosition!, { lat: item.lat!, lng: item.lng! }) <
          distanceKm(userPosition!, { lat: best.lat!, lng: best.lng! })
            ? item
            : best,
        )
      : stops[0];
    onStopChange(nearest ?? null);
  }, [stops, stop, userPosition, onStopChange]);

  const selected = stops.find((item) => item.code === stop) ?? null;

  return (
    <div className="space-y-4 px-5 py-4">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Línea
        </p>
        {lines.isPending ? (
          <Spinner label="Cargando líneas…" className="text-xs text-muted-foreground" />
        ) : lines.isError ? (
          <p className="text-xs text-destructive">{lines.error.message}</p>
        ) : (
          <div className="grid grid-cols-6 gap-1.5">
            {lines.data.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={line?.id === item.id}
                onClick={() => {
                  onLineChange(line?.id === item.id ? null : item);
                  onStopChange(null);
                }}
                className={`rounded-md border py-1.5 text-sm font-semibold transition active:scale-95 ${
                  line?.id === item.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border hover:bg-secondary/60"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {!line ? (
        <p className="text-sm text-muted-foreground">Elige una línea para ver sus horarios.</p>
      ) : lineStops.isPending ? (
        <Spinner label="Cargando paradas…" className="text-xs text-muted-foreground" />
      ) : lineStops.isError ? (
        <p className="text-xs text-destructive">{lineStops.error.message}</p>
      ) : (
        <>
          <div>
            <label
              htmlFor="timetable-stop"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted-foreground"
            >
              Parada
            </label>
            <select
              id="timetable-stop"
              value={stop ?? ""}
              onChange={(event) =>
                onStopChange(stops.find((item) => item.code === event.target.value) ?? null)
              }
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              {stops.map((item, index) => (
                <option key={item.code} value={item.code}>
                  {index + 1}. {item.name}
                </option>
              ))}
            </select>
          </div>
          {selected && (
            <Timetable key={`${line.id}-${selected.code}`} line={line.id} stop={selected.code} />
          )}
        </>
      )}
    </div>
  );
}
