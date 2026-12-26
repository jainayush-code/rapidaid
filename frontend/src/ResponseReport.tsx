import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, type ResponseTimes } from "./api";
import { Card, Problem, Severity, Wide } from "./ui";

const PERIODS = { 24: "24 hours", 168: "7 days", 720: "30 days" } as const;
type Spread = ResponseTimes["severities"][number]["first_offer"];

export function duration(seconds: number | null) {
  if (seconds === null) return "None yet";
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

function Cell({ spread }: { spread: Spread }) {
  return (
    <td className="py-2 pr-4 whitespace-nowrap">
      <span className="font-sign text-xl font-bold">{duration(spread.median)}</span>
      {spread.p90 !== null && (
        <span className="block text-sm text-quiet">90% within {duration(spread.p90)}</span>
      )}
    </td>
  );
}

export function ResponseReport() {
  const [hours, setHours] = useState<keyof typeof PERIODS>(24);
  const report = useQuery({
    queryKey: ["response-times", hours],
    queryFn: () => api.get<ResponseTimes>(`/analytics/response-times?hours=${hours}`),
    refetchInterval: 30_000,
    placeholderData: (previous) => previous,
  });
  const { accepted = 0, rejected = 0, expired = 0 } = report.data?.offers ?? {};
  return (
    <Card
      title="Response times"
      side={
        <fieldset className="flex gap-1 rounded-xl bg-sunk p-1">
          <legend className="sr-only">Period</legend>
          {([24, 168, 720] as const).map((period) => (
            <button
              key={period}
              type="button"
              aria-pressed={hours === period}
              onClick={() => setHours(period)}
              className={`min-h-10 rounded-lg px-3 font-semibold transition ${hours === period ? "bg-card text-ink shadow-sm ring-1 ring-line" : "text-quiet hover:text-ink"}`}
            >
              {PERIODS[period]}
            </button>
          ))}
        </fieldset>
      }
    >
      <Problem error={report.error} />
      {report.data?.severities.length === 0 && (
        <p className="text-quiet">No incidents in this period.</p>
      )}
      {report.data && report.data.severities.length > 0 && (
        <Wide label="Response times">
          <table className="w-full text-left">
            <caption className="pb-2 text-left text-sm text-quiet">
              Time since the SOS. The large number is the median: half were faster.
            </caption>
            <thead>
              <tr className="text-sm text-quiet">
                {["Severity", "Incidents", "First offer", "Driver accepted", "Reached patient"].map(
                  (column) => (
                    <th key={column} className="py-2 pr-4 font-normal">
                      {column}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {report.data.severities.map((row) => (
                <tr key={row.severity} className="border-t border-line align-top">
                  <td className="py-2 pr-4">
                    <Severity level={row.severity} />
                  </td>
                  <td className="py-2 pr-4">{row.incidents}</td>
                  <Cell spread={row.first_offer} />
                  <Cell spread={row.accepted} />
                  <Cell spread={row.arrived} />
                </tr>
              ))}
            </tbody>
          </table>
        </Wide>
      )}
      <dl className="grid grid-cols-3 gap-2 *:flex *:flex-col-reverse *:rounded-lg *:bg-sunk *:px-3 *:py-2 [&_dd]:font-sign [&_dd]:text-3xl [&_dd]:font-bold [&_dt]:text-sm [&_dt]:text-quiet">
        <div>
          <dt>Offers accepted</dt>
          <dd>{accepted}</dd>
        </div>
        <div>
          <dt>Offers rejected</dt>
          <dd>{rejected}</dd>
        </div>
        <div>
          <dt>Offers not answered</dt>
          <dd>{expired}</dd>
        </div>
      </dl>
    </Card>
  );
}
