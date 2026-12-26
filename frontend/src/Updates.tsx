import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck } from "lucide-react";
import { api, type Inbox } from "./api";
import { Button, Card, Problem } from "./ui";
import { when } from "./words";

const SHOWN = 5;

/** Messages about this person's trips or patients. They arrive a moment after each change. */
export function Updates() {
  const queryClient = useQueryClient();
  const inbox = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get<Inbox>("/notifications"),
    refetchInterval: 5000,
  });
  const read = useMutation({
    mutationFn: (id: number) => api.post("/notifications/read", { id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const items = inbox.data?.items ?? [];
  const newest = items[0];
  if (!inbox.data || !newest) return null;
  return (
    <Card
      title={inbox.data.unread > 0 ? `Updates (${inbox.data.unread} new)` : "Updates"}
      side={
        inbox.data.unread > 0 && (
          <Button
            tone="quiet"
            icon={CheckCheck}
            disabled={read.isPending}
            onClick={() => read.mutate(newest.id)}
          >
            Mark all as read
          </Button>
        )
      }
    >
      <ul className="grid gap-1">
        {items.slice(0, SHOWN).map((item) => (
          <li
            key={item.id}
            className={`grid grid-cols-[1fr_auto] gap-x-4 rounded-lg border-l-4 px-3 py-2 ${item.read_at ? "border-line text-quiet" : "border-good bg-sunk"}`}
          >
            <p className={item.read_at ? "" : "font-semibold"}>
              {item.message}
              {!item.read_at && <span className="sr-only"> (new)</span>}
            </p>
            <time dateTime={item.created_at} className="text-sm text-quiet">
              {when(item.created_at)}
            </time>
            <p className="text-sm text-quiet">Case #{item.incident_id}</p>
          </li>
        ))}
      </ul>
      <Problem error={read.error} />
    </Card>
  );
}
