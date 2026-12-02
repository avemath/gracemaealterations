import { useEffect, useState } from "react";
import { Card, Flex, Heading, Stack, Text } from "@sanity/ui";
import { useClient } from "sanity";
import { IntentLink } from "sanity/router";
import { STILL_TO_FILL_IDS, STILL_TO_FILL_QUERY, stillToFill, type StillToFillData, type StillToFillItem } from "../lib/stillToFill";

/**
 * A short, live list of optional things still empty, each a link straight to
 * its field. Reads published content, so an item goes away once it's filled
 * in and published; the list refreshes on its own when that happens.
 */
export function StillToFill() {
  const client = useClient({ apiVersion: "2024-01-01" });
  const [items, setItems] = useState<StillToFillItem[] | null>(null);

  useEffect(() => {
    const published = client.withConfig({ perspective: "published" });
    let cancelled = false;
    const load = () =>
      published
        .fetch<StillToFillData>(STILL_TO_FILL_QUERY)
        .then((data) => !cancelled && setItems(stillToFill(data)))
        .catch(() => !cancelled && setItems(null));
    load();
    // Any publish of these documents (or a service) refreshes the list.
    const sub = client
      .listen(`*[_id in $ids || _type == "service"]`, { ids: STILL_TO_FILL_IDS }, { visibility: "query" })
      .subscribe(() => load());
    return () => {
      cancelled = true;
      sub.unsubscribe();
    };
  }, [client]);

  if (!items || items.length === 0) return null;

  return (
    <Stack space={3}>
      <Heading as="h2" size={1}>
        Still to fill in
      </Heading>
      <Text size={1} muted>
        All optional. Each part stays hidden on the site until it&apos;s filled in, and disappears from this list once you publish it.
      </Text>
      {items.map((item) => (
        <Card key={item.key} padding={3} radius={2} border tone="caution">
          <IntentLink intent="edit" params={{ id: item.id, type: item.type, path: item.path }} style={{ textDecoration: "none", color: "inherit" }}>
            <Flex justify="space-between" align="center" gap={3}>
              <Stack space={2}>
                <Text weight="semibold">{item.title}</Text>
                <Text size={1} muted>
                  {item.why}
                </Text>
              </Stack>
              <Text size={1}>Add it &rarr;</Text>
            </Flex>
          </IntentLink>
        </Card>
      ))}
    </Stack>
  );
}
