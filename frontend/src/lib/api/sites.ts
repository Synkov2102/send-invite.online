import type { CreateInviteSitePayload } from "@/lib/invite-site-types";
import type { InviteState } from "@/lib/invite-state";
import type { CheckoutResult } from "@/lib/api/payments";

type SiteMutationResult = {
  error?: string;
  id?: string;
  url?: string;
};

export async function saveInviteSite(payload: CreateInviteSitePayload, siteId?: string) {
  const response = await fetch(
    siteId ? `/dashboard/actions/sites/${encodeURIComponent(siteId)}` : "/api/sites",
    {
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
      method: siteId ? "PATCH" : "POST",
    },
  );

  const result = (await response.json()) as SiteMutationResult;

  return {
    ok: response.ok && typeof result.url === "string",
    result,
    status: response.status,
  };
}

export async function startInviteSiteCheckout(
  payload: CreateInviteSitePayload,
  siteId?: string,
  promoCode?: string,
  email?: string,
) {
  const response = await fetch("/api/payments/checkout", {
    body: JSON.stringify({
      email: email || undefined,
      promoCode: promoCode || undefined,
      site: payload,
      siteId,
    }),
    headers: {
      "Content-Type": "application/json",
    },
    method: "POST",
  });
  const result = (await response.json()) as CheckoutResult;
  const isFreeCheckout =
    result.free === true && typeof result.order?.id === "string" && result.order.status === "paid";
  const isPaidCheckout =
    typeof result.action === "string" &&
    Boolean(result.fields) &&
    typeof result.order?.id === "string";

  return {
    ok: response.ok && (isFreeCheckout || isPaidCheckout),
    result,
    status: response.status,
  };
}

export function submitRobokassaForm(action: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.action = action;
  form.method = "POST";

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.name = name;
    input.type = "hidden";
    input.value = value;
    form.append(input);
  }

  document.body.append(form);
  form.submit();
}

export async function fetchInviteResponses(siteId: string) {
  const response = await fetch(`/api/sites/${encodeURIComponent(siteId)}/responses`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load responses (${response.status})`);
  }

  return response.json();
}

/** The owner's view of a site; `site` is null on any error, with its status. */
export async function fetchManagedSite(siteId: string) {
  try {
    const response = await fetch(`/api/sites/${encodeURIComponent(siteId)}/manage`);
    const site = response.ok
      ? ((await response.json()) as { invite: InviteState; isPaid: boolean })
      : null;

    return { site, status: response.status };
  } catch {
    return { site: null, status: 0 };
  }
}
